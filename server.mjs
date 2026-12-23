import {changeReports,reportRunner,makeReport} from './bot/jobs.mjs';
import {resolveCalendar} from './public/planning.js';
import {gridbot} from './gridbot.mjs';
import {changeInbox} from './public/inbox.js';
import {assetTree} from './public/asset-browser.js';
import { ganttItemOrder, schedulePlan } from './public/schedule.js';
import { isDeepStrictEqual } from 'node:util';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { createChatNotifications, markChatNotificationRead, readWorkspace, syncBookings, syncProjects } from './db.mjs';
import { pendingTime, syncBudgetWarnings, calculateBudget, projectCalculations, numberProjects, runBudgetControls, studioChange, changeTimer, book, projectBookings, applyCharterChanges, applyOperations, assignCompanyTags, editGoalCriteria, editItemFields, editItemSchedule, editReviewFields, queueCharterApproval, recordApproval, restartApproval, responsibleParent, updateDependencies } from './operations.mjs';
import { availableStructureSprints, creatableItemTypes, activeApprovalStep, approvalSteps, buildWorkflowTemplate, canAccessChannel, canReadProject, canReadProjectBroadcast, canCreateProjectItem, canMoveKanbanItem, kanbanItems, canvasCardWidth, charterApprovalWorkflowId, charterListFields, charterTextFields, companyCan, companyRoleId, companyTags, definitionOfDoneTemplates, projectAnchor, projectCloseBlockers, scrumBacklog, scrumSprintId, projectTemplates, workflowTemplate } from './public/project-data.js';

const accountsMode=process.env.SUPRGRID_LOCAL_ACCOUNTS==='1';
const bootstrapCode=process.env.SUPRGRID_BOOTSTRAP_CODE||'';
if(process.env.K_SERVICE||(!accountsMode&&process.env.OFFSPAN_DEMO!=='1')){
  throw new Error('Hosted authentication must be configured before deployment.');
}
if(accountsMode&&bootstrapCode&&bootstrapCode.length<32)throw new Error('Use at least 32 characters for the local bootstrap code.');
const hashAccess=token=>createHash('sha256').update(token).digest('hex');
const newAccessToken=()=>randomBytes(32).toString('base64url');

const seed = JSON.parse(await readFile(new URL('./demo/nordwerk.json', import.meta.url)));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
const boot = await pool.connect();
try {
  await boot.query('BEGIN');
  await boot.query('SELECT pg_advisory_xact_lock(42490218)');
  await boot.query(await readFile(new URL('./db/001_workspace.sql', import.meta.url), 'utf8'));
  const { projects, ...metadata } = seed;
  await boot.query('INSERT INTO demo_workspace(id, data) VALUES ($1, $2) ON CONFLICT DO NOTHING', [seed.company.id, metadata]);
  if(accountsMode&&bootstrapCode){
    const initialized=await boot.query("UPDATE demo_workspace SET data=jsonb_set(data,'{localBootstrapIssued}','true') WHERE id=$1 AND NOT data ? 'localBootstrapIssued'",[seed.company.id]);
    if(initialized.rowCount){
      await boot.query("INSERT INTO local_access_grants VALUES ($1,$2,'lea',NULL,'invite',NOW()+interval '24 hours')",[seed.company.id,hashAccess(bootstrapCode)]);
    }
  }
  const { rows: [existing] } = await boot.query('SELECT data FROM demo_workspace WHERE id=$1 FOR UPDATE', [seed.company.id]);
  const loaded = await readWorkspace(boot, seed.company.id);
  const initialProjects=loaded.data.projects.length?loaded.data.projects:existing.data.projects||projects;
  for(const p of initialProjects)if(p.method==='scrum')p.method='agile';
  if(existing.data.workflows?.some(w=>w.method==='scrum')){
    const workflows=existing.data.workflows.map(w=>w.method==='scrum'?{...w,method:'agile'}:w);
    await boot.query("UPDATE demo_workspace SET data=jsonb_set(data,'{workflows}',$2::jsonb),revision=revision+1 WHERE id=$1",[seed.company.id,JSON.stringify(workflows)]);
  }
  const missingNumbers=initialProjects.filter(p=>!p.projectNumber);
  numberProjects(initialProjects);
  if(!loaded.data.projects.length)await syncProjects(boot,seed.company.id,initialProjects);
  else for(const p of missingNumbers){
    await boot.query("UPDATE projects SET details=jsonb_set(details,'{projectNumber}',to_jsonb($3::text)) WHERE workspace_id=$1 AND id=$2",[seed.company.id,p.id,p.projectNumber]);
  }
  if(missingNumbers.length)await boot.query('UPDATE demo_workspace SET revision=revision+1 WHERE id=$1',[seed.company.id]);
  if(!existing.data.companyTags){
    const tags=companyTags({...loaded.data,projects:loaded.data.projects.length?loaded.data.projects:projects});
    await boot.query("UPDATE demo_workspace SET data=jsonb_set(data,'{companyTags}',$2::jsonb),revision=revision+1 WHERE id=$1",[seed.company.id,JSON.stringify(tags)]);
  }
  const demoRoster={launch:['lea','jana','nora','amir','mila','sam','eva'],'portal-scrum':['lea','amir','mila','sam']};
  for(const [id,members] of Object.entries(demoRoster)){
    await boot.query(
      "UPDATE projects SET details=jsonb_set(details,'{memberIds}',$3::jsonb) WHERE workspace_id=$1 AND id=$2 AND NOT details ? 'memberIds'",
      [seed.company.id,id,JSON.stringify(members)]
    );
  }
  let extendedCharter=false;
  for(const sample of projects){
    for(const entry of sample.items.filter(item=>['charter','project_goal','product_goal'].includes(item.type))){
      const keys=entry.type==='charter'
        ? [...charterListFields.map(([key])=>key),...charterTextFields.map(([key])=>key),'goalId','sponsorId','approverId','approvedBudget']
        : ['successCriteria'];
      const defaults=Object.fromEntries(keys.filter(key=>Object.hasOwn(entry,key)).map(key=>[key,entry[key]]));
      const result=await boot.query(
        'UPDATE project_items SET details=$4::jsonb||details WHERE workspace_id=$1 AND project_id=$2 AND id=$3 AND details IS DISTINCT FROM ($4::jsonb||details)',
        [seed.company.id,sample.id,entry.id,defaults]
      );
      extendedCharter||=result.rowCount>0;
    }
  }
  const charterApprovals=await boot.query(`
    WITH inserted AS (
      INSERT INTO item_approvals(workspace_id,project_id,item_id,decision,file_required,history,configuration)
      SELECT workspace_id,project_id,id,'pending',false,'[]'::jsonb,jsonb_build_object('workflowId',$2::text,'stageIndex',0)
      FROM project_items
      WHERE workspace_id=$1 AND item_type='charter' AND COALESCE(details->>'sponsorId','')<>'' AND COALESCE(details->>'approvalDraft','false')<>'true'
      ON CONFLICT DO NOTHING
      RETURNING workspace_id,project_id,item_id
    )
    UPDATE project_items i SET status='review'
    FROM inserted WHERE (i.workspace_id,i.project_id,i.id)=(inserted.workspace_id,inserted.project_id,inserted.item_id)
  `,[seed.company.id,charterApprovalWorkflowId]);
  if(extendedCharter||charterApprovals.rowCount)await boot.query('UPDATE demo_workspace SET revision=revision+1 WHERE id=$1',[seed.company.id]);
  if(!existing.data.ganttDemoDatesV1){
    for(const sample of projects){
      for(const entry of sample.items.filter(item=>item.startsOn&&item.type!=='sprint')){
        await boot.query(
          `UPDATE project_items SET details=details||$4::jsonb
           WHERE workspace_id=$1 AND project_id=$2 AND id=$3 AND NOT details ? 'startsOn'
           AND (NOT details ? 'dueOn' OR details->>'dueOn'=$5)`,
          [seed.company.id,sample.id,entry.id,{startsOn:entry.startsOn,dueOn:entry.dueOn},entry.dueOn]
        );
      }
    }
    await boot.query("UPDATE demo_workspace SET data=data||'{\"ganttDemoDatesV1\":true}'::jsonb,revision=revision+1 WHERE id=$1",[seed.company.id]);
  }
  if(existing.data.calendar?.some(event=>!event.id)){
    const calendar=existing.data.calendar.map(event=>event.id?event:{...event,id:randomUUID(),createdBy:'lea'});
    await boot.query("UPDATE demo_workspace SET data=jsonb_set(data,'{calendar}',$2::jsonb) WHERE id=$1",[seed.company.id,JSON.stringify(calendar)]);
  }
  if(!(existing.data.channels||[]).some(channel=>channel.projectId==='portal-scrum')){
    await boot.query(`UPDATE demo_workspace SET data=jsonb_set(data,'{channels}',COALESCE(data->'channels','[]'::jsonb)||$2::jsonb),revision=revision+1 WHERE id=$1`,
      [seed.company.id,JSON.stringify([{id:'scrum-allgemein',projectId:'portal-scrum',name:'allgemein'}])]);
  }
  if (existing.data.projects) await boot.query("UPDATE demo_workspace SET data=data-'projects' WHERE id=$1", [seed.company.id]);
  const warningChanges=syncBudgetWarnings((await readWorkspace(boot,seed.company.id)).data);
  for(const p of warningChanges){
    await boot.query("UPDATE projects SET details=jsonb_set(details,'{budgetWarnings}',$3::jsonb) WHERE workspace_id=$1 AND id=$2",[seed.company.id,p.id,JSON.stringify(p.budgetWarnings)]);
  }
  if(warningChanges.length)await boot.query('UPDATE demo_workspace SET revision=revision+1 WHERE id=$1',[seed.company.id]);
  await boot.query('COMMIT');
} catch (error) {
  await boot.query('ROLLBACK');
  throw error;
} finally { boot.release(); }
const files = new Map([
  ['/productivity.js', ['productivity.js', 'text/javascript']],
  ['/project-data.js', ['project-data.js', 'text/javascript']],
  ['/schedule.js', ['schedule.js', 'text/javascript']],
  ['/planning.js', ['planning.js', 'text/javascript']],
  ['/bootstrap-icons.js', ['bootstrap-icons.js', 'text/javascript']],
  ['/brand/BOOTSTRAP-ICONS-LICENSE', ['brand/BOOTSTRAP-ICONS-LICENSE', 'text/plain']],
  ['/bot-references.js', ['bot-references.js', 'text/javascript']],
  ['/capacity.js', ['capacity.js', 'text/javascript']],
  ['/inbox.js', ['inbox.js', 'text/javascript']],
  ['/inbox-view.js', ['inbox-view.js', 'text/javascript']],
  ['/asset-browser.js', ['asset-browser.js', 'text/javascript']],
  ['/workflow-builder.js', ['workflow-builder.js', 'text/javascript']],
  ['/connectors.js', ['connectors.js', 'text/javascript']],
  ['/type-tokens.css', ['type-tokens.css', 'text/css']],
  ['/brand/gridpm_full_dark.svg', ['brand/gridpm_full_dark.svg', 'image/svg+xml']],
  ['/brand/gridpm_full_light.svg', ['brand/gridpm_full_light.svg', 'image/svg+xml']],
  ['/brand/gridpm_logo_dark.svg', ['brand/gridpm_logo_dark.svg', 'image/svg+xml']],
  ['/brand/gridpm_logo_light.svg', ['brand/gridpm_logo_light.svg', 'image/svg+xml']],
  ['/brand/gridpm_wordm_dark.svg', ['brand/gridpm_wordm_dark.svg', 'image/svg+xml']],
  ['/brand/gridpm_wordm_light.svg', ['brand/gridpm_wordm_light.svg', 'image/svg+xml']],
  ['/', ['index.html', 'text/html']], ['/app.js', ['app.js', 'text/javascript']], ['/tutorial.js', ['tutorial.js', 'text/javascript']],
  ['/theme.js', ['theme.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
  ['/brand/inter-OFL.txt', ['brand/inter-OFL.txt', 'text/plain']],
  ['/brand/inter.ttf', ['brand/inter.ttf', 'font/ttf']]
]);
const statuses = new Set(['todo','in_progress','blocked','done','review']);
const fail = (status, message) => Object.assign(new Error(message), { status });
const assert = (ok, status, message) => { if (!ok) throw fail(status, message); };
const canEdit = (actor, item) => actor === 'lea' || [item.assignee, item.responsible, item.projectLead].includes(actor);
const log = (item, actor, action) => {
  item.activity ??= [];
  item.activity.push({ actor, action, at: new Date().toISOString() });
};
async function readJson(req) {
  let payload = '';
  for await (const chunk of req) {
    payload += chunk;
    assert(payload.length <= 64000, 413, 'Die Änderung ist zu groß.');
  }
  try { return JSON.parse(payload); } catch { throw fail(400, 'Ungültige Eingabe.'); }
}
function validPoint(point) {
  return point && Number.isSafeInteger(point.x) && Number.isSafeInteger(point.y);
}
function setPoint(item, layer, point) {
  item.canvasPositions ??= {};
  item.canvasPositions[layer] = { x:point.x, y:point.y };
}
function projectFrame(project, id) {
  const frame = project.frames?.find(frame => frame.id === id);
  assert(frame, 404, 'Der Rahmen wurde nicht gefunden.');
  return frame;
}
function makeWorkflow(project,ids,title,include,frame) {
  return {id:randomUUID(),title,version:1,method:project.method,sourceProjectId:project.id,sourceItemIds:ids,
    include,template:buildWorkflowTemplate(project,ids,include,frame)};
}
function changeItemStatus(project,item,status,actor) {
  assert(statuses.has(status),400,'Ungültiger Status.');
  if(status===item.status)return;
  if(status==='done'){
    const predecessors=new Set([...project.links.filter(link=>link.target===item.id&&link.type==='blocks').map(link=>link.source),...(item.type==='milestone'?item.deliverableIds||[]:[])]);
    const required=new Set(item.requiredApprovalIds||[]);
    const blockers=project.items.filter(candidate=>(predecessors.has(candidate.id)&&candidate.status!=='done')||
      (required.has(candidate.id)&&candidate.approval?.decision!=='approved'));
    assert([...required].every(id=>project.items.some(candidate=>candidate.id===id)),409,'Eine erforderliche Freigabe fehlt.');
    assert(!blockers.length,409,'Offene Vorgänger: '+blockers.map(blocker=>blocker.title).join(', ')+'.');
  }
  item.status=status;
  if(status==='done')log(item,actor,'Als erledigt markiert');
}

function insertWorkflow(data,project,workflow,{layer,x,y}) {
  const template=workflowTemplate(data,workflow);
  assert(template?.items.length,404,'Dieser Workflow enthält keine Items.');
  const ids=new Map(template.items.map(entry=>[entry.id,randomUUID()]));
  for(const entry of template.items){
    const props=structuredClone(entry.props);
    for(const field of ['requiredApprovalIds','orderedItemIds']){
      if(props[field])props[field]=props[field].map(id=>ids.get(id)).filter(Boolean);
    }
    for(const field of ['sprintGoalId','sprintBacklogId','budgetRef']){
      if(props[field])props[field]=ids.get(props[field]);
    }
    if(props.approval)props.approval={...props.approval,decision:'pending',history:[]};
    const item={id:ids.get(entry.id),type:entry.type,title:entry.title,status:'todo',...props};
    const point={x:x+entry.x,y:y+entry.y};
    assert(validPoint(point),400,'Ungültige Kartenposition.');
    setPoint(item,layer,point);
    project.items.push(item);
  }
  for(const link of template.links)project.links.push({source:ids.get(link.source),target:ids.get(link.target),type:link.type});
  project.frames ??= [];
  project.frames.push({id:randomUUID(),title:workflow.title,layer,itemIds:[...ids.values()],x,y,width:template.width,height:template.height});
}
function setupProject(data,command,actor) {
  const title=String(command.title||'').trim().slice(0,180);
  const method=command.method;
  assert(title&&['classic','agile'].includes(method)&&command.startsOn,400,'Projektname, Methode und Startdatum sind erforderlich.');
  const template=projectTemplates.find(template=>template.id===command.templateId&&template.method===method);
  assert(!command.templateId||template,400,'Wähle eine passende Projektvorlage.');
  const project={id:randomUUID(),title,method,health:'on_track',items:[],links:[]};
  const participants=new Set([actor,...(command.memberIds||[])]);
  const charts=(command.chartIds||[]).map(id=>data.organizationCharts.find(chart=>chart.id===id));
  assert(charts.every(Boolean),400,'Ein ausgewähltes Organigramm fehlt.');
  project.organizationChartIds=charts.map(chart=>chart.id);
  for(const chart of charts){
    for(const team of data.teams.filter(team=>chart.teamIds.includes(team.id))){
      const members=chart.members?.[team.id]||data.people.filter(person=>person.teamId===team.id).map(person=>person.id);
      for(const id of [chart.leaders?.[team.id],...members])if(id)participants.add(id);
    }
  }
  const known=id=>data.people.some(person=>person.id===id);
  assert([...participants].every(known),400,'Mindestens eine ausgewählte Person fehlt.');
  let sponsorId=command.sponsorId||null;
  const planned=command.newPeople||[];
  assert(Array.isArray(planned)&&planned.length<=25,400,'Lege höchstens 25 Personen auf einmal an.');
  for(const entry of planned){
    const who=String(entry.name||'').trim().slice(0,120), email=String(entry.email||'').trim().toLowerCase();
    assert(who&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),400,'Neue Personen brauchen einen Namen und eine gültige E-Mail-Adresse.');
    assert(!data.people.some(person=>person.email?.toLowerCase()===email),409,'Diese E-Mail-Adresse ist bereits hinterlegt.');
    const id=randomUUID();
    data.people.push({id,name:who,email,competencies:[],online:false});
    participants.add(id);
    if(entry.role==='sponsor')sponsorId=id;
    if(entry.invite){
      const settings=data.companySettings??={};
      const invitations=settings.invitations??=[];
      invitations.push({id:randomUUID(),personId:id,projectId:project.id,email,role:'member',createdAt:new Date().toISOString()});
    }
  }
  const projectLead=command.projectLead||actor;
  assert(known(projectLead)&&(!sponsorId||known(sponsorId)),400,'Projektleitung oder Sponsor fehlt.');
  participants.add(projectLead);
  if(sponsorId)participants.add(sponsorId);
  project.memberIds=[...participants];
  const goalId=method==='classic'?'goal':'product-goal';
  const charter={id:method==='classic'?'charter':'scrum-charter',type:'charter',title,status:'todo',projectLead,criticalPath:true,scope:[],goalId,
    description:String(command.charter?.description||'').slice(0,10000)};
  const goal={id:goalId,type:method==='classic'?'project_goal':'product_goal',title:String(command.goal||'').trim().slice(0,180)||(method==='classic'?'Projektziel festlegen':'Produktziel festlegen'),
    description:String(command.goalDescription||'').slice(0,10000),status:'todo',criticalPath:true};
  project.items.push(charter,goal);
  applyCharterChanges(data,project,charter,{charter:{...command.charter,startsOn:command.startsOn,deadline:command.deadline},confirmScope:true},actor);
  if(command.stakeholderIds){
    assert(Array.isArray(command.stakeholderIds)&&command.stakeholderIds.every(known),400,'Mindestens ein Stakeholder fehlt.');
    charter.stakeholderIds=[...new Set(command.stakeholderIds)];
  }
  charter.sponsorId=sponsorId;
  delete charter.approval;
  charter.status='todo';
  charter.approvalDraft=!(command.submitCharter&&sponsorId);
  if(!charter.approvalDraft)queueCharterApproval(data,charter,actor,null);
  if(command.successCriteria)editGoalCriteria(goal,command.successCriteria);
  const headlineItems=[['milestone',command.milestones],['deliverable',command.deliverables]].flatMap(([type,titles])=>{
    assert(!titles||Array.isArray(titles)&&titles.length<=40,400,'Erfasse bis zu 40 Meilensteine oder Liefergegenstände.');
    return (titles||[]).map(title=>({id:randomUUID(),type,title:String(title).trim().slice(0,180),status:'todo'})).filter(item=>item.title);
  });
  project.items.push(...headlineItems);
  charter.charterMilestones=headlineItems.map(item=>item.id);
  if(template){
    const cards=template.cards.map(([type,title])=>({id:randomUUID(),type,title,status:'todo'}));
    if(method==='classic'){
      const [pack,deliverable,milestone]=cards;
      project.links.push({source:charter.id,target:pack.id,type:'authorizes'},{source:pack.id,target:deliverable.id,type:'blocks'},
        {source:deliverable.id,target:milestone.id,type:'blocks'},{source:milestone.id,target:goalId,type:'contributes_to'});
    }else{
      const [backlog,sprint,sprintGoal,sprintBacklog]=cards;
      backlog.productGoalId=goalId;
      Object.assign(sprint,{sprintGoalId:sprintGoal.id,sprintBacklogId:sprintBacklog.id});
      Object.assign(sprintBacklog,{sprintId:sprint.id,sprintGoalId:sprintGoal.id});
    }
    project.items.push(...cards);
  }
  const workflowIds=[...new Set(command.workflowIds||[])];
  let workflowX=52;
  for(const id of workflowIds){
    const workflow=data.workflows.find(entry=>entry.id===id&&entry.method===method);
    assert(workflow,400,'Wähle Workflows für die gewählte Projektmethode.');
    const width=workflowTemplate(data,workflow)?.width||390;
    const point={x:workflowX,y:template?1120:1060};
    insertWorkflow(data,project,workflow,{layer:2,...point});
    const frame=project.frames.at(-1);
    // Keep template cards at the same place when the project switches to full detail.
    for(const item of project.items.filter(item=>frame.itemIds.includes(item.id)))setPoint(item,3,item.canvasPositions[2]);
    workflowX+=width+80;
  }
  project.modules=[];
  data.projects.push(project);
  if(command.modules!==undefined){
    studioChange(data,project,{op:'layout',modules:command.modules},actor);
    assert(!project.modules.some(m=>m.type==='Gantt'&&method==='agile'&&!project.scrumGantt),400,'Gantt ist hier nicht verfügbar.');
  }
  numberProjects(data.projects);
  data.channels.push({id:randomUUID(),projectId:project.id,name:'allgemein'});

}

const undoActions=new Set(['move_item','frame_move','frame_resize','assign_task_package','dependency_add','dependency_edit','archive_item']);
function canvasSnapshot(project) {
  return {
    items:project.items.map(({id,canvasPositions,archivedAt,archivedBy})=>({id,canvasPositions:structuredClone(canvasPositions??null),archivedAt:archivedAt??null,archivedBy:archivedBy??null})),
    frames:structuredClone(project.frames||[]),
    links:structuredClone(project.links).sort((a,b)=>linkKey(a).localeCompare(linkKey(b)))
  };
}
function linkKey(link) { return JSON.stringify([link.source,link.target,link.type]); }
function recordCanvasUndo(project,before,actor) {
  const after=canvasSnapshot(project), changes={items:[]};
  const itemFields=['canvasPositions','archivedAt','archivedBy'];
  after.items.forEach((value,index)=>{
    const original=before.items[index];
    const fields=itemFields.filter(key=>!isDeepStrictEqual(original[key],value[key]));
    if(fields.length)changes.items.push({id:value.id,fields,before:original,after:value});
  });
  for(const key of ['frames','links'])if(!isDeepStrictEqual(before[key],after[key]))changes[key]={before:before[key],after:after[key]};
  if(!changes.items.length&&!changes.frames&&!changes.links)return;
  project.canvasUndo??={};
  project.canvasUndo[actor]=[...(project.canvasUndo[actor]||[]),changes].slice(-30);
}
function undoCanvas(project,actor) {
  const history=project.canvasUndo?.[actor];
  const entry=history?.at(-1);
  assert(entry,409,'Für dich gibt es keine Canvas-Aktion zum Rückgängigmachen.');
  const current=canvasSnapshot(project);
  const conflict='Seit deiner Aktion wurde die Canvas an dieser Stelle geändert.';
  for(const change of entry.items){
    const value=current.items.find(item=>item.id===change.id);
    assert(value&&change.fields.every(key=>isDeepStrictEqual(value[key],change.after[key])),409,conflict);
  }
  for(const key of ['frames','links']){
    if(entry[key])assert(isDeepStrictEqual(current[key],entry[key].after),409,conflict);
  }
  for(const change of entry.items){
    const item=project.items.find(item=>item.id===change.id);
    for(const key of change.fields){
      if(change.before[key]===null)delete item[key];
      else item[key]=change.before[key];
    }
    log(item,actor,'Canvas-Aktion rückgängig gemacht');
  }
  for(const key of ['frames','links'])if(entry[key])project[key]=entry[key].before;
  history.pop();
}
function placeScrumBacklogItem(project,item,sprint){
  if(sprint)item.sprintId=sprint.id;
  else delete item.sprintId;
  for(const entry of project.items.filter(entry=>entry.type==='sprint_backlog')){
    const assigned=sprint&&(entry.id===sprint.sprintBacklogId||entry.sprintId===sprint.id);
    entry.orderedItemIds=[...(entry.orderedItemIds||[]).filter(id=>id!==item.id),...(assigned?[item.id]:[])];
  }
}
function saveEffort(item,command){
  for(const key of ['estimateMinutes','remainingMinutes']){
    const value=command[key];
    if(value===undefined)continue;
    assert(['task','work_package'].includes(item.type),400,'Aufwand ist nur für Aufgaben und Arbeitspakete verfügbar.');
    assert(value===null||Number.isSafeInteger(value)&&value>=0&&value<=6000000,400,'Ungültiger Aufwand.');
    if(value===null)delete item[key];
    else item[key]=value;
  }
}
function mutate(data, command, actor) {
  const { action, projectId, itemId } = command;
  if(action==='studio'&&['profile','report','reportAction'].includes(command.op))return changeReports(data,command,actor,assert);
  if(action==='studio')return studioChange(data,data.projects.find(p=>p.id===projectId),command,actor);
  if(command.method==='scrum')command={...command,method:'agile'};
  if(['competency_rate','budget_policy','calc_save','calc_submit','calc_decide'].includes(action))return calculateBudget(data,command,actor);
  if(action?.startsWith('company_')||['org_chart','org_team','org_move','org_layout','org_frame','org_resource_arrange','org_resource_remove','approval_template','done_template_save'].includes(action)){applyOperations(data,null,null,command,actor);return;}
  if(action==='create_project'){
    assert(actor==='lea',403,'Projekte legt die Projektleitung an.');
    return setupProject(data,command,actor);
  }
  if(action==='workflow_builder_save'){
    assert(companyCan(data,actor,'workflows'),403,'Deine Rolle darf keine Workflow-Vorlagen bearbeiten.');
    const workflow=data.workflows.find(entry=>entry.id===command.workflowId);
    assert(!command.workflowId||workflow,404,'Workflow fehlt.');
    assert(!workflow||workflow.version===command.version,409,'Die Vorlage wurde inzwischen geändert. Öffne sie erneut.');
    const title=String(command.title||'').trim();
    assert(title&&title.length<=120,400,'Gib einen Workflow-Titel mit bis zu 120 Zeichen ein.');
    const method=workflow?.method||command.method;
    assert(['classic','agile'].includes(method),400,'Wähle eine Projektmethode.');
    const previous=workflow&&workflowTemplate(data,workflow);
    const oldItems=new Map((previous?.items||[]).map(item=>[item.id,item]));
    assert(Array.isArray(command.items)&&command.items.length&&command.items.length<=250,400,'Eine Vorlage benötigt zwischen einem und 250 Items.');
    const allowed=creatableItemTypes(method).filter(type=>type!=='product_backlog');
    const ids=new Set();
    const items=command.items.map(item=>{
      assert(item&&typeof item.id==='string'&&item.id.length<=120&&!ids.has(item.id)&&validPoint(item)&&Math.abs(item.x)<=101000&&Math.abs(item.y)<=101000,400,'Prüfe IDs und Positionen der Karten.');
      ids.add(item.id);
      const old=oldItems.get(item.id);
      assert(old?old.type===item.type:allowed.includes(item.type),400,'Dieser Item-Typ passt nicht zur Vorlage.');
      const cardTitle=String(item.title||'').trim();
      assert(cardTitle&&cardTitle.length<=180,400,'Gib jeder Karte einen Titel.');
      const props={...structuredClone(old?.props||{}),description:String(item.props?.description||'').slice(0,10000)};
      if(!old&&item.type==='approval')props.approval={fileRequired:false};
      return {id:item.id,type:item.type,title:cardTitle,x:item.x,y:item.y,props};
    });
    const left=Math.min(0,...items.map(item=>item.x-24)), top=Math.min(0,...items.map(item=>item.y-28));
    for(const item of items){item.x-=left;item.y-=top;}
    assert(Array.isArray(command.links)&&command.links.length<=1000,400,'Prüfe die Verbindungen der Vorlage.');
    const key=link=>JSON.stringify([link.source,link.target,link.type]);
    const oldLinks=new Set((previous?.links||[]).map(key)), seen=new Set(), outgoing=new Map();
    const links=command.links.map(link=>{
      assert(link&&link.source!==link.target&&ids.has(link.source)&&ids.has(link.target),400,'Eine Verbindung braucht zwei vorhandene Karten.');
      const id=key(link);
      assert(!seen.has(id)&&(link.type==='blocks'||oldLinks.has(id)),400,'Ungültige oder doppelte Verbindung.');
      seen.add(id);
      if(link.type==='blocks')outgoing.set(link.source,[...(outgoing.get(link.source)||[]),link.target]);
      return {source:link.source,target:link.target,type:link.type};
    });
    const checked=new Set(), branch=new Set();
    function checkCycle(id){
      assert(!branch.has(id),400,'Abhängigkeiten dürfen keinen Kreis bilden.');
      if(checked.has(id))return;
      branch.add(id);
      for(const target of outgoing.get(id)||[])checkCycle(target);
      branch.delete(id);
      checked.add(id);
    }
    for(const id of ids)checkCycle(id);
    const template={items,links,width:Math.max(...items.map(item=>item.x+canvasCardWidth(item)+24)),
      height:Math.max(...items.map(item=>item.y+132))};
    if(workflow)Object.assign(workflow,{title,template,version:(workflow.version||1)+1});
    else data.workflows.push({id:randomUUID(),title,method,version:1,template,include:{structure:true,dependencies:true}});
    return;
  }
  if(action==='workflow_edit'){
    assert(companyCan(data,actor,'workflows'),403,'Deine Rolle darf keine Workflow-Vorlagen bearbeiten.');
    const workflow=data.workflows.find(entry=>entry.id===command.workflowId);
    assert(workflow,404,'Workflow fehlt.');
    const template=structuredClone(workflowTemplate(data,workflow));
    assert(template?.items.length,404,'Dieser Workflow enthält keine Items.');
    const title=String(command.title||'').trim();
    assert(title&&title.length<=120,400,'Gib einen Workflow-Titel mit bis zu 120 Zeichen ein.');
    assert(Array.isArray(command.cards)&&command.cards.length===template.items.length,400,'Die Karten der Vorlage fehlen.');
    const edits=new Map(command.cards.map(card=>[card.id,card]));
    for(const entry of template.items){
      const edit=edits.get(entry.id);
      const cardTitle=String(edit?.title||'').trim();
      assert(edit&&cardTitle&&cardTitle.length<=180&&validPoint(edit)&&edit.x>=0&&edit.y>=0,400,'Prüfe Titel und Position aller Karten.');
      Object.assign(entry,{title:cardTitle,x:edit.x,y:edit.y});
      entry.props={...entry.props,description:String(edit.description||'').slice(0,10000)};
    }
    template.width=Math.max(template.width,...template.items.map(entry=>entry.x+canvasCardWidth(entry)+24));
    template.height=Math.max(template.height,...template.items.map(entry=>entry.y+132));
    Object.assign(workflow,{title,template,version:(workflow.version||1)+1});
    return;
  }
  const project = data.projects.find(project => project.id === (action==='workflow'?command.sourceProjectId||projectId:projectId));
  if(['timer_start','timer_pause','timer_resume','timer_stop','timer_book','timer_cancel'].includes(action))return changeTimer(data,project,command,actor);
  if(['time_save','time_assign','time_discard'].includes(action))return pendingTime(data,command,actor);
  assert(project, 404, 'Projekt fehlt.');
  if(action==='project_close'||action==='project_reopen'){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(actor===lead||companyRoleId(data,actor)==='admin',403,'Nur die Projektleitung oder Administration kann den Projektstatus ändern.');
    if(action==='project_close'){
      assert(!project.closedAt,409,'Das Projekt ist bereits abgeschlossen.');
      assert(!projectCloseBlockers(project).length,409,'Erledige die offenen Arbeiten und Freigaben vor dem Projektabschluss.');
      project.closedAt=new Date().toISOString();
      project.closedBy=actor;
    }else{
      assert(project.closedAt,409,'Das Projekt ist geöffnet.');
      delete project.closedAt;
      delete project.closedBy;
    }
    return;
  }
  if(['rate_save','cost_type','booking_add','booking_void','booking_price'].includes(action))return book(data,project,command,actor);
  const item = project.items.find(item => item.id === itemId);
  if(['project_broadcast_like','project_broadcast_comment'].includes(action)){
    assert(canReadProjectBroadcast(data,project,actor),403,'Diese Meldung gehört zum Projektteam.');
    const post=project.broadcasts?.find(entry=>entry.id===command.broadcastId);
    assert(post,404,'Der Project Broadcast wurde nicht gefunden.');
    if(action==='project_broadcast_like'){
      assert(typeof command.liked==='boolean',400,'Ungültige Reaktion.');
      const likes=new Set(post.likes||[]);
      if(command.liked)likes.add(actor);
      else likes.delete(actor);
      post.likes=[...likes];
    }else{
      const text=typeof command.text==='string'?command.text.trim():'';
      assert(text&&text.length<=1500,400,'Gib einen Kommentar mit bis zu 1.500 Zeichen ein.');
      post.comments??=[];
      post.comments.push({id:randomUUID(),text,authorId:actor,at:new Date().toISOString()});
    }
    return;
  }
  if(action==='project_broadcast'){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(lead&&lead===actor,403,'Nur die Projektleitung kann einen Project Broadcast veröffentlichen.');
    const title=typeof command.title==='string'?command.title.trim():'';
    const text=typeof command.text==='string'?command.text.trim():'';
    assert(title&&title.length<=120&&text&&text.length<=3000,400,'Gib einen Titel und eine Nachricht ein.');
    const references=command.references??[];
    assert(Array.isArray(references)&&references.length<=100&&references.every(ref=>
      ref&&typeof ref.token==='string'&&/^#\[[^\]\r\n]+\]$/.test(ref.token)&&text.includes(ref.token)&&
      (ref.kind==='item'?project.items.some(entry=>entry.id===ref.id&&!entry.archivedAt):
        ref.kind==='file'&&data.assets.some(asset=>asset.id===ref.id&&asset.projectId===project.id))
    ),400,'Verlinke nur Items und Dateien aus diesem Projekt.');
    project.broadcasts??=[];
    project.broadcasts.push({id:randomUUID(),title,text,references:references.map(({id,kind,token})=>({id,kind,token})),authorId:actor,at:new Date().toISOString()});
    return;
  }
  if(['scrum_frame_move','scrum_frame_resize','scrum_frame_rename'].includes(action)){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(canCreateProjectItem(data,project,actor)||actor===lead,403,'Du darfst diesen Sprint-Rahmen nicht bearbeiten.');
    assert(project.method==='agile'&&item?.type==='sprint'&&!item.archivedAt,400,'Der Sprint fehlt.');
    if(action==='scrum_frame_rename'){
      const title=typeof command.title==='string'?command.title.trim():'';
      assert(title&&title.length<=180,400,'Gib einen Sprintnamen mit bis zu 180 Zeichen ein.');
      item.title=title;
      return;
    }
    const {layer,box}=command;
    assert([1,2,3].includes(layer)&&validPoint(box)&&[box.width,box.height].every(value=>Number.isSafeInteger(value)&&value>=40&&value<=400000),
      400,'Ungültige Rahmengröße oder Position.');
    const move=action==='scrum_frame_move';
    const {dx=0,dy=0,points=[]}=command;
    assert(Number.isSafeInteger(dx)&&Number.isSafeInteger(dy)&&Array.isArray(points)&&points.length<=1000&&points.every(validPoint),
      400,'Ungültige Kartenpositionen.');
    const members=project.items.filter(entry=>!entry.archivedAt&&scrumSprintId(project,entry)===item.id);
    const pointsById=new Map(points.map(point=>[point.id,point]));
    assert(pointsById.size===points.length&&points.every(point=>members.some(member=>member.id===point.id)),400,'Ungültige Sprint-Items.');
    for(const member of members){
      const original=member.canvasPositions?.[layer];
      const point=pointsById.get(member.id)||(move&&original&&{x:original.x+dx,y:original.y+dy});
      if(point){assert(validPoint(point),400,'Ungültige Item-Position.');setPoint(member,layer,point);}
    }
    item.scrumFrameBounds??={};
    item.scrumFrameBounds[layer]=box;
    return;
  }
  if(action==='scrum_start'||action==='scrum_reopen'){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(actor===lead||companyRoleId(data,actor)==='admin',403,'Nur Projektleitung und Administration starten oder öffnen Sprints.');
    assert(project.method==='agile'&&item?.type==='sprint'&&!item.archivedAt,400,'Der Sprint fehlt.');
    const reopening=action==='scrum_reopen';
    assert(reopening?item.status==='done':item.status==='todo',409,'Der Sprint hat bereits einen anderen Status.');
    if(reopening&&item.sprintClosure){
      item.sprintClosureHistory??=[];
      item.sprintClosureHistory.push(item.sprintClosure);
      delete item.sprintClosure;
    }
    item.status='in_progress';
    delete item.completedOn;
    log(item,actor,reopening?'Sprint wieder geöffnet':'Sprint gestartet');
    return;
  }
  if(action==='scrum_close'){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(actor===lead||companyRoleId(data,actor)==='admin',403,'Nur Projektleitung und Administration schließen Sprints ab.');
    assert(project.method==='agile'&&item?.type==='sprint'&&!item.archivedAt,400,'Der Sprint fehlt.');
    assert(item.status==='in_progress'&&!item.sprintClosure,409,'Nur ein laufender Sprint kann abgeschlossen werden.');
    const next=project.items.find(entry=>entry.id===command.nextSprintId&&entry.type==='sprint'&&!entry.archivedAt);
    assert(command.nextSprintId===null||next&&(next.status==='todo'||next.status==='in_progress')&&next!==item,
      400,'Wähle einen anderen offenen Sprint oder den Backlog.');
    const belongs=entry=>!entry.archivedAt&&scrumSprintId(project,entry)===item.id;
    const planned=scrumBacklog(project).filter(belongs);
    const carried=planned.filter(entry=>entry.status!=='done');
    const carriedIds=new Set(carried.map(entry=>entry.id));
    const members=project.items.filter(entry=>belongs(entry)&&!['sprint','sprint_goal','sprint_backlog'].includes(entry.type));
    item.sprintClosure={at:new Date().toISOString(),actor,nextSprintId:next?.id||null,nextSprintTitle:next?.title||null,
      entries:members.map(entry=>({id:entry.id,title:entry.title,type:entry.type,status:entry.status,carried:carriedIds.has(entry.id)}))};
    item.status='done';
    for(const entry of carried)placeScrumBacklogItem(project,entry,next);
    log(item,actor,'Sprint abgeschlossen');
    return;
  }
  if(['scrum_gantt','scrum_rank','scrum_plan'].includes(action)){
    assert(project.method==='agile',400,'Diese Aktion gehört zur Agile-Planung.');
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    const goal=project.items.find(entry=>entry.type==='product_goal'&&!entry.archivedAt);
    const backlog=project.items.find(entry=>entry.type==='product_backlog'&&!entry.archivedAt);
    if(action==='scrum_gantt'){
      assert(actor===lead||actor==='lea',403,'Nur die Projektleitung kann die Projektansichten einstellen.');
      assert(typeof command.enabled==='boolean',400,'Wähle die Sichtbarkeit für Gantt.');
      project.scrumGantt=command.enabled;
      return;
    }
    const entries=scrumBacklog(project);
    assert(entries.includes(item),400,'Der Backlog-Eintrag fehlt.');
    if(action==='scrum_rank'){
      assert([lead,goal?.productOwnerId,backlog?.responsible,'lea'].includes(actor),403,'Der Product Owner oder die Projektleitung ordnet den Backlog.');
      const from=entries.indexOf(item);
      const target=entries.find(entry=>entry.id===command.targetId);
      assert(command.targetId===undefined?[-1,1].includes(command.direction):
        target&&target!==item&&['before','after'].includes(command.placement),400,'Wähle eine gültige Einfügeposition.');
      if(target){
        entries.splice(from,1);
        entries.splice(entries.indexOf(target)+(command.placement==='after'?1:0),0,item);
      }else if(entries[from+command.direction]){
        const to=from+command.direction;
        [entries[from],entries[to]]=[entries[to],entries[from]];
      }
      const ids=entries.map(entry=>entry.id);
      if(backlog)backlog.orderedItemIds=ids;
      else project.scrumBacklogOrder=ids;
    }else{
      assert(canCreateProjectItem(data,project,actor)||actor===lead,403,'Du darfst diesen Sprint nicht planen.');
      const sprint=project.items.find(entry=>entry.id===command.sprintId&&entry.type==='sprint'&&!entry.archivedAt);
      assert(command.sprintId===null||sprint&&sprint.status!=='done',400,'Wähle einen offenen Sprint.');
      assert(!project.items.find(entry=>entry.id===scrumSprintId(project,item))?.sprintClosure,409,'Dieser Sprint wurde abgeschlossen.');
      if(command.canvasPosition){
        const point=command.canvasPosition;
        assert(sprint&&[2,3].includes(point.layer)&&validPoint(point),400,'Ungültige Position im Sprint-Rahmen.');
        setPoint(item,point.layer,point);
      }
      placeScrumBacklogItem(project,item,sprint);
    }
    return;
  }
  if(action==='gantt_reorder'){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(canCreateProjectItem(data,project,actor)||lead===actor,403,'Du darfst die Reihenfolge im Gantt nicht ändern.');
    const {targetId,placement}=command;
    const valid=id=>project.items.some(entry=>entry.id===id&&!entry.archivedAt&&!['budget','stakeholders'].includes(entry.type));
    assert(itemId!==targetId&&valid(itemId)&&valid(targetId)&&['before','after'].includes(placement),400,'Wähle zwei verschiedene aktive Gantt-Items.');
    const order=ganttItemOrder(project).filter(id=>id!==itemId);
    order.splice(order.indexOf(targetId)+(placement==='after'?1:0),0,itemId);
    project.ganttItemOrder=order;
    return;
  }
  if(action==='save_schedule_baseline'){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(lead===actor,403,'Nur die Projektleitung kann eine Baseline festschreiben.');
    const plan=schedulePlan(project);
    assert(plan.deadline,400,'Setze zuerst ein Projekt-Zieldatum.');
    const versions=project.scheduleBaselines??=[];
    const previous=versions.at(-1);
    const reason=typeof command.reason==='string'?command.reason.trim():'';
    assert(reason.length<=500&&(!previous||reason),400,'Gib für die neue Baseline eine Begründung mit bis zu 500 Zeichen ein.');
    assert(!previous||!isDeepStrictEqual(previous.plan,plan),409,'Der Terminplan entspricht bereits der letzten Baseline.');
    versions.push({version:(previous?.version||0)+1,createdAt:new Date().toISOString(),createdBy:actor,reason,plan});
    return;
  }

  if(action==='walk_start'||action==='walk_navigate'){
    assert(actor==='lea'||project.memberIds?.includes(actor),403,'Du hast keinen Zugriff auf dieses Projekt.');
    if(action==='walk_start'){
      assert(!project.activeWalkthrough,409,'Für dieses Projekt läuft bereits ein Walkthrough.');
      const queue=command.queue;
      assert(Array.isArray(queue)&&queue.length&&queue.length<=500&&new Set(queue).size===queue.length&&
        queue.every(id=>project.items.some(item=>item.id===id&&!item.archivedAt)),400,'Die Reihenfolge enthält ungültige Items.');
      project.activeWalkthrough={id:randomUUID(),leader:actor,label:String(command.label||'Walkthrough').slice(0,80),queue,index:0};
    }else{
      const walk=project.activeWalkthrough;
      assert(walk?.id===command.walkId&&walk.leader===actor,403,'Nur die Moderation steuert den Walkthrough.');
      if(command.direction==='end'){delete project.activeWalkthrough;return;}
      if(command.direction==='previous')walk.index=Math.max(0,walk.index-1);
      else if(command.direction==='next')walk.index=Math.min(walk.queue.length-1,walk.index+1);
      else if(command.direction==='defer'&&walk.index<walk.queue.length-1)walk.queue.push(...walk.queue.splice(walk.index,1));
      else assert(false,400,'Ungültige Walkthrough-Aktion.');
    }
    return;
  }
  if(action==='canvas_undo'){
    assert(actor==='lea'||project.memberIds?.includes(actor),403,'Du hast keinen Zugriff auf dieses Projekt.');
    undoCanvas(project,actor);
    return;
  }
  if(action==='archive_item'||action==='restore_item'){
    assert(item,404,'Item fehlt.');
    assert(canCreateProjectItem(data,project,actor),403,'Deine Rolle darf in diesem Projekt keine Items archivieren oder wiederherstellen.');
    if(action==='archive_item'&&!item.archivedAt){
      item.archivedAt=new Date().toISOString();
      item.archivedBy=actor;
      log(item,actor,'Item archiviert');
    }
    if(action==='restore_item'&&item.archivedAt){
      delete item.archivedAt;
      delete item.archivedBy;
      log(item,actor,'Item wiederhergestellt');
    }
    return;
  }
  assert(!item?.archivedAt,409,'Stelle dieses Item zuerst aus dem Archiv wieder her.');
  if(applyOperations(data,project,item,command,actor))return;
  if (action === 'create_item') {
    assert(canCreateProjectItem(data,project,actor),403,'Deine Rolle darf in diesem Projekt keine Items anlegen.');
    const types=creatableItemTypes(project.method);
    const title = String(command.title || '').trim().slice(0, 180);
    assert(title && types.includes(command.type), 400, 'Ein Titel und ein gültiger Item-Typ sind erforderlich.');
    const id = randomUUID();
    const isResponsible = ['approval','work_package','deliverable','milestone'].includes(command.type);
    const person = data.people.find(person => person.id === command.person);
    assert(command.type !== 'approval' || person, 400, 'Wähle die zuständige Person für die Freigabe.');
    assert(command.type!=='approval'||command.status===undefined||command.status==='todo',400,'Neue Freigaben beginnen im Status Offen.');
    const newItem = { id, title, type:command.type, status:'todo', criticalPath:command.criticalPath===true, description:String(command.description||'').slice(0,10000) };
    if(command.type!=='approval')editItemSchedule(newItem,{
      startsOn:command.type==='milestone'?undefined:command.startsOn,
      dueOn:command.dueOn
    });
    saveEffort(newItem,command);
    assignCompanyTags(data,newItem,command.tagIds);
    if (person) newItem[isResponsible?'responsible':'assignee'] = person.id;
    if (command.type === 'approval') newItem.approval = { decision:'pending', fileRequired:false, history:[] };
    if(command.epicId){
      assert(project.method==='agile'&&newItem.type==='user_story'&&project.items.some(entry=>
        entry.id===command.epicId&&entry.type==='epic'&&!entry.archivedAt),400,'Wähle ein Epic aus diesem Projekt.');
      newItem.epicId=command.epicId;
    }
    if(newItem.type==='epic'){
      const goal=project.items.find(entry=>entry.type==='product_goal'&&!entry.archivedAt);
      if(goal)newItem.productGoalId=goal.id;
    }
    if(command.structureParent){
      const key={sprint_goal:'sprintGoalId',sprint_backlog:'sprintBacklogId'}[newItem.type];
      const sprint=project.items.find(i=>i.type==='sprint'&&i.id===command.structureParent&&!i.archivedAt&&i.status!=='done');
      assert(project.method==='agile'&&key&&sprint,400,'Wähle einen offenen Sprint.');
      assert(availableStructureSprints(project,newItem.type).includes(sprint),409,'Dieses Element ist im Sprint bereits vorhanden.');
      sprint[key]=id;
      newItem.sprintId=sprint.id;
    }
    if(command.sprintId!==undefined){
      assert(project.method==='agile'&&['user_story','task','spike','increment'].includes(newItem.type)&&
        project.items.some(entry=>entry.id===command.sprintId&&entry.type==='sprint'&&!entry.archivedAt&&entry.status!=='done'),
      400,'Wähle einen offenen Sprint für dieses Item.');
      newItem.sprintId=command.sprintId;
    }
    if (command.predecessor) {
      assert(project.items.some(previous => previous.id === command.predecessor&&!previous.archivedAt), 400, 'Der Vorgänger fehlt.');
      project.links.push({ source:command.predecessor, target:id, type:'blocks' });
    }
    if(command.parentId){
      assert(command.type==='task'&&project.items.some(parent=>parent.id===command.parentId&&parent.type==='work_package'&&!parent.archivedAt),400,'Das Arbeitspaket fehlt.');
      project.links.push({source:command.parentId,target:id,type:'contains'});
    }
    if(command.canvasPosition){
      const point=command.canvasPosition;
      assert([1,2,3].includes(point.layer)&&validPoint(point),400,'Ungültige Canvas-Position.');
      setPoint(newItem,point.layer,point);
    }
    const sprintGoalTitle=String(command.sprintGoalTitle||'').trim().slice(0,180);
    if(newItem.type==='sprint'){
      // Automatic Agile cards use three columns starting at x=52, spaced by 475.
      const existing=project.items.filter(entry=>!entry.archivedAt);
      const goal=sprintGoalTitle?{id:randomUUID(),type:'sprint_goal',title:sprintGoalTitle,status:'todo',sprintId:id,description:''}:null;
      for(const layer of [1,2,3]){
        const cardRight=existing.map(entry=>(entry.canvasPositions?.[layer]?.x??1002)+canvasCardWidth(entry)+16);
        const sprintRight=existing.map(entry=>entry.scrumFrameBounds?.[layer]).filter(Boolean).map(box=>box.x+box.width);
        const frameRight=(project.frames||[]).filter(frame=>frame.layer===layer).map(frame=>frame.x+frame.width);
        const point={x:Math.max(52,...cardRight,...sprintRight,...frameRight)+80,y:112};
        setPoint(newItem,layer,point);
        if(goal)setPoint(goal,layer,point);
      }
      if(goal){
        newItem.sprintGoalId=goal.id;
        project.items.push(goal);
      }
    }
    if(command.subprojectId){
      assert(project.parts?.some(t=>t.id===command.subprojectId),400,'Teilprojekt fehlt.');
      newItem.subprojectId=command.subprojectId;
    }
    project.items.push(newItem);
    if(command.status!==undefined&&newItem.type!=='approval')changeItemStatus(project,newItem,command.status,actor);
    return;
  }
  if (action === 'message') {
    const channel = data.channels.find(channel => channel.id === command.channelId && channel.projectId === projectId);
    assert(canAccessChannel(data,project,channel,actor),403,'Du hast keinen Zugriff auf diesen Channel.');
    assert(channel && typeof command.text === 'string' && command.text.trim().length && command.text.length <= 4000, 400, 'Nachricht oder Kanal fehlt.');
    const replying=command.replyToId!==undefined;
    const parent=replying&&data.messages.find(entry=>entry.id===command.replyToId&&entry.channelId===channel.id);
    if(replying){
      assert(parent,404,'Die Nachricht wurde in diesem Kanal nicht gefunden.');
      assert(parent.itemRefs?.includes(itemId)&&project.items.some(item=>item.id===itemId&&!item.archivedAt),
        400,'Diese Nachricht gehört nicht zu diesem Item.');
    }
    const message={
      id: randomUUID(), channelId: channel.id, authorId: actor, body: command.text.trim(), createdAt:new Date().toISOString(),
      ...(replying?{replyToId:parent.id}:{}),
      itemRefs: [...new Set([...(replying?[itemId]:[]),...Array.from(command.text.matchAll(/(?:^|\s)#([a-z0-9-]+)(?=$|[\s.,!?;:])/gi),match=>match[1])])]
        .filter(id=>project.items.some(item=>item.id===id)),
      mentions: [...new Set([...command.text.matchAll(/(?:^|\s)@([a-z0-9-]+)(?=$|[\s.,!?;:])/gi)].map(match=>match[1].toLowerCase()))]
        .filter(id=>canAccessChannel(data,project,channel,id))
    };
    data.messages.push(message);
    return message;
  }
  if (action === 'frame_create') {
    const {layer,box,points} = command;
    assert([1,2,3].includes(layer) && validPoint(box) && [box.width,box.height].every(n=>Number.isSafeInteger(n)&&n>=30),400,'Ungültiger Rahmen.');
    assert(Array.isArray(points) && points.length>=2 && points.every(point=>validPoint(point)),400,'Ziehe den Rahmen um mindestens zwei Items.');
    const ids = points.map(point=>point.id);
    assert(new Set(ids).size===ids.length && ids.every(id=>project.items.some(item=>item.id===id)),400,'Ungültige Item-Auswahl.');
    project.frames ??= [];
    assert(!project.frames.some(frame=>frame.layer===layer&&frame.itemIds.some(id=>ids.includes(id))),409,'Ein ausgewähltes Item gehört schon zu einem Rahmen auf dieser Ebene.');
    for(const point of points)setPoint(project.items.find(item=>item.id===point.id),layer,point);
    project.frames.push({id:randomUUID(),title:'Gruppe',layer,itemIds:ids,x:box.x,y:box.y,width:box.width,height:box.height});
    return;
  }
  if (['frame_move','frame_resize','frame_remove','frame_rename'].includes(action)) {
    const frame = projectFrame(project,command.frameId);
    if(action==='frame_resize'){
      const {width,height}=command;
      assert(Number.isSafeInteger(width)&&width>=80&&width<=1000000&&
        Number.isSafeInteger(height)&&height>=60&&height<=1000000,400,'Ungültige Rahmengröße.');
      Object.assign(frame,{width,height});
      return;
    }
    if(action==='frame_rename'){
      const title=String(command.title||'').trim();
      assert(title&&title.length<=120,400,'Gib einen Gruppennamen mit maximal 120 Zeichen ein.');
      frame.title=title;
      return;
    }
    if(action==='frame_remove'){
      project.frames=project.frames.filter(other=>other!==frame);
      return;
    }
    assert(validPoint(command),400,'Ungültige Rahmenposition.');
    const dx=command.x-frame.x,dy=command.y-frame.y;
    assert([dx,dy].every(Number.isSafeInteger),400,'Ungültige Verschiebung.');
    for(const id of frame.itemIds){
      const member=project.items.find(item=>item.id===id), point=member?.canvasPositions?.[frame.layer];
      assert(validPoint(point),409,'Die Gruppe enthält eine ungültige Kartenposition.');
      const next={x:point.x+dx,y:point.y+dy};
      assert(validPoint(next),400,'Ungültige Kartenposition.');
      setPoint(member,frame.layer,next);
    }
    Object.assign(frame,{x:command.x,y:command.y});
    return;
  }
  if (action === 'workflow') {
    assert(companyCan(data,actor,'workflows'),403,'Deine Rolle darf keine Workflow-Vorlagen erstellen.');
    const frame=command.frameId ? projectFrame(project,command.frameId) : null;
    const ids = frame?.itemIds.filter(id=>project.items.some(item=>item.id===id&&!item.archivedAt)) || [...new Set(Array.isArray(command.itemIds)?command.itemIds:[])];
    assert(ids.length && ids.every(id => project.items.some(item => item.id === id&&!item.archivedAt)), 400, 'Wähle mindestens ein Item.');
    const title = String(command.title || '').trim().slice(0, 120);
    assert(title, 400, 'Gib einen Workflow-Titel ein.');
    const include={structure:true,dependencies:true,checklists:Boolean(command.checklists),assignees:Boolean(command.assignees)};
    data.workflows.push(makeWorkflow(project,ids,title,include,frame));
    return;
  }
  if (action === 'workflow_insert') {
    assert(actor==='lea',403,'Workflows fügt die Projektleitung ein.');
    const workflow=data.workflows.find(entry=>entry.id===command.workflowId);
    assert(workflow && workflow.method===project.method,400,'Wähle einen Workflow für diese Projektmethode.');
    const {layer,x,y}=command;
    assert([1,2,3].includes(layer)&&validPoint(command),400,'Ungültige Canvas-Position.');
    const start=project.items.length;
    insertWorkflow(data,project,workflow,{layer,x,y});
    if(command.subprojectId){
      assert(project.parts?.some(t=>t.id===command.subprojectId),400,'Teilprojekt fehlt.');
      for(const row of project.items.slice(start))row.subprojectId=command.subprojectId;
    }
    return;
  }
  if (['note_create','note_edit','note_move'].includes(action)) {
    const {layer,x,y,anchorId,noteId}=command;
    assert(validPoint(command),400,'Ungültige Notizposition.');
    project.canvasNotes ??= [];
    const note=project.canvasNotes.find(note=>note.id===noteId);
    if(action==='note_move'){
      assert(note,404,'Notiz fehlt.');
      Object.assign(note,{x,y});
      return;
    }
    const text=typeof command.text==='string'?command.text.trim():'';
    assert(text&&text.length<=1000,400,'Gib einen Notiztext mit bis zu 1.000 Zeichen ein.');
    assert(!anchorId||project.items.some(candidate=>candidate.id===anchorId),400,'Das Item zum Anheften fehlt.');
    const fields={text,x,y,anchorId:anchorId||null};
    if(action==='note_create'){
      assert([1,2,3].includes(layer),400,'Ungültige Canvas-Ebene.');
      project.canvasNotes.push({id:randomUUID(),layer,authorId:actor,...fields});
    }else{
      assert(note,404,'Notiz fehlt.');
      Object.assign(note,fields);
    }
    return;
  }
  if(action==='note_delete'){
    const note=project.canvasNotes?.find(note=>note.id===command.noteId);
    assert(note,404,'Notiz fehlt.');
    assert(actor===note.authorId||actor===project.items.find(item=>item.type==='charter')?.projectLead||actor==='lea',403,'Nur die erstellende Person oder die Projektleitung kann diese Notiz löschen.');
    project.canvasNotes=project.canvasNotes.filter(entry=>entry!==note);
    return;
  }
  assert(item, 404, 'Item fehlt.');
  if(action==='assign_task_package'){
    assert(item.type==='task'&&canCreateProjectItem(data,project,actor),403,'Du darfst diese Aufgabe keinem Arbeitspaket zuordnen.');
    const parent=project.items.find(candidate=>candidate.id===command.parentId&&candidate.type==='work_package'&&!candidate.archivedAt);
    assert(command.parentId===null||parent,400,'Das Arbeitspaket fehlt.');
    assert(validPoint(command),400,'Ungültige Canvas-Position.');
    const packageIds=new Set(project.items.filter(candidate=>candidate.type==='work_package').map(candidate=>candidate.id));
    project.links=project.links.filter(link=>!(link.type==='contains'&&link.target===item.id&&packageIds.has(link.source)));
    if(parent)project.links.push({source:parent.id,target:item.id,type:'contains'});
    else setPoint(item,3,command);
    return;
  }
  if (action === 'move_item') {
    const {layer,x,y} = command;
    assert([1,2,3].includes(layer) && [x,y].every(value => Number.isSafeInteger(value)), 400, 'Ungültige Canvas-Position.');
    setPoint(item,layer,{x,y});
    return;
  }

  if(action==='kanban_reorder'){
    const ordered=kanbanItems(project);
    const {targetId,placement}=command;
    const target=ordered.find(entry=>entry.id===targetId);
    assert(item&&target&&item!==target&&ordered.includes(item)&&item.status===target.status&&
      ['before','after'].includes(placement),400,'Wähle zwei verschiedene Karten derselben Spalte.');
    assert(canMoveKanbanItem(project,item,actor)||canCreateProjectItem(data,project,actor),403,'Du darfst diese Karte nicht umsortieren.');
    const ids=ordered.filter(entry=>entry!==item).map(entry=>entry.id);
    ids.splice(ids.indexOf(targetId)+(placement==='after'?1:0),0,item.id);
    project.kanbanItemOrder=ids;
    return;
  }
  if(action==='kanban_status'){
    assert(canMoveKanbanItem(project,item,actor),403,'Diese Karte kann nur von zuständigen Personen verschoben werden. Freigaben werden im Freigabe-Workflow entschieden.');
    const {status}=command;
    if(status==='done'&&item.type==='increment'&&item.doneTemplate){
      assert(item.doneTemplate.criteria.every(title=>item.definitionOfDone?.some(point=>point.title===title&&point.done))&&
        item.definitionOfDone?.every(point=>point.done),409,'Für ein erledigtes Increment müssen alle Prüfpunkte der Definition of Done erfüllt sein.');
    }
    const previous=item.status;
    changeItemStatus(project,item,status,actor);
    if(status!==previous&&status!=='done')log(item,actor,'Status im Kanban geändert');
    return;
  }
  if(action==='gantt_schedule'){
    const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
    assert(item.type!=='charter',400,'Die Projekttermine werden im Projektauftrag geändert.');
    assert(actor===lead||canEdit(actor,item)||responsibleParent(project,item)?.responsible===actor,403,'Du darfst die Termine dieses Items nicht ändern.');
    assert(command.startsOn===undefined||item.type!=='milestone',400,'Ein Meilenstein hat nur ein Soll-Datum.');
    assert(['startsOn','dueOn'].some(key=>command[key]!==undefined)&&
      ['startsOn','dueOn'].every(key=>command[key]===undefined||typeof command[key]==='string'&&command[key].length===10),400,'Wähle gültige Termine.');
    editItemSchedule(item,command);
    log(item,actor,'Termine im Gantt geändert');
    return;
  }
  if(action==='dependency_edit'){
    const {previous,sourceId,targetId,remove}=command;
    const link=project.links.find(entry=>entry.source===previous?.source&&entry.target===previous?.target&&entry.type===previous?.type);
    assert(link,404,'Diese Verbindung wurde bereits geändert oder entfernt.');
    const oldTarget=project.items.find(entry=>entry.id===link.target&&!entry.archivedAt);
    const allowed=target=>target&&(canCreateProjectItem(data,project,actor)||canEdit(actor,target)||responsibleParent(project,target)?.responsible===actor);
    assert(allowed(oldTarget),403,'Du darfst diese Verbindung nicht bearbeiten.');
    assert(link.type!=='contains'&&!oldTarget.requiredApprovalIds?.includes(link.source),409,'Diese Verbindung gehört zur Aufgabenstruktur oder zu einer Pflichtfreigabe.');
    if(remove){
      project.links=project.links.filter(entry=>entry!==link);
      log(oldTarget,actor,'Verbindung entfernt');
      return;
    }
    const source=project.items.find(entry=>entry.id===sourceId&&!entry.archivedAt);
    const target=project.items.find(entry=>entry.id===targetId&&!entry.archivedAt);
    assert(source&&target&&source!==target,400,'Wähle zwei verschiedene aktive Karten.');
    assert(allowed(target),403,'Du darfst keine Verbindung zu dieser Karte anlegen.');
    if(link.source===sourceId&&link.target===targetId)return;
    assert(!project.links.some(entry=>entry.source===sourceId&&entry.target===targetId&&entry.type===link.type),409,'Diese Verbindung gibt es bereits.');
    project.links=project.links.filter(entry=>entry!==link);
    if(link.type==='blocks'){
      const incoming=project.links.filter(entry=>entry.target===targetId&&entry.type==='blocks').map(entry=>entry.source);
      updateDependencies(project,target,[...incoming,sourceId]);
    }else{
      project.links.push({source:sourceId,target:targetId,type:link.type});
    }
    log(oldTarget,actor,'Verbindung geändert');
    if(target!==oldTarget)log(target,actor,'Verbindung hinzugefügt: '+source.title);
    return;
  }
  if(action==='dependency_add'){
    const source=project.items.find(candidate=>candidate.id===command.sourceId&&!candidate.archivedAt);
    assert(source&&item&&!item.archivedAt&&source.id!==item.id,400,'Wähle zwei verschiedene aktive Karten.');
    assert(canCreateProjectItem(data,project,actor)||canEdit(actor,item)||responsibleParent(project,item)?.responsible===actor,403,'Du darfst die Abhängigkeiten dieses Items nicht bearbeiten.');
    const incoming=project.links.filter(link=>link.target===item.id&&link.type==='blocks').map(link=>link.source);
    if(incoming.includes(source.id))return;
    updateDependencies(project,item,[...incoming,source.id]);
    log(item,actor,'Vorgänger verknüpft: '+source.title);
    return;
  }
  if(action==='approval_resubmit'){
    assert(item?.approval?.decision==='changes_requested',409,'Diese Freigabe wartet auf keine Nacharbeit.');
    const sourceIds=new Set(project.links.filter(link=>link.target===itemId&&link.type==='blocks').map(link=>link.source));
    const owner=project.items.some(candidate=>(sourceIds.has(candidate.id)||candidate.id===item.gatedItemId)&&canEdit(actor,candidate));
    assert(canEdit(actor,item)||owner,403,'Die zuständigen Personen reichen die Nacharbeit erneut ein.');
    const asset=command.assetId||item.approval.assetId;
    assert(!item.approval.fileRequired||asset,400,'Wähle die Datei für die Freigabe.');
    assert(!asset||data.assets.some(entry=>entry.id===asset&&entry.projectId===projectId),400,'Die Datei gehört nicht zu diesem Projekt.');
    item.approval.assetId=asset||null;
    restartApproval(data,item,actor,'Nacharbeit erneut eingereicht.');
    return;
  }
  if(action==='charter_submit'){
    assert(item.type==='charter'&&item.sponsorId&&(actor==='lea'||item.projectLead===actor),403,'Die Projektleitung kann einen Auftrag mit Sponsor einreichen.');
    assert(!item.approval,409,'Der Projektauftrag wurde bereits eingereicht.');
    item.approvalDraft=false;
    queueCharterApproval(data,item,actor,'Projektauftrag zur Sponsor-Freigabe eingereicht.');
    return;
  }
  if (action === 'approval') {
    assert(['approval','charter'].includes(item.type) && activeApprovalStep(data,item)?.personId === actor, 403, 'Diese Freigabe gehört der zuständigen Person dieser Ebene.');
    assert(item.approval.decision === 'pending', 409, 'Diese Version ist entschieden. Reiche Nacharbeit als neue Version ein.');
    assert(['approved','changes_requested'].includes(command.decision), 400, 'Ungültige Entscheidung.');
    assert(!item.approval.fileRequired || command.decision !== 'approved' || data.assets.some(asset => asset.id === item.approval.assetId && asset.projectId === projectId), 409, 'Für die Freigabe ist eine verknüpfte Datei erforderlich.');
    const inbound = project.links.filter(link => link.target === itemId && link.type === 'blocks');
    assert(command.decision !== 'approved' || inbound.every(link => project.items.find(source => source.id === link.source)?.status === 'done'), 409, 'Ein vorheriger Schritt ist noch offen.');
    const note = String(command.note || '').trim().slice(0, 2000);
    assert(command.decision !== 'changes_requested' || note, 400, 'Beschreibe die nötige Nacharbeit.');
    const stage = item.approval.stageIndex||0;
    const steps = approvalSteps(data,item);
    recordApproval(data,item,actor,command.decision,note);
    if(command.decision==='approved'&&stage+1<steps.length){
      item.approval.stageIndex=stage+1;
      item.approval.decision='pending';
      item.status='in_progress';
      item.responsible=steps[stage+1].personId;
    }else{
      item.approval.decision=command.decision;
      item.status=command.decision==='approved'?'done':'todo';
      if(command.decision==='changes_requested'){
        item.approval.stageIndex=0;
        if(item.type!=='charter')item.responsible=steps[0]?.personId;
      }
    }

    for (const target of project.items.filter(target => !target.archivedAt&&target.type === 'deliverable' && target.requiredApprovalIds?.includes(itemId))) {
      const ready = target.requiredApprovalIds.every(id => project.items.find(candidate => candidate.id === id)?.approval?.decision === 'approved')
        && project.links.filter(link => link.target === target.id && link.type === 'blocks').every(link => project.items.find(source => source.id === link.source)?.status === 'done');
      if (ready&&target.status!=='done') { target.status = 'done'; log(target, actor, 'Liefergegenstand freigegeben'); }
    }
    log(item, actor, command.decision === 'approved' ? 'Freigabe erteilt' : 'Nacharbeit angefordert');
    return;
  }
  const parent = responsibleParent(project,item);
  assert(canEdit(actor, item) || (['edit','edit_core'].includes(action) && parent?.responsible === actor), 403, 'Du kannst dieses Item ansehen. Bearbeiten können zuständige Personen und die Projektleitung.');
  if(action==='done_template_apply'){
    assert(item.type==='increment',400,'Eine Definition of Done gehört zu einem Increment.');
    const template=definitionOfDoneTemplates(data).find(entry=>entry.id===command.templateId);
    assert(template,404,'Definition of Done fehlt.');
    if(item.doneTemplate?.id===template.id&&item.doneTemplate.version===template.version)return;
    const existing=item.definitionOfDone||[];
    item.doneTemplate={id:template.id,name:template.name,version:template.version,criteria:[...template.criteria]};
    item.definitionOfDone=template.criteria.map(title=>({title,done:existing.some(point=>point.title===title&&point.done)}));
    item.doneVerified=item.definitionOfDone.every(point=>point.done);
    if(item.status==='done'&&!item.doneVerified)item.status='review';
    return;
  }
  if(action==='set_item_status'){
    assert(item.type==='work_package',400,'Diese Aktion gilt für Arbeitspakete.');
    changeItemStatus(project,item,command.status,actor);
    return;
  }
  if(action==='edit_core'){
    assert(!['charter','approval','stakeholders','budget'].includes(item.type),400,'Dieses Item verwendet eigene Projekt- oder Freigabefelder.');
    const {assignee,startsOn,dueOn,status}=command;
    editItemFields(data,project,item,{assignee,startsOn,dueOn},actor);
    if(status!==undefined){
      assert(item.type!=='sprint',409,'Nutze die Sprintaktionen in der Sprintplanung.');
      assert(item.type!=='increment'||status!=='done'||!item.doneTemplate||item.doneVerified,409,'Erfülle zuerst die Definition of Done.');
      changeItemStatus(project,item,status,actor);
    }
    log(item,actor,'Kernfeld aktualisiert');
    return;
  }
  if (action === 'edit') {
    const title = String(command.title || '').trim().slice(0, 180);
    assert(title, 400, 'Gib einen Titel ein.');
    if(command.criticalPath!==undefined){
      assert(typeof command.criticalPath==='boolean',400,'Ungültige Auswahl für den kritischen Weg.');
      item.criticalPath=projectAnchor(item)||command.criticalPath;
    }
    saveEffort(item,command);
    editItemFields(data,project,item,command,actor);
    assignCompanyTags(data,item,command.tagIds);
    if(command.reviewFields!==undefined)editReviewFields(data,project,item,command.reviewFields);
    if(item.type==='increment'&&item.doneTemplate){
      assert(item.doneTemplate.criteria.every(title=>item.definitionOfDone?.some(point=>point.title===title)),400,'Die Prüfpunkte der Vorlage müssen im Increment enthalten bleiben.');
      item.doneVerified=item.definitionOfDone.every(point=>point.done);
      assert(command.status!=='done'||item.doneVerified,409,'Für ein erledigtes Increment müssen alle Prüfpunkte der Definition of Done erfüllt sein.');
    }
    if(item.type==='sprint'&&statuses.has(command.status)&&command.status!==item.status){
      assert(!item.sprintClosure&&command.status!=='done',409,'Nutze den Sprintabschluss in der Backlog-Ansicht.');
    }
    if(item.type==='charter'&&command.status==='done')throw fail(403,'Den Projektauftrag gibt der Sponsor frei.');
    if (!['approval','charter'].includes(item.type) && statuses.has(command.status)) {
      changeItemStatus(project,item,command.status,actor);
    }
    if (item.type==='charter'&&applyCharterChanges(data,project,item,command,actor)){
      for (const other of project.items.filter(other => other !== item&&!other.sprintClosure)) {
        other.status = 'review';
        if(other.approval)restartApproval(data,other,actor,'Projektumfang geändert. Erneute Prüfung erforderlich.');
        log(other, actor, 'Nach Änderung des Projektauftrags zur Überprüfung markiert');
      }
    }
    if(command.successCriteria!==undefined)editGoalCriteria(item,command.successCriteria);
    item.title = title;
    item.description = String(command.description || '').slice(0, 10000);
    if (command.checklist !== undefined) {
      assert(Array.isArray(command.checklist) && command.checklist.length<=100 &&
        command.checklist.every(point=>typeof point?.title==='string' && point.title.trim() && point.title.length<=220 && typeof point.done==='boolean'),
      400,'Gib für jeden Checklistenpunkt einen Text ein. Ein Item kann bis zu 100 Punkte enthalten.');
      item.checklist=command.checklist.map(point=>({title:point.title.trim(),done:point.done}));
    }
    log(item, actor, 'Item aktualisiert');
    return;
  }
  if (action === 'check') {
    assert(Number.isInteger(command.index) && item.checklist?.[command.index], 404, 'Checklistenpunkt fehlt.');
    item.checklist[command.index].done = Boolean(command.done);
    return;
  }
  throw fail(400, 'Unbekannte Aktion.');
}

const maxProjectFileSize=10*1024*1024;
async function readProjectFile(req) {
  const chunks=[];
  let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    assert(size<=maxProjectFileSize,413,'Die Datei darf höchstens 10 MB groß sein.');
    chunks.push(chunk);
  }
  assert(size,400,'Wähle eine Datei mit Inhalt.');
  return Buffer.concat(chunks,size);
}
async function changeAsset(client,workspaceId,data,library,projectId,command){
  const {kind,id,action}=command;
  assert(['file','folder'].includes(kind)&&typeof id==='string'&&id,400,'Ungültiger Eintrag.');
  const tree=assetTree(data,library,projectId,kind,id);
  assert(tree,404,'Datei oder Ordner nicht gefunden.');
  const {folders,files,versions,subtree,roots,parent,title}=tree;
  const versionIds=new Set(versions.map(f=>f.id));
  const isFolder=kind==='folder';
  if(action==='delete'){
    const project=data.projects.find(p=>p.id===projectId);
    const referenced=project?.items.some(item=>[item.assetRef,item.evidenceAsset,item.approval?.assetId,
      ...(item.approval?.history||[]).map(h=>h.assetId)].some(ref=>versionIds.has(ref)))||
      project?.broadcasts?.some(post=>post.references?.some(ref=>ref.kind==='file'&&versionIds.has(ref.id)));
    assert(!referenced,409,'Eine Datei wird noch als Nachweis, in einer Freigabe oder in einem Projektbeitrag verwendet.');
    await client.query('DELETE FROM asset_versions WHERE workspace_id=$1 AND file_id=ANY($2::text[])',[workspaceId,[...roots]]);
    await client.query('DELETE FROM asset_files WHERE workspace_id=$1 AND id=ANY($2::text[])',[workspaceId,[...roots]]);
    await client.query('DELETE FROM project_file_content WHERE workspace_id=$1 AND project_id=$2 AND asset_id=ANY($3::text[])',[workspaceId,projectId,[...versionIds]]);
    if(isFolder)await client.query('DELETE FROM asset_folders WHERE workspace_id=$1 AND id=ANY($2::text[])',[workspaceId,[...subtree]]);
  }else{
    assert(action==='rename'||action==='move',400,'Unbekannte Dateiaktion.');
    const target=action==='move'?command.folder:parent;
    assert(target===null||folders.some(f=>f.id===target),404,'Zielordner nicht gefunden.');
    assert(!subtree.has(target),409,'Du kannst einen Ordner nicht in sich selbst oder einen Unterordner verschieben.');
    const name=action==='rename'&&typeof command.name==='string'?command.name.trim().normalize('NFC'):title;
    assert(action!=='rename'||typeof command.name==='string',400,'Name fehlt.');
    assert(name&&name.length<=(isFolder?120:200)&&!/[\x00-\x1f\x7f/\\]/.test(name)&&!['.','..'].includes(name),400,'Prüfe den Namen und verzichte auf Schrägstriche.');
    const sameName=value=>value?.toLocaleLowerCase('de')===name.toLocaleLowerCase('de');
    const conflict=isFolder?folders.some(f=>f.id!==id&&(f.parentId||null)===target&&sameName(f.name)):
      files.some(f=>(f.rootId||f.id)!==id&&(f.folderId||null)===target&&sameName(f.baseTitle||f.title));
    assert(!conflict,409,'Dieser Name ist im Zielordner bereits vergeben.');
    if(isFolder){
      await client.query('UPDATE asset_folders SET name=$3,parent_id=$4 WHERE workspace_id=$1 AND id=$2',[workspaceId,id,name,target]);
      return;
    }
    await client.query('UPDATE asset_files SET name=$3,folder_id=$4 WHERE workspace_id=$1 AND id=$2',[workspaceId,id,name,target]);
  }
  // Old projects can contain JSON metadata alongside newer relational versions.
  const {rows:[row]}=await client.query("SELECT data->'assets' AS assets FROM demo_workspace WHERE id=$1",[workspaceId]);
  if(!row.assets?.some(f=>versionIds.has(f.id)))return;
  const assets=row.assets.flatMap(f=>{
    if(!versionIds.has(f.id))return [f];
    if(action==='delete')return [];
    if(action==='move')return [{...f,folderId:command.folder}];
    const name=command.name.trim().normalize('NFC');
    return [{...f,baseTitle:name,title:f.version?name+' (Version '+f.version+')':name}];
  });
  await client.query("UPDATE demo_workspace SET data=jsonb_set(data,'{assets}',$2::jsonb) WHERE id=$1",[workspaceId,JSON.stringify(assets)]);
}
async function projectFileRequest(req,res,url) {
  const actor=await requestActor(req);
  assert(actor,401,'Melde dich zuerst an.');
  const workspaceId=seed.company.id, q=url.searchParams;
  const library=q.get('library')??'project', projectId=q.get('project'), folderId=q.get('folder')||null;
  assert(library==='project'?Boolean(projectId):['global','templates'].includes(library)&&projectId===null,400,'Ungültiger Dateibereich.');
  const inLibrary=entry=>(entry.library||'project')===library&&entry.projectId===projectId;
  function checkAccess(data){
    assert(data.people.some(p=>p.id===actor),403,'Kein Zugriff auf das Unternehmen.');
    if(projectId)assert(canReadProject(data,data.projects.find(p=>p.id===projectId),actor),403,'Kein Zugriff auf diese Projektdateien.');
    else if(req.method!=='GET')assert(companyCan(data,actor,'sharedAssets'),403,'Du darfst diesen Dateibereich nicht bearbeiten.');
  }
  if(req.method==='GET'){
    const {data}=await readWorkspace(pool,workspaceId);
    checkAccess(data);
    const asset=data.assets.find(entry=>inLibrary(entry)&&entry.id===q.get('id'));
    assert(asset?.provider==='upload',404,'Diese Dateiversion ist in gridPM nicht gespeichert.');
    // Preserve original upload IDs used by existing approvals and broadcasts.
    const {rows:[row]}=await pool.query(`
      SELECT v.content FROM asset_versions v JOIN asset_files f ON (f.workspace_id,f.id)=(v.workspace_id,v.file_id)
      WHERE v.workspace_id=$1 AND v.id=$2 AND f.library=$3 AND f.project_id IS NOT DISTINCT FROM $4
      UNION ALL SELECT content FROM project_file_content WHERE workspace_id=$1 AND asset_id=$2 AND project_id=$4 AND $3='project'
    `,[workspaceId,asset.id,library,projectId]);
    assert(row,404,'Dateiinhalt fehlt.');
    const filename=encodeURIComponent(asset.filename).replace(/['()*]/g,char=>'%'+char.charCodeAt(0).toString(16));
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+filename,
      'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}).end(row.content);
    return;
  }
  const editing=req.method==='PATCH';
  assert(editing||req.method==='POST',405,'Diese Methode wird nicht unterstützt.');
  const folder=q.get('kind')==='folder';
  assert(req.headers['content-type']===(editing||folder?'application/json':'application/octet-stream'),415,'Ungültiger Inhalt.');
  const command=editing?await readJson(req):null;
  const filename=(q.get('name')||'').trim().normalize('NFC');
  if(!editing)assert(filename&&filename.length<=(folder?120:200)&&!/[\x00-\x1f\x7f/\\]/.test(filename)&&!['.','..'].includes(filename),400,'Prüfe den Namen und verzichte auf Schrägstriche.');
  const content=editing||folder?null:await readProjectFile(req);
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    await client.query('SELECT id FROM demo_workspace WHERE id=$1 FOR UPDATE',[workspaceId]);
    const {data,revision}=await readWorkspace(client,workspaceId);
    checkAccess(data);
    assert(!folderId||data.assetFolders.some(f=>f.id===folderId&&inLibrary(f)),404,'Zielordner nicht gefunden.');
    const id=randomUUID();
    if(editing){
      assert(!projectId||companyCan(data,actor,'projectAssets'),403,'Du darfst keine Projektdateien ändern.');
      assert(command?.revision===revision,409,'Die Ablage wurde inzwischen geändert. Bitte prüfe die Auswahl erneut.');
      await changeAsset(client,workspaceId,data,library,projectId,command);
    }else if(folder){
      const result=await client.query(`INSERT INTO asset_folders(workspace_id,id,library,project_id,parent_id,name,created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,[workspaceId,id,library,projectId,folderId,filename,actor]);
      assert(result.rowCount,409,'Ein gleichnamiger Ordner ist hier bereits vorhanden.');
    }else{
      const rootId=q.get('root')||id;
      const versions=data.assets.filter(a=>inLibrary(a)&&a.rootId===rootId&&a.provider==='upload'&&(a.folderId||null)===folderId);
      const root=versions.find(a=>a.id===rootId);
      assert(!q.get('root')||root,404,'Datei für die neue Version fehlt in diesem Ordner.');
      const version=versions.reduce((max,a)=>Math.max(max,a.version),0)+1;
      await client.query(`INSERT INTO asset_files(workspace_id,id,library,project_id,folder_id,name)
        VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (workspace_id,id) DO NOTHING`,
        [workspaceId,rootId,library,projectId,folderId,root?.baseTitle||filename]);
      await client.query(`INSERT INTO asset_versions(workspace_id,id,file_id,version,filename,uploaded_by,content)
        VALUES ($1,$2,$3,$4,$5,$6,$7)`,[workspaceId,id,rootId,version,filename,actor,content]);
    }
    await client.query('UPDATE demo_workspace SET revision=revision+1 WHERE id=$1',[workspaceId]);
    const updated=await readWorkspace(client,workspaceId,actor);
    await client.query('COMMIT');
    json(res,editing?200:201,publicWorkspace(updated,actor));
  }catch(error){await client.query('ROLLBACK');
    if(error.code==='23505')throw fail(409,'Dieser Name ist im Zielordner bereits vergeben.');
    throw error;}
  finally{client.release();}
}
function sessionToken(req) {
  return (req.headers.cookie||'').match(/(?:^|;\s*)suprgrid_session=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
}
const lastSeen=new Map();
async function directRequest(req,res,actor,session){
  assert(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json'),400,'JSON erforderlich.');
  const workspace=seed.company.id;
  const people=session?.data.people??(await pool.query("SELECT data->'people' AS people FROM demo_workspace WHERE id=$1",[workspace])).rows[0].people;
  assert(people.some(p=>p.id===actor),401,'Bitte erneut anmelden.');
  assert(req.headers['x-demo-person']===actor,403,'Die Sitzung hat sich geändert.');
  const {peer,after='0',text,read}=await readJson(req);
  assert(!peer||(peer!==actor&&people.some(p=>p.id===peer)),400,'Ungültiger Kontakt.');
  assert(typeof after==='string'&&/^\d{1,18}$/.test(after),400,'Ungültige Nachricht.');
  if(text!==undefined)assert(peer&&typeof text==='string'&&text.trim()&&text.length<=4000,400,'Bitte gib eine Nachricht mit maximal 4000 Zeichen ein.');
  const seen=session?(session.seen??=new Map()):lastSeen;
  seen.set(actor,Date.now());
  const online=people.filter(p=>Date.now()-seen.get(p.id)<20000).map(p=>p.id);
  let messages=[], counts={};
  if(session){
    const log=session.direct??=[];
    if(text)log.push({id:String(log.length+1),sender:actor,recipient:peer,body:text.trim(),sent_at:new Date(),unread:true});
    for(const m of log){
      if(m.recipient===actor){
        if(read&&m.sender===peer&&Number(m.id)<=Number(after))m.unread=false;
        if(m.unread)counts[m.sender]=(counts[m.sender]||0)+1;
      }
      if(Number(m.id)>Number(after)&&((m.sender===actor&&m.recipient===peer)||(m.sender===peer&&m.recipient===actor)))messages.push(m);
    }
  }else{
    const pair=[workspace,actor,peer];
    if(text)await pool.query('INSERT INTO direct_messages(workspace_id,sender,recipient,body) VALUES($1,$2,$3,$4)',[...pair,text.trim()]);
    if(peer){
      if(read&&after!=='0')await pool.query('UPDATE direct_messages SET unread=false WHERE workspace_id=$1 AND recipient=$2 AND sender=$3 AND unread AND id<=$4',[...pair,after]);
      messages=(await pool.query(`SELECT id,sender,body,sent_at FROM direct_messages WHERE workspace_id=$1
        AND ((sender=$2 AND recipient=$3) OR (recipient=$2 AND sender=$3)) AND id>$4 ORDER BY id`,[...pair,after])).rows;
    }
    counts=Object.fromEntries((await pool.query('SELECT sender,count(*)::int AS n FROM direct_messages WHERE workspace_id=$1 AND recipient=$2 AND unread GROUP BY sender',[workspace,actor])).rows.map(r=>[r.sender,r.n]));
  }
  return json(res,200,{online,messages,counts,actor});
}

async function requestActor(req) {
  if(!accountsMode)return req.headers['x-demo-person']||'';
  const token=sessionToken(req);
  if(!token)return '';
  const {rows:[session]}=await pool.query(
    "SELECT person_id FROM local_access_grants WHERE workspace_id=$1 AND token_hash=$2 AND kind='session' AND expires_at>NOW()",
    [seed.company.id,hashAccess(token)]);
  return session?.person_id||'';
}
async function localAccessRequest(req,res,route) {
  assert(accountsMode&&req.method==='POST',404,'Diese Funktion ist hier nicht verfügbar.');
  assert(req.headers['content-type']?.startsWith('application/json'),415,'JSON erforderlich.');
  const {code,projectId,personId,send}=await readJson(req);
  const workspaceId=seed.company.id;
  const cookie='; Path=/; HttpOnly; SameSite=Strict';
  if(route==='/api/local-logout'){
    lastSeen.delete(await requestActor(req));
    const token=sessionToken(req);
    if(token)await pool.query("DELETE FROM local_access_grants WHERE workspace_id=$1 AND token_hash=$2 AND kind='session'",[workspaceId,hashAccess(token)]);
    res.setHeader('Set-Cookie','suprgrid_session=; Max-Age=0'+cookie);
    return json(res,200,{ok:true});
  }
  if(route==='/api/local-invite'){
    assert(await requestActor(req)==='lea',403,'Nur die Administration darf Einladungen erstellen.');
    const {data}=await readWorkspace(pool,workspaceId);
    assert(personId!=='lea'&&data.people.some(person=>person.id===personId)&&data.projects.some(project=>project.id===projectId),400,'Wähle ein Projekt und eine Projektperson.');
    const invite=newAccessToken();
    await pool.query("INSERT INTO local_access_grants VALUES ($1,$2,$3,$4,'invite',NOW()+interval '24 hours')",[workspaceId,hashAccess(invite),personId,projectId]);
    if(send===true){
      const person=data.people.find(p=>p.id===personId),project=data.projects.find(p=>p.id===projectId);
      try{
        assert(mailReady()&&project.memberIds?.includes(personId)&&/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(person.email||''),400,'Mailversand nicht verfügbar.');
        const sent=await fetch('https://api.resend.com/emails',{
          method:'POST',signal:AbortSignal.timeout(10000),
          headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},
          body:JSON.stringify({from:process.env.GRIDPM_MAIL_FROM,to:[person.email],subject:'Einladung zu gridPM',
            text:'Du wurdest ins Projekt „'+project.title+'“ eingeladen. Öffne '+process.env.GRIDPM_APP_URL+' und melde dich mit diesem einmaligen Code an. Er ist 24 Stunden gültig.\n\n'+invite})
        });
        if(!sent.ok)throw Error();
      }catch{
        await pool.query("DELETE FROM local_access_grants WHERE workspace_id=$1 AND token_hash=$2",[workspaceId,hashAccess(invite)]);
        assert(false,502,'Einladung konnte nicht verschickt werden.');
      }
      return json(res,201,{sent:true});
    }
    return json(res,201,{invite});
  }
  assert(typeof code==='string'&&code.length>=32&&code.length<=256,400,'Gib einen gültigen Einladungscode ein.');
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    await client.query('SELECT id FROM demo_workspace WHERE id=$1 FOR UPDATE',[workspaceId]);
    const {rows:[grant]}=await client.query(
      "DELETE FROM local_access_grants WHERE workspace_id=$1 AND token_hash=$2 AND kind='invite' AND expires_at>NOW() RETURNING person_id,project_id",
      [workspaceId,hashAccess(code)]);
    assert(grant,401,'Einladung ungültig oder bereits verwendet.');
    if(grant.project_id){
      const {data}=await readWorkspace(client,workspaceId);
      const project=data.projects.find(project=>project.id===grant.project_id);
      assert(project,404,'Das Projekt fehlt.');
      project.memberIds=[...new Set([...(project.memberIds||[]),grant.person_id])];
      await syncProjects(client,workspaceId,data.projects);
      await client.query('UPDATE demo_workspace SET revision=revision+1 WHERE id=$1',[workspaceId]);
    }
    const token=newAccessToken();
    await client.query("INSERT INTO local_access_grants VALUES ($1,$2,$3,NULL,'session',NOW()+interval '7 days')",[workspaceId,hashAccess(token),grant.person_id]);
    await client.query('COMMIT');
    res.setHeader('Set-Cookie','suprgrid_session='+token+'; Max-Age=604800'+cookie);
    return json(res,200,{ok:true});
  }catch(error){await client.query('ROLLBACK');throw error;}
  finally{client.release();}
}
const canvasPresence=new Map();
const cursorLifetime=3000;
function pruneCanvasPresence(now) {
  for(const [key,cursor] of canvasPresence)if(cursor.expires<=now)canvasPresence.delete(key);
}
setInterval(()=>pruneCanvasPresence(Date.now()),cursorLifetime).unref();

async function canvasPresenceRequest(req,res) {
  assert(req.method==='POST',405,'Diese Methode wird nicht unterstützt.');
  assert(req.headers['content-type']?.startsWith('application/json'),415,'JSON erforderlich.');
  const actor=await requestActor(req);
  assert(actor,401,'Melde dich zuerst an.');
  const {projectId,tabId,layer,point}=await readJson(req);
  assert(typeof projectId==='string'&&projectId.length<=100&&typeof tabId==='string'&&/^[0-9a-f]{32}$/.test(tabId)&&
    [1,2,3].includes(layer)&&(point===null||point&&[point.x,point.y].every(value=>Number.isFinite(value)&&Math.abs(value)<1e8)),
    400,'Ungültige Cursorposition.');
  const {rows:[access]}=await pool.query(`
    SELECT w.data->'people' AS people, w.data->'companySettings' AS "companySettings",
      p.details->'memberIds' AS "memberIds", COALESCE((
        SELECT jsonb_agg(details || jsonb_build_object('type','charter'))
        FROM project_items WHERE workspace_id=w.id AND project_id=p.id AND item_type='charter'
      ),'[]'::jsonb) AS items
    FROM projects p JOIN demo_workspace w ON w.id=p.workspace_id
    WHERE w.id=$1 AND p.id=$2
  `,[seed.company.id,projectId]);
  let allowed=access&&canReadProject(access,access,actor);
  if(access&&!access.memberIds&&!allowed){
    const {data}=await readWorkspace(pool,seed.company.id);
    allowed=canReadProject(data,data.projects.find(project=>project.id===projectId),actor);
  }
  assert(allowed,403,'Du hast keinen Zugriff auf diese Canvas.');
  const now=Date.now();
  pruneCanvasPresence(now);
  const key=JSON.stringify([projectId,actor,tabId]);
  if(point)canvasPresence.set(key,{projectId,actor,layer,x:point.x,y:point.y,expires:now+cursorLifetime});
  else canvasPresence.delete(key);
  const participants=new Map();
  for(const cursor of canvasPresence.values()){
    if(cursor.projectId!==projectId||cursor.actor===actor||cursor.layer!==layer)continue;
    if(cursor.expires>(participants.get(cursor.actor)?.expires||0))participants.set(cursor.actor,cursor);
  }
  return json(res,200,{cursors:[...participants.values()].map(({actor,x,y})=>({actor,x,y}))});
}
function mailReady(){
  return Boolean(accountsMode&&process.env.RESEND_API_KEY&&process.env.GRIDPM_MAIL_FROM&&/^https:\/\//.test(process.env.GRIDPM_APP_URL||''));
}
function publicWorkspace(workspace,actor) {
  workspace.mailReady=actor==='lea'&&mailReady();
  const data=workspace.data;
  data.calendar=resolveCalendar(data);
  data.projects=data.projects.filter(project=>canReadProject(data,project,actor));
  projectCalculations(data,actor);
  projectBookings(data,actor);
  const allowed=new Set(data.projects.map(project=>project.id));
  data.reportJobs=(data.reportJobs||[]).filter(j=>j.owner===actor&&allowed.has(j.projectId)&&companyCan(data,actor,'gridbot'));
  if(!companyCan(data,actor,'gridbot'))delete data.reportProfiles;
  data.workTimers=(data.workTimers||[]).filter(t=>t.personId===actor&&(t.projectId===null||allowed.has(t.projectId)));
  data.pendingTimes=(data.pendingTimes||[]).filter(t=>t.personId===actor);
  data.channels=data.channels.filter(channel=>allowed.has(channel.projectId));
  const channels=new Set(data.channels.map(channel=>channel.id));
  data.messages=data.messages.filter(message=>channels.has(message.channelId));
  workspace.notifications=workspace.notifications.filter(notice=>channels.has(notice.channelId));
  for(const key of ['assets','assetFolders']){
    data[key]=(data[key]||[]).filter(entry=>entry.projectId?allowed.has(entry.projectId):['global','templates'].includes(entry.library));
  }
  for(const key of ['calendar','costEntries','walkthroughs']){
    data[key]=(data[key]||[]).filter(entry=>entry.projectId?allowed.has(entry.projectId):key==='calendar');
  }
  // Only expose explicitly connected, scoped public descriptors.
  data.assetSources=(data.assetSources||[]).filter(s=>s.connected===true&&(!s.projectId||allowed.has(s.projectId)))
    .map(({id,provider,projectId,connected})=>({id,provider,projectId,connected}));
  data.workflows=data.workflows.filter(workflow=>!workflow.sourceProjectId||allowed.has(workflow.sourceProjectId));
  if(accountsMode)workspace.identity=actor;

  for(const project of workspace.data.projects){
    project.canUndoCanvas=Boolean(project.canvasUndo?.[actor]?.length);
    delete project.canvasUndo;
    if(!canReadProjectBroadcast(workspace.data,project,actor))delete project.broadcasts;
  }
  return workspace;
}
function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(data)); }
const demoSessions = new Map();
const demoTTL = 30 * 60 * 1000;
const demoActions = new Set(`studio create_project create_item edit edit_core move_item canvas_undo check archive_item restore_item
  set_item_status assign_task_package kanban_status kanban_reorder gantt_schedule gantt_reorder
  dependency_add dependency_edit dependency_remove frame_create frame_rename frame_resize frame_move frame_remove
  note_create note_move note_edit note_delete workflow workflow_edit workflow_builder_save workflow_insert
  org_chart org_team org_move org_layout org_frame org_resource_arrange org_resource_remove company_resource company_resource_create
  scrum_plan scrum_rank scrum_start scrum_close scrum_reopen scrum_gantt scrum_frame_move scrum_frame_resize scrum_frame_rename
  message competency_rate budget_policy calc_save calc_submit calc_decide calendar_save timer_start timer_pause timer_resume timer_stop timer_book timer_cancel time_save time_assign time_discard rate_save cost_type booking_add booking_void booking_price costs budget_plan stakeholder_save charter_submit approval approval_config approval_resubmit approval_template
  work_package_approval_add done_template_save done_template_apply save_schedule_baseline project_broadcast
  project_broadcast_like project_broadcast_comment project_close project_reopen walk_start walk_navigate`.split(/\s+/));

import {demoPlans} from './public/project-data.js';
function demoData(preview=false) {
  const data = structuredClone(seed);
  if(!preview)demoPlans(data);
  numberProjects(data.projects);
  data.platformTitle = 'gridPM';
  for (const person of data.people) person.weeklyHours ??= 40;
  return data;
}
function expireDemoSessions() {
  for (const [token, session] of demoSessions) {
    if (session.expires <= Date.now()) demoSessions.delete(token);
  }
}
function sendHtml(res, body, preview = false) {
  const ancestors = preview ? "'self'" : "'none'";
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; frame-src 'self' blob:; object-src 'none'; frame-ancestors "+ancestors
  }).end(body);
}
function applyWorkspaceAction(data,command,actor){
  const scheduledProject=data.projects.find(project=>project.id===command.projectId);
  const previouslyDone=new Set(scheduledProject?.items.filter(item=>item.status==='done').map(item=>item.id));
  const message=mutate(data, command, actor);
  for(const item of scheduledProject?.items||[]){
    if(item.status==='done'&&!previouslyDone.has(item.id)){
      item.completedOn=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
    }else if(item.status!=='done'&&previouslyDone.has(item.id)){
      delete item.completedOn;
    }
  }
  return message;
}
async function persistWorkspace(client,data,command){
  // Folders and uploads are projected by readWorkspace. Keep legacy metadata intact.
  const { projects, assets, assetFolders, bookings, ...metadata } = data;
  await syncProjects(client, seed.company.id, projects);
  if(['timer_book','time_assign','booking_add'].includes(command?.action))await syncBookings(client,seed.company.id,bookings.slice(-1));
  if(['booking_void','booking_price'].includes(command?.action))
    await syncBookings(client,seed.company.id,bookings.filter(row=>row.id===command.entryId));
  await client.query("UPDATE demo_workspace SET revision=revision+1, data=$1::jsonb || jsonb_build_object('assets',coalesce(data->'assets','[]'::jsonb)) WHERE id=$2", [metadata, seed.company.id]);
}
async function botRequest(req,res,actor,session){
  assert(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json'),400,'JSON erforderlich.');
  assert(actor&&actor===req.headers['x-demo-person'],401,'Bitte erneut anmelden.');
  const command=await readJson(req);
  if(session)assert(demoSessions.get(req.headers['x-gridpm-demo'])===session,410,'Die Demo ist abgelaufen.');
  const client=!session&&command.op==='confirm'?await pool.connect():null;
  try{
    if(client){
      await client.query('BEGIN');
      await client.query('SELECT id FROM demo_workspace WHERE id=$1 FOR UPDATE',[seed.company.id]);
    }
    const workspace=session?{data:structuredClone(session.data),revision:session.revision,notifications:[]}:
      // Confirmation persists the complete workspace. Never write the recipient-filtered projection.
      await readWorkspace(client||pool,seed.company.id,client?null:actor);
    assert(workspace.data.people.some(p=>p.id===actor),403,'Kein Zugriff.');
    const {data}=publicWorkspace(structuredClone(workspace),actor);
    const validate=cmd=>mutate(structuredClone(data),cmd,actor);
    const execute=async cmd=>{
      assert(command.op==='confirm',403,'Bitte bestätige zuerst die Vorschau.');
      const raw=workspace.data;
      applyWorkspaceAction(raw,cmd,actor);
      syncBudgetWarnings(raw);runBudgetControls(raw);
      const p=cmd.action==='create_project'?raw.projects.at(-1):raw.projects.find(entry=>entry.id===cmd.projectId);
      const item=cmd.action==='create_item'?p.items.at(-1):p.items.find(i=>i.id===cmd.itemId);
      if(client)await persistWorkspace(client,raw);
      return {projectId:p.id,itemId:item?.id};
    };
    const result=await gridbot({pool:client||pool,data,actor,session,command,assert,validate,execute,revision:workspace.revision});
    if(session&&command.op==='confirm'){
      session.data=workspace.data;
      session.revision++;
    }
    if(client)await client.query('COMMIT');
    return json(res,200,result);
  }catch(error){
    if(client)await client.query('ROLLBACK');
    throw error;
  }finally{client?.release();}
}
async function demoRequest(req, res, route) {
  expireDemoSessions();
  const token = req.headers['x-gridpm-demo'];
  const preview = token === 'preview';
  const session = preview ? { data: demoData(true), revision: 0 } : demoSessions.get(token);
  if (route === '/api/demo/end' && req.method === 'POST') {
    demoSessions.delete(token);
    return json(res, 200, {});
  }
  assert(session, 410, 'Die Demo-Sitzung ist abgelaufen. Starte die Demo erneut.');
  if (!preview) session.expires = Date.now() + demoTTL;
  const actor = req.headers['x-demo-person'] || 'lea';
  assert(session.data.people.some(person => person.id === actor), 403, 'Diese Demo-Rolle ist nicht verfügbar.');
  if(route==='/api/demo/gridbot'){
    assert(!preview,403,'Vorschau ist schreibgeschützt.');
    return await botRequest(req,res,actor,session);
  }
  if(route==='/api/demo/direct'){
    assert(!preview,403,'Die Vorschau ist schreibgeschützt.');
    return await directRequest(req,res,actor,session);
  }
  if (route === '/api/demo/action' && req.method === 'POST') {
    assert(!preview, 403, 'Die Produktvorschau ist schreibgeschützt.');
    assert(req.headers['content-type']?.startsWith('application/json'), 415, 'JSON erforderlich.');
    const command = await readJson(req);
    assert(demoSessions.get(token) === session, 410, 'Die Demo-Sitzung ist abgelaufen.');
    if(command.action==='inbox'){
      session.inboxes??=new Map();
      const change=changeInbox({data:session.data,inbox:session.inboxes.get(actor)},actor,command);
      assert(change,400,'Ungültige Auswahl.');
      session.inboxes.set(actor,change.state);
      session.revision++;
    }else{
      assert(demoActions.has(command.action), 403, 'Diese Funktion ist in der Demo deaktiviert.');
      assert(command.revision === session.revision, 409, 'Lade den aktuellen Stand der Demo.');
      const data = structuredClone(session.data);
      const workflow = data.workflows.find(entry => entry.id === command.workflowId);
      for (const id of [command.projectId, command.sourceProjectId, workflow?.sourceProjectId].filter(Boolean)) {
        assert(canReadProject(data, data.projects.find(project => project.id === id), actor), 403, 'Du hast keinen Zugriff auf dieses Projekt.');
      }
      const tracked = undoActions.has(command.action) && data.projects.find(project => project.id === command.projectId);
      const before = tracked && canvasSnapshot(tracked);
      if(command.action==='studio'&&command.op==='report')assert(command.period==='manual',400,'Zeitpläne sind im regulären Arbeitsbereich verfügbar.');
      mutate(data, command, actor);
      if(command.action==='studio'&&['report','reportAction'].includes(command.op)){
        const job=data.reportJobs.find(j=>j.owner===actor&&j.pending);
        if(job){
          const entry={id:randomUUID(),title:job.title,at:new Date().toISOString()};
          try{entry.body=await makeReport(data,data.projects.find(p=>p.id===job.projectId),job,session.bots?.get(actor)?.model||'qwen3:8b')}
          catch{entry.body='Lokales Modell nicht erreichbar.';entry.error=true}
          assert(session.revision===command.revision,409,'Die Demo wurde zwischenzeitlich geändert.');
          job.history=[entry,...job.history].slice(0,5);delete job.pending;
        }
      }
      if (tracked) recordCanvasUndo(tracked, before, actor);
      syncBudgetWarnings(data);runBudgetControls(data);
      session.data = data;
      session.revision++;
    }
  } else {
    assert(route === '/api/demo/workspace' && req.method === 'GET', 404, 'Seite nicht gefunden.');
  }
  const workspace = publicWorkspace({ data: structuredClone(session.data), revision: session.revision, notifications: [] }, actor);
  workspace.inbox=session.inboxes?.get(actor)||{};
  delete workspace.identity;
  return json(res, 200, workspace);
}
async function scheduledControls(){
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    await client.query('SELECT id FROM demo_workspace WHERE id=$1 FOR UPDATE',[seed.company.id]);
    const {rowCount}=await client.query("SELECT 1 FROM projects WHERE workspace_id=$1 AND details ? 'controlJobs' LIMIT 1",[seed.company.id]);
    if(rowCount){
      const {data}=await readWorkspace(client,seed.company.id);
      const changed=runBudgetControls(data,new Date(),true);
      for(const p of changed)await client.query("UPDATE projects SET details=jsonb_set(details,'{controlJobs}',$3::jsonb) WHERE workspace_id=$1 AND id=$2",[seed.company.id,p.id,JSON.stringify(p.controlJobs)]);
      if(changed.length)await client.query('UPDATE demo_workspace SET revision=revision+1 WHERE id=$1',[seed.company.id]);
    }
    await client.query('COMMIT');
  }catch(error){await client.query('ROLLBACK');throw error}
  finally{client.release()}
}
const tickReports=reportRunner(pool,seed.company.id,readWorkspace);
setInterval(tickReports,15000).unref();
setInterval(()=>scheduledControls().catch(err=>console.error('Budgetprüfung',err.message)),60000).unref();

http.createServer(async (req, res) => {
  try {
    const url=new URL(req.url,'http://localhost');
    const route=url.pathname;
    if (route.startsWith('/api/demo/')) return await demoRequest(req, res, route);
    if (req.method === 'GET' && (route === '/demo/spielen' || route === '/demo/vorschau')) {
      const preview = route === '/demo/vorschau';
      expireDemoSessions();
      assert(preview || demoSessions.size < 96, 503, 'Die Demo ist gerade ausgelastet. Versuch es in ein paar Minuten erneut.');
      const token = preview ? 'preview' : newAccessToken();
      const html = await readFile(new URL('./public/index.html', import.meta.url), 'utf8');
      if (!preview) demoSessions.set(token, { data: demoData(), revision: 0, expires: Date.now() + demoTTL });
      return sendHtml(res, html.replace('</head>', '<meta name="gridpm-demo" content="'+token+'"></head>'), preview);
    }
    if(['/api/local-login','/api/local-logout','/api/local-invite'].includes(route))return await localAccessRequest(req,res,route);
    if(route==='/api/canvas-presence')return await canvasPresenceRequest(req,res);
    if(route==='/api/project-file')return await projectFileRequest(req,res,url);
    if (req.method === 'GET' && route === '/health') {
      await pool.query('SELECT 1');
      return json(res, 200, { ok: true });
    }
    if(route==='/api/gridbot')return await botRequest(req,res,await requestActor(req));
    if(route==='/api/direct')return await directRequest(req,res,await requestActor(req));
    if (req.method === 'GET' && route === '/api/workspace') {
      const actor=await requestActor(req);
      const workspace=await readWorkspace(pool,seed.company.id,actor);
      if(!workspace.data.people.some(person=>person.id===actor))return json(res,401,{loginRequired:accountsMode});
      lastSeen.set(actor,Date.now());
      const visible=publicWorkspace(workspace,actor);
      const projectId=url.searchParams.get('project');
      if(projectId!==null)assert(visible.data.projects.some(project=>project.id===projectId),403,'Du hast keinen Zugriff auf dieses Projekt.');
      return json(res,200,visible);
    }
    if (req.method === 'POST' && route === '/api/action') {
      const actor=await requestActor(req);
      assert(actor,401,'Melde dich zuerst an.');
      assert(req.headers['content-type']?.startsWith('application/json'), 415, 'JSON erforderlich.');
      const command = await readJson(req);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT id FROM demo_workspace WHERE id=$1 FOR UPDATE', [seed.company.id]);
        if(command.action==='inbox'){
          const row=await readWorkspace(client,seed.company.id,actor);
          assert(row.data.people.some(person=>person.id===actor),403,'Kein Zugriff.');
          const patch=changeInbox(publicWorkspace(row,actor),actor,command);
          assert(patch,409,'Die Auswahl ist nicht mehr verfügbar. Aktualisiere die Benachrichtigungen.');
          await client.query(`INSERT INTO recipient_inbox(workspace_id,recipient_id,state) VALUES($1,$2,$3)
            ON CONFLICT (workspace_id,recipient_id) DO UPDATE SET state=excluded.state,revision=recipient_inbox.revision+1`,
            [seed.company.id,actor,patch.state]);
          if(patch.mentions.length)await client.query(`UPDATE chat_notifications SET read_at=CASE WHEN $4 THEN NULL ELSE coalesce(read_at,now()) END
            WHERE workspace_id=$1 AND recipient_id=$2 AND id=ANY($3::text[])`,[seed.company.id,actor,patch.mentions,command.operation==='unread']);
        }else if (command.action==='notification_read') {
          const found=await markChatNotificationRead(client,seed.company.id,command.notificationId,actor);
          assert(found,404,'Benachrichtigung wurde nicht gefunden.');
          await client.query('UPDATE demo_workspace SET revision=revision+1 WHERE id=$1',[seed.company.id]);
        } else {
          const row = await readWorkspace(client, seed.company.id);
          assert(row.data.people.some(person=>person.id===actor),401,'Diese Person wurde nicht gefunden.');
          const workflow=row.data.workflows.find(entry=>entry.id===command.workflowId);
          const projectIds=[command.projectId,command.sourceProjectId];
          if(['workflow_edit','workflow_builder_save','workflow_insert'].includes(command.action))projectIds.push(workflow?.sourceProjectId);
          for(const id of projectIds.filter(Boolean)){
            assert(canReadProject(row.data,row.data.projects.find(project=>project.id===id),actor),403,'Du hast keinen Zugriff auf dieses Projekt.');
          }
          assert(command.revision === row.revision, 409, 'Das Projekt wurde inzwischen aktualisiert. Prüfe den aktuellen Stand.');
          const tracked=undoActions.has(command.action)&&row.data.projects.find(project=>project.id===command.projectId);
          const before=tracked&&canvasSnapshot(tracked);
          const message=applyWorkspaceAction(row.data,command,actor);
          if(tracked)recordCanvasUndo(tracked,before,actor);
          syncBudgetWarnings(row.data);runBudgetControls(row.data);
          await persistWorkspace(client,row.data,command);
          if (message) await createChatNotifications(client,seed.company.id,command.projectId,message);
        }
        const updated=await readWorkspace(client,seed.company.id,actor);
        await client.query('COMMIT');
        if(command.action==='studio'&&['report','reportAction'].includes(command.op))setImmediate(tickReports);
        return json(res,200,publicWorkspace(updated,actor));
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally { client.release(); }
    }
    const asset = files.get(route);
    if (req.method === 'GET' && asset) {
      const [path, type] = asset;
      const body = await readFile(new URL('./public/' + path, import.meta.url));
      res.writeHead(200, { 'Content-Type': type, ...(['/','/app.js','/bot-references.js','/capacity.js','/inbox.js','/inbox-view.js','/asset-browser.js','/workflow-builder.js','/connectors.js','/planning.js','/style.css','/type-tokens.css','/theme.js','/productivity.js','/project-data.js','/bootstrap-icons.js','/tutorial.js'].includes(route)?{'Cache-Control':'no-cache'}:{}), 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; frame-src blob:; object-src 'none'; frame-ancestors 'none'" });
      return res.end(body);
    }
    json(res, 404, { error: 'Seite nicht gefunden.' });
  } catch (error) {
    if (!error.status) console.error(error);
    json(res, error.status || 500, { error: error.status ? error.message : 'Speichern derzeit nicht möglich.' });
  }
}).listen(Number(process.env.PORT || 8080), '0.0.0.0');
