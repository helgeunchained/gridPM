import {matchEntries,suggestion,healthChecks} from './productivity.js';
import {focusMs,focusTimer,timerElapsed,timerChoices,classicEntries,paperOrder,paperRuns,paperBody,agentJobIntent,budgetSnapshot,moveMenuEntry,instantiateMenu,budgetBase,budgetLead,estimateTotals,competencyRate} from './project-data.js';
import {references,splitReferences} from './bot-references.js';
import {weekOf,capacity,hours,effortParts,skillForecast,estimatedSkills} from './capacity.js';
import {projectEvents,unreadCount,changeInbox} from './inbox.js';
import {deliveryAlerts,deliveryImpact,deliveryRole,deliveryRevision,openPlan,reviewState as pendingReview,recentWork,myFocus} from './project-data.js';
import {createInbox} from './inbox-view.js';
import { assetBrowser,assetLibraries,libraryQuery,localLibrary,assetTree } from './asset-browser.js';
import { mountWorkflowBuilder } from './workflow-builder.js';
import { tutorialItems, tutorialRequirements } from './tutorial.js';
import { ganttItemOrder, projectSchedule, scheduleDate, scheduleDay } from './schedule.js';
import { connectorRoute, connectorAnchors, connectorPreview } from './connectors.js';
import { bootstrapIcon } from './bootstrap-icons.js';
import { draftPosition, workItemTypes, availableStructureSprints, scrumStructure, activeApprovalStep, approvalSteps, approvalWorkflow, canAccessChannel, canReadProject, canReadProjectBroadcast, canCreateProjectItem, canMoveKanbanItem, kanbanItems, canvasCardWidth, charterListFields, charterNeedsReview, charterTextFields, companyCan, companyTags, entityTagIds, missingCompetencyTags, tagColors, companyRoleId, companyRoleRights, companyRoles, companyRights, companyViewRights, itemBudget, itemFlagOptions, itemReviewFields, definitionOfDoneTemplates, goalUnits, releaseStatusOptions, projectAnchor, projectCloseBlockers, projectViews, scrumBacklog, scrumParentStory, scrumSprintId, projectBudget, projectTemplates, projectPeople, workflowTemplate, workflowsFor } from './project-data.js';
import { calendarProposals, calendarTitleBody, needsTimeCheck, approvalLibraryMarkup, berlinDateTime, calendarMarkup, localToIso, moveMonth, organizationMarkup, orgMembers, orgParent, orgRoute, orgTypes, orgNodeSize, orgFrameStyle, resourceLoadMarkup, stakeholderMarkup, occurs } from './planning.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
const statusNames = {todo:'Offen',in_progress:'In Arbeit',blocked:'Blockiert',done:'Erledigt',review:'Überprüfung'};
const typeNames = {charter:'Projektauftrag',project_goal:'Projektziel',stakeholders:'Stakeholder',budget:'Budget',work_package:'Arbeitspaket',task:'Aufgabe',approval:'Freigabe',deliverable:'Liefergegenstand',milestone:'Meilenstein',product_goal:'Produktziel',product_backlog:'Product Backlog',sprint:'Sprint',sprint_goal:'Sprint-Ziel',sprint_backlog:'Sprint Backlog',epic:'Epic',user_story:'User Story',spike:'Spike',increment:'Increment'};
const iconNames = {
  "spark": "stars",
  "bot": "robot",
  "botSend": "arrow-up",
  "mail": "envelope",
  "mailOpen": "envelope-open",
  "mute": "bell-slash",
  "closeX": "x-lg",
  "more": "three-dots",
  "moveFolder": "folder-symlink",
  "newVersion": "file-earmark-plus",
  "newFolder": "folder-plus",
  "directory": "folder",
  "file": "file-earmark",
  "right": "chevron-right",
  "drive": "hdd",
  "bars": "bar-chart-steps",
  "assets": "images",
  "project": "briefcase",
  "canvas": "grid-3x3-gap",
  "dashboard": "columns-gap",
  "items": "ui-checks",
  "artifacts": "archive",
  "work": "wrench",
  "templates": "files",
  "repository": "git",
  "plan": "table",
  "actual": "receipt",
  "stakeholders": "person-lines-fill",
  "budget": "cash",
  "task": "check2-square",
  "epic": "lightning",
  "story": "book",
  "increment": "bar-chart-steps",
  "productGoal": "bullseye",
  "sprintGoal": "flag",
  "sprint": "arrow-repeat",
  "productBacklog": "list-ul",
  "sprintBacklog": "list-check",
  "lead": "person-badge",
  "staff": "person",
  "dependencies": "diagram-3",
  "agile": "arrow-repeat",
  "classic": "diagram-2",
  "undo": "arrow-counterclockwise",
  "connect": "bezier2",
  "down": "chevron-down",
  "up": "chevron-up",
  "hand": "hand-index",
  "pin": "pin-angle-fill",
  "sidebarCollapse": "layout-sidebar-inset",
  "sidebarExpand": "layout-sidebar",
  "folder": "folder2",
  "list": "check2-all",
  "org": "diagram-3",
  "workflow": "share",
  "document": "file-earmark-text",
  "target": "bullseye",
  "check": "check-lg",
  "box": "box-seam",
  "wallet": "wallet2",
  "chat": "chat-left",
  "calendar": "calendar3",
  "calendarDay": "calendar-day",
  "chart": "bar-chart",
  "alert": "exclamation-triangle",
  "broadcast": "megaphone",
  "arrow": "arrow-up-right",
  "frame": "bounding-box"
};
const typeIcons = {
  charter:'document',project_goal:'target',stakeholders:'stakeholders',budget:'budget',
  work_package:'folder',task:'task',approval:'shield-check',deliverable:'box',milestone:'flag',
  product_goal:'productGoal',product_backlog:'productBacklog',sprint:'sprint',sprint_goal:'sprintGoal',
  sprint_backlog:'sprintBacklog',epic:'epic',user_story:'story',spike:'search',increment:'increment'
};
const companyNav = [['overview','grid','Übersicht'],['projects','project','Projekte'],['organizations','org','Organisationen'],['resources','people','Ressourcen'],['files','assets','Dateien'],['timebook','clock','Zeiterfassung'],['finance','wallet','Finanzen'],['catalog','canvas','Modulbibliothek'],['manageAgents','spark','Agentenverwaltung'],['templates','templates','Template-Bibliothek'],['workflows','workflow','Workflows'],['chat','chat','Chat'],['bot','bot','Agenten'],['settings','gear','Einstellungen']];
let section='project', subTab='', selectedFlow=null;
const projectNav = [['project','project','Projekt'],['artifacts','items','Items'],['resources','people','Ressourcen'],['time','clock','Zeiterfassung'],['org-builder','org','Organigramme'],['finances','wallet','Finanzen'],['files','assets','Assets'],['calendar','calendar','Kalender'],['workflows','workflow','Workflows'],['chat','chat','Chat'],['bot','bot','Agenten'],['settings','gear','Einstellungen']];
const demoSession = document.querySelector('meta[name="gridpm-demo"]')?.content;
const demoPreview = demoSession === 'preview';
function workspaceFetch(path, options = {}) {
  if (!demoSession) return fetch(path, options);
  if (path === '/api/canvas-presence') return Promise.resolve(Response.json({ cursors: [] }));
  const routes = { '/api/gridbot':'/api/demo/gridbot', '/api/direct':'/api/demo/direct', '/api/workspace': '/api/demo/workspace', '/api/action': '/api/demo/action' };
  if (!Object.hasOwn(routes, path)) {
    return Promise.resolve(Response.json({ error: 'Diese Funktion ist in der Demo deaktiviert.' }, { status: 403 }));
  }
  return fetch(routes[path], { ...options, headers: { ...options.headers, 'x-gridpm-demo': demoSession } });
}
if (demoSession && !demoPreview) {
  function endDemo() {
    fetch('/api/demo/end', { method: 'POST', headers: { 'x-gridpm-demo': demoSession }, keepalive: true }).catch(() => {});
  }
  addEventListener('pagehide', endDemo);
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  document.addEventListener('click', event => { if (event.target.closest('.exit-demo')) endDemo(); });
}
const demoPreferences = new Map();
const preferences = demoSession ? {
  getItem: key => demoPreferences.get(key) ?? null,
  setItem: (key, value) => demoPreferences.set(key, value),
  removeItem: key => demoPreferences.delete(key)
} : localStorage;
let current, actor = (demoSession ? null : preferences.getItem('offspan-person')) || 'lea', projectId = null, page = 'overview';
let layer = 2, view = 'Canvas', sideCollapsed = false;
let companyWorkflowId=null, companyChatChannel=null;
let orgCompany='',activeOrgChart=null, orgPlacement=null, orgDrag=null, orgFrameSaving=false, orgSkipClick=false, orgHand=false;
const orgCameras=new Map();
let modal = null, session = null, channel = null, bandDate, chatFocus = null;
let positions = new Map(), drag = null, mode = 'select', skipClick = false, savingPosition = false, insertion = null;
const canvasGridStep=18;
let snapToOrgGrid=preferences.getItem('suprgrid-org-snap')!=='off';
const orgGridStep=18;
const orgGridCoordinate=value=>snapToOrgGrid?Math.round(value/orgGridStep)*orgGridStep:Math.round(value);
let snapToCanvasGrid=preferences.getItem('suprgrid-canvas-snap')==='on';
function canvasCoordinate(value) {
  const offset=canvasGridStep/2;
  return snapToCanvasGrid?Math.round((value-offset)/canvasGridStep)*canvasGridStep+offset:value;
}
const cameras = new Map();
const cardBounds = new Map();
const noteWidth=192, noteHeight=112;
let noteDraft=null, calendarMonth=null, calendarDay=null, chosenStakeholder=null;
const financeAllowed=()=>actor==='lea'||workflowsFor(current.data).find(flow=>flow.id==='finance-review')?.steps.some(step=>step.personId===actor);
// Cards with independent links must not nest interactive elements in a button.
function actionCard(content,action,attrs,cls){
  if(!content.includes('entity-link')&&!content.includes('grid-core'))return b(content,action,attrs,cls);
  return '<div tabindex="0" role="group" class="action-card '+cls+'" data-action="'+action+'" '+attrs+'>'+content+'</div>';
}
document.addEventListener('keydown',event=>{
  if(event.target.matches('.action-card')&&['Enter',' '].includes(event.key)){
    event.preventDefault();
    event.target.click();
  }
});
const planningContext=()=>({avatar,actionCard,data:current.data,project:project(),e,b,name,personLink,itemLink,linkedText,time,formatDate,editable:actor==='lea'});
const notesHidden=()=>preferences.getItem('offspan-notes:'+projectId)==='hidden';
function camera() {
  const key = projectId + ':' + (studioId||'Canvas') + ':' + layer;
  if (!cameras.has(key)) {
    const example=demoSession&&projectId==='launch'&&layer===2;
    cameras.set(key,example?{x:-45,y:-220,zoom:innerWidth<950 ? 0.72 : 1/1.2}:{x:150,y:0,zoom:1});
  }
  return cameras.get(key);
}

const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icon = name => bootstrapIcon(iconNames[name]||name);
const name = id => current.data.people.find(person => person.id === id)?.name || '—';
const initials = id => name(id).split(' ').map(part => part[0]).join('').slice(0,2);
const project = () => current.data.projects.find(project => project.id === projectId);
const items = () => project()?.items.filter(item=>!item.archivedAt) || [];
const archivedItems=()=>project()?.items.filter(item=>item.archivedAt)||[];
let trashFlash=null, trashTimer=null;
const formatDate = date => date ? new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'short',timeZone:'Europe/Berlin'}).format(new Date(date.length === 10 ? date + 'T12:00:00Z' : date)) : '—';
const time = date => new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}).format(new Date(date));
const money = value => new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(value ?? 0);
const field = (label,value,appearance='') => '<span class="field'+(appearance?' '+appearance:'')+'"><small>' + label + '</small><strong>' + e(value) + '</strong></span>';
const b = (label, action, attrs = '', cls = '') => '<button type="button" class="' + cls + '" data-action="' + action + '" ' + attrs + '>' + label + '</button>';
const openProject = p => 'data-id="' + e(p.id) + '"';
function avatar(id, online = false) { return '<span class="avatar' + (online?' online':'') + '" title="' + e(name(id)) + '">' + e(initials(id)) + '</span>'; }
function health(p) { if(p.closedAt)return '<span class="health positive">Abgeschlossen</span>'; return '<span class="health '+ (p.health === 'on_track' ? 'positive':'negative') +'">' + (p.health === 'on_track' ? 'On Track':'Off Track') + '</span>'; }
function status(item, label=statusNames[item.status]||item.status) {
  return '<span class="status item-status-tag '+e(item.status||'todo')+'">'+e(label||'Offen')+'</span>';
}
function itemDueDate(item) {
  return item.dueOn||item.endsOn;
}
function hasOpenDeadline(item){
  return item.status!=='done'&&item.approval?.decision!=='approved';
}
function itemOverdue(item) {
  const due=scheduleDay(itemDueDate(item));
  return hasOpenDeadline(item)&&Number.isFinite(due)&&due<scheduleDay(scheduleToday());
}
function riskIndicator(item){
  const open=item.risks?.filter(r=>!r.resolved);
  if(!open?.length)return '';
  const label=e(open.map(r=>r.text+(r.delay?' / '+r.delay+' Tage Verzug':'')+(r.date?' / Frühestens '+formatDate(r.date):'')).join(' / '));
  return '<span class="nb-risk-mark" title="'+label+'" aria-label="'+label+'">'+icon('alert')+'</span>';
}
function overdueTag(item) {
  return itemOverdue(item)?'<span class="item-overdue-tag">Überfällig</span>':'';
}
function itemDateMarkup(item) {
  return e(formatDate(itemDueDate(item)))+overdueTag(item);
}
function itemStatusField(item,label) {
  return '<span class="field"><small>Status</small>'+status(item,label)+'</span>';
}
function notify(message, tone='error') {
  const target = dialog.open ? dialog.querySelector('.dialog-toast') : toast;
  target.textContent = message;
  target.dataset.tone=tone;
  target.hidden = false;
  clearTimeout(notify.timeout);
  notify.timeout = setTimeout(() => { target.hidden = true; }, 4800);
}
let tutorialMode=false;
function tutorialButton(item,inline=false){
  if(!tutorialMode||view!=='Canvas'||!tutorialItems[item.type])return '';
  const label='Hilfe zu '+typeNames[item.type];
  return b('?','tutorial-item','data-id="'+e(item.id)+'" aria-label="'+e(label)+'" title="'+e(label)+'" aria-haspopup="dialog"',
    'tutorial-card-help'+(inline?' tutorial-card-help-inline':''));
}
function showTutorialItem(id){
  const item=items().find(entry=>entry.id===id);
  const info=item&&tutorialItems[item.type];
  if(!info)return;
  const [description,relations,attributes,sketch]=info;
  const label=typeNames[item.type];
  modal={kind:'tutorial-item',id};
  showModal('Tutorialmodus: '+label,'<div class="tutorial-layout"><section class="tutorial-visual" aria-label="Visualisierung">'+
    '<div class="tutorial-illustration">'+icon(typeIcons[item.type])+'<strong>'+e(label)+'</strong><span>Visualisierung folgt</span></div>'+
    '<p><strong>Skizzenidee</strong><br>'+e(sketch)+'</p></section>'+
    '<section class="tutorial-copy" tabindex="0" aria-label="Erklärung"><h3>Was ist das?</h3><p>'+e(description)+'</p>'+
    '<h3>Beziehungen zu anderen Items</h3><ul>'+relations.map(([ratio,text])=>
      '<li><span class="tutorial-ratio">'+e(ratio)+'</span><span>'+e(text)+'</span></li>').join('')+'</ul>'+
    '<h3>Attribute</h3><p>'+e(attributes)+'.</p><h3>Pflichtfelder</h3><p>'+e(tutorialRequirements(item.type))+'</p></section></div>',true);
}
function canSeeProject(entry){
  return canReadProject(current.data,entry,actor);
}
function visibleProjects(){
  return current.data.projects.filter(canSeeProject);
}
function projectSwitcher(activeProject){
  const title='<span class="company-switch-title">'+e(activeProject?.title||current.data.company.name)+'</span>';

  const projects=visibleProjects();
  const method=entry=>'<span class="project-method-tag">'+(entry.method==='agile'?'Agile':'Classic')+'</span>';
  return '<details class="project-switcher"><summary class="company-switch" aria-label="Projektauswahl" title="'+e(activeProject?.title||current.data.company.name)+'">'+icon('project')+title+
    '<span aria-hidden="true" class="switch-arrows">'+icon('chevron-expand')+'</span></summary><div class="project-switcher-panel">'+
    '<nav aria-label="Projekte" class="project-switcher-list">'+projects.map(entry=>b(
      '<span>'+e(entry.projectNumber)+' / '+e(entry.title)+'</span>'+method(entry),'project',openProject(entry)+
      (entry.id===activeProject?.id?' aria-current="true"':''),'project-switcher-option')).join('')+'</nav>'+
    b('Unternehmensübersicht','home','','project-switcher-home')+'</div></details>';
}
function resourceGroups(){
  const data=current.data;
  const charts=data.organizationCharts.filter(c=>project().organizationChartIds?.includes(c.id));
  const members=projectPeople(data,project());
  return [
    ...charts.map(c=>['org-'+c.id,c.title,'org',c.teamIds||[]]),
    ...data.teams.filter(t=>members.some(p=>p.teamId===t.id)||charts.some(c=>c.teamIds?.includes(t.id)))
      .map(t=>['team-'+t.id,t.name,'people',[t.id]])
  ];
}
const inWorkflows=()=>project()?section==='workflows':page==='workflows';
let flowMode='view';
function activeFlow(){
  return current.data.workflows.find(w=>w.id===(project()?selectedFlow:companyWorkflowId))||current.data.workflows[0];
}
function workspaceTabs(flows=false){
  const entries=flows?current.data.workflows:current.data.organizationCharts.filter(c=>project()||!orgCompany||companyOf(c)===orgCompany);
  if(!flows&&!entries.some(c=>c.id===activeOrgChart))activeOrgChart=entries[0]?.id;
  const active=flows?activeFlow()?.id:activeOrgChart;
  const label=flows?'Workflow anlegen':'Organigramm anlegen';
  const tabs=entries.map(c=>b(icon(flows?'workflow':'org')+e(c.title),flows?'flow-select':'org-select',
    'data-id="'+e(c.id)+'" aria-pressed="'+(c.id===active&&(!flows||flowMode==='view'))+'"','section-tab')).join('');
  const library=flows?b(icon('templates')+'Freigaben & Vorlagen','flow-library','aria-pressed="'+(flowMode==='library')+'"','section-tab'):'';
  const add=companyCan(current.data,actor,flows?'workflows':'organizations')?b(bootstrapIcon('plus-lg'),
    flows?'workflow-new':'org-new','aria-label="'+label+'" title="'+label+'"','icon-button chart-add'):'';
  return '<nav class="chart-navigation" aria-label="'+(flows?'Workflows':'Organigramme')+'"><div class="section-tabs">'+tabs+library+'</div>'+add+'</nav>';
}
function flowWorkspace(){
  const flow=activeFlow();
  let body;
  if(flowMode==='library')body='<div class="flow-library">'+approvalLibraryMarkup(planningContext())+doneTemplateLibrary()+'</div>';
  else if(companyCan(current.data,actor,'workflows')&&(flow||flowMode==='new'))body='<div class="flow-host"></div>';
  else body=flow?workflowPreview(flow):'<p class="org-empty-state">Es sind noch keine Workflows gespeichert.</p>';
  return '<main class="flow-full '+(project()?'project-main':'company-content')+'" aria-label="Workflows">'+body+'</main>';
}
function mountFlow(previous){
  const slot=app.querySelector('.flow-host');
  if(!slot)return;
  const flow=flowMode==='new'?null:activeFlow();
  const key=JSON.stringify([actor,projectId,flow?.id,flow?.version]);
  if(previous?.dataset.key===key){slot.replaceWith(previous);return;}
  slot.dataset.key=key;
  workflowEditor(flow?.id,slot);
}
app.addEventListener('wheel',event=>{
  const strip=event.target.closest('.chart-navigation .section-tabs');
  if(!strip||event.ctrlKey||event.deltaX||strip.scrollWidth<=strip.clientWidth)return;
  event.preventDefault();
  strip.scrollLeft+=event.deltaY*(event.deltaMode===1?18:1);
},{passive:false});
// Keep saved view keys and existing deep links compatible.
const projectViewLabel=key=>key==='Canvas'?'Grid':key;
const activityLabel=action=>action==='Canvas-Aktion rückgängig gemacht'?'Aktion im Grid rückgängig gemacht':action;
let bot={};
const inBot=()=>studioPanel==='agents'||(agentPageOpen()&&agentTab==='agents');
const botScope=id=>current.data.projects.find(p=>p.id===id)?.title||'Unternehmen';
async function botApi(op,args={}){
  const who=actor;
  const response=await workspaceFetch('/api/gridbot',{method:'POST',headers:{'Content-Type':'application/json','x-demo-person':who},body:JSON.stringify({op,...args})});
  const result=await response.json();
  if(who!==actor||!response.ok)throw Error(result.error||'Der Agent ist nicht erreichbar.');
  return result;
}
function botComposer(home=false,prompts=''){
  const scope=home?'':bot.thread?.scope??bot.scope??projectId??'';
  const locked=!home&&(bot.thread||bot.waiting);
  const context='<div class="bot-context"><input type="hidden" name="scope" value="'+e(scope)+'">'+
    b(icon('project')+'<span>'+e(botScope(scope))+'</span><span aria-hidden="true">'+icon('down')+'</span>','bot-context',(locked?'disabled ':'')+'title="'+e(botScope(scope))+'" popovertarget="bot-context-list" aria-label="Kontext wählen"','button')+
    '<div id="bot-context-list" popover>'+[{id:'',title:'Unternehmen'},...current.data.projects].map(p=>
      b(e(p.title),'bot-scope','data-id="'+e(p.id)+'" aria-pressed="'+(p.id===scope)+'"')).join('')+'</div></div>';
  return '<form id="bot-form"><div class="bot-box"><textarea required maxlength="2000" rows="2" name="question" aria-label="Frage an Agenten" placeholder="'+
    (locked?bot.thread?.pending?'Antworte oder korrigiere den Entwurf …':'Stelle eine Folgefrage …':'Frag etwas oder beschreibe eine Aufgabe …')+'" '+(bot.waiting?'disabled':'')+'>'+e(home?'':bot.draft)+'</textarea>'+
    '<footer>'+ b(icon('gear')+'<span>Ollama</span>','bot-settings','title="Modell einstellen" aria-label="Modell einstellen"','bot-config')+
    '<button class="bot-send" aria-label="Frage senden" '+(bot.waiting?'disabled':'')+'>'+icon('botSend')+'</button></footer></div>'+'<div class="bot-actions">'+context+prompts+'</div>'+'</form>';
}
function setBotContext(form,value){
  const options=[...form.querySelectorAll('[data-action="bot-scope"]')];
  const selected=options.find(option=>option.dataset.id===value)||options[0];
  if(!selected)return;
  form.elements.scope.value=selected.dataset.id;
  const button=form.querySelector('[data-action="bot-context"]');
  button.querySelector('span').textContent=selected.textContent;
  button.title=selected.textContent;
  button.setAttribute('aria-label','Kontext wählen, '+selected.textContent);
  for(const option of options)option.setAttribute('aria-pressed',String(option===selected));
}
function botWelcome(home=false){
  if(!companyCan(current.data,actor,'gridbot'))return '';
  if(studioPanel==='agents'||agentPageOpen()){
   const prompts=project()?['Was blockiert unser Projekt?','Fasse den Projektstatus zusammen.','Warne mich, wenn wir 80 % des Budgets verbraucht haben.','Erstelle jeden Montag um 9 Uhr einen Statusbericht.']:['Wie laufen meine Projekte?','Welche Risiken gibt es?','Welche Projekte liegen über Budget?'];
   return '<section class="bot-welcome nb-chat"><div class="nb-ideas">'+icon('spark')+'<p>Was möchtest du wissen oder erledigen?</p>'+
    prompts.map(t=>b(e(t),'bot-prompt','','nb-prompt')).join('')+'</div>'+botComposer()+'</section>';
  }
  const prompts='<div class="bot-prompts">'+['Projektstatus zusammenfassen',...(companyCan(current.data,actor,'botCapacity')?['Wer hat nächste Woche Zeit für einen Sprint?','Wie ist die Auslastung im Oktober?']:['Welche Risiken gibt es?'])].map(q=>b(q,'bot-prompt','','button')).join('')+'</div>';
  const active=current.data.projects.filter(p=>home||!projectId||p.id===projectId).flatMap(p=>(p.budgetWarnings||[]).filter(w=>w.lead===actor&&!w.closedAt).map(w=>({p,w})));
  const alerts=active.length?'<div class="budget"><div class="inbox-clean">'+icon('calculator')+'<div><strong>Über Budget</strong>'+
    active.map(({p,w})=>'<p>'+projectLink(p.id)+' / '+e(w.title)+' / +'+hours(w.forecast-w.limit)+'</p>').join('')+'</div>'+
    b('Mit Agenten prüfen','bot-budget','','button')+'</div></div>':'';
  return '<section class="bot-welcome"><h2>'+icon('bot')+'Agenten</h2>'+botComposer(home,prompts)+alerts+(home?'':'<div class="bot-starters">'+['Aufgabe anlegen','Status ändern',...(actor==='lea'?['Projekt anlegen']:[])].map(label=>b(icon('bot')+e(label),'bot-start','data-id="'+e(label)+'"','button')).join('')+'</div>')+'</section>';
}
function personLink(id){
  return entityLink(name(id),{personId:id});
}
function personAvatar(id,online=false){
  const image=avatar(id,online);
  return id&&id!==actor&&current.data.people.some(p=>p.id===id)
    ?'<a class="entity-link avatar-link" href="?peer='+encodeURIComponent(id)+'" data-action="entity-peer" data-id="'+e(id)+'" title="Direktnachricht an '+e(name(id))+'">'+image+'</a>':image;
}
function projectLink(id){
  return entityLink(current.data.projects.find(p=>p.id===id)?.title||'—',{projectId:id});
}
function itemLink(item){
  return item?entityLink(item.title,{projectId,itemId:item.id}):'';
}
function linkedText(value,focus=projectId){
  const text=String(value??'');
  return linkText(text,references(visibleProjects(),text,current.data.people),focus);
}
function entityLink(label,target){
  if(target.personId){
    const person=current.data.people.find(p=>p.id===target.personId);
    if(!person||person.id===actor)return e(label);
    return '<a class="entity-link" href="?peer='+encodeURIComponent(person.id)+'" data-action="entity-peer" data-id="'+e(person.id)+'" title="Direktnachricht an '+e(person.name)+'">'+e(label)+'</a>';
  }
  const p=current.data.projects.find(p=>p.id===target.projectId);
  const item=target.itemId&&p?.items.find(i=>i.id===target.itemId&&!i.archivedAt);
  if(!p||!canSeeProject(p)||target.itemId&&!item)return e(label);
  const params=new URLSearchParams({project:p.id});
  if(item)params.set('item',item.id);
  return '<a class="entity-link" href="?'+e(params.toString())+'" data-action="'+(item?'project-item':'project')+
    '" data-project="'+e(p.id)+'" data-id="'+e(item?.id||p.id)+'" title="'+e(p.title+(item?' / '+item.title:''))+'">'+e(label)+'</a>';
}
function linkText(value,refs,focus){
  return splitReferences(value,refs,focus).map(part=>{
    if(!part.choices)return e(part.text);
    if(part.choices.length===1)return entityLink(part.text,part.choices[0]);
    return b(e(part.text),'entity-targets','data-refs="'+e(JSON.stringify(part.choices))+'"','entity-link');
  }).join('');
}
const personRefs=text=>references([],String(text),current.data.people);
function messageRefs(m){
  if(m.refs){
    const original=new Set(m.refs.map(r=>r.label.toLowerCase()));
    return m.refs.concat(personRefs(m.content).filter(r=>!original.has(r.label.toLowerCase())));
  }
  const scope=bot.thread?.scope;
  return references(current.data.projects.filter(p=>!scope||p.id===scope),m.content,current.data.people);
}
function botVisual(message){
  const {visual,asOf,partial}=message;
  const stamp=asOf?'<small class="bot-source">Stand '+e(new Date(asOf+'T12:00Z').toLocaleDateString('de-DE',{dateStyle:'medium'}))+(partial?' (Auszug)':'')+'</small>':'';
  if(visual?.kind==='budget'&&visual.rows.length){
    const ids=new Set(visual.rows.map(r=>r.projectId));
    const choices=ids.size>1&&message===bot.thread.messages.at(-1)&&!bot.thread.pending?current.data.projects
      .filter(p=>ids.has(p.id)&&(financeAllowed()||budgetLead(p)===actor))
      .map(p=>b('Vorschlag für '+e(p.title),'bot-calc-propose','data-id="'+e(p.projectNumber)+'"','button')).join(''):'';
    return '<div class="bot-table">'+table(['Projekt','Kompetenz','Prognose','Über Budget','Mehrkosten','Größter Anteil'],visual.rows.map(r=>[
      projectLink(r.projectId)+' / V'+r.version,e(r.skill),hours(r.forecast),'<strong class="skill-risk">+'+hours(r.delta)+'</strong>',
      r.extra!=null&&current.data.projects.some(p=>p.id===r.projectId&&budgetLead(p)===actor)?euro(r.extra):'—',entityLink(r.item,r)
    ]))+'</div>'+stamp+(choices?'<div class="button-row">'+choices+'</div>':'');
  }
  if(visual?.kind==='projects'&&visual.rows.length){
    return '<div class="bot-table" role="region" aria-label="Projektübersicht" tabindex="0"><table><thead><tr><th>Projekt</th><th>Status</th><th>Items erledigt</th><th>Blockiert</th></tr></thead><tbody>'+
      visual.rows.map(r=>'<tr><th scope="row">'+(r.projectId?entityLink(r.name,r):linkText(r.name,references(current.data.projects,r.name).filter(ref=>!ref.itemId)))+'</th><td class="'+(r.status==='Nicht im Plan'?'bot-alert':'')+'">'+e(r.status)+'</td><td>'+e(r.done)+' von '+e(r.total)+'</td><td class="'+(r.blocked?'bot-alert':'')+'">'+e(r.blocked)+'</td></tr>').join('')+'</tbody></table></div>'+stamp;
  }
  if(visual?.kind==='capacity'&&visual.rows.length){
    const max=Math.max(100,...visual.rows.map(r=>r.percent||0));
    return '<figure class="bot-chart"><figcaption>Auslastung vom '+e(formatDate(visual.from))+' bis '+e(formatDate(visual.through))+'</figcaption>'+
      visual.rows.map(r=>'<div class="bot-bar"><div><b>'+(r.personId?entityLink(r.name,r):linkText(r.name,personRefs(r.name)))+'</b><small>'+e(hours(r.work))+' Arbeit, '+e(hours(r.meeting))+' Termine'+(r.issues?' (vorläufig)':'')+'</small></div>'+
        (r.percent==null?'<span class="bot-missing">'+(r.available==null?'Wochenstunden fehlen':'Keine Arbeitszeit verfügbar')+'</span>':
        '<span class="bot-track" aria-hidden="true"><i style="width:'+100*r.percent/max+'%"></i><em style="left:'+10000/max+'%"></em></span>')+
        '<div class="bot-value '+(r.free<0||r.over?'bot-alert':'')+'">'+(r.percent==null?'':e(r.percent)+' %')+
        '<small>'+(r.free==null?'':e(hours(Math.abs(r.free)))+(r.free<0?' überplant':' übrig'))+(r.over?' / Tagesüberlast':'')+'</small></div></div>').join('')+'</figure>'+stamp;
  }
  if(message.proof?.length)return '<ul class="bot-evidence">'+message.proof.map(line=>'<li>'+linkText(line,references(current.data.projects,line,current.data.people),message.focus)+'</li>').join('')+'</ul>'+stamp;
  return stamp;
}

function botText(message){
  const text=message.content,refs=messageRefs(message);
  // Escape every segment before adding our own limited formatting.
  const inline=value=>{
    const local=refs.filter(r=>!r.itemId&&value.toLowerCase().includes(r.label.toLowerCase()));
    const focus=local.length===1?local[0].projectId:bot.thread?.scope||message.focus;
    return value.split(/(\*\*[^*\n]+\*\*)/g).map((part,i)=>i%2?'<strong>'+linkText(part.slice(2,-2),refs,focus)+'</strong>':linkText(part,refs,focus)).join('');
  };
  return text.trim().split(/\n{2,}/).map(block=>{
    const lines=block.split('\n');
    const bullets=lines.findIndex(line=>/^[-*] /.test(line));
    if(bullets>=0&&lines.slice(bullets).every(line=>/^[-*] /.test(line))){
      return (bullets?'<p>'+inline(lines.slice(0,bullets).join('\n'))+'</p>':'')+
        '<ul>'+lines.slice(bullets).map(line=>'<li>'+inline(line.slice(2))+'</li>').join('')+'</ul>';
    }
    return '<p>'+inline(block.replace(/^#{1,4} (.+)$/gm,'**$1**'))+'</p>';
  }).join('');
}
function botReview(m,active){
  const d=active?bot.thread?.pending:null;
  if(m.result&&m.model==='Kalkulationsentwurf')return b('Kalkulation öffnen','bot-calc-open','data-id="'+e(m.result.projectId)+'"','button');
  if(m.result)return '';
  if(!m.review&&!d)return '';
  const rows=m.review?.map(([label,value])=>'<dt>'+e(label)+'</dt><dd>'+(label==='Projekt'&&m.focus?entityLink(value,{projectId:m.focus}):m.targetId&&['Aufgabe','Arbeitspaket'].includes(label)?entityLink(value,{projectId:m.focus,itemId:m.targetId}):linkText(String(value),personRefs(value)))+'</dd>').join('');
  const stale=d&&d.revision!==current.revision;
  const disabled=bot.deciding||bot.waiting?'disabled':'';
  return '<section class="bot-review" aria-label="Änderungsvorschau">'+
    (rows?'<dl>'+rows+'</dl>':'')+
    (d?(stale?'<p>Die Planung hat sich geändert. Prüfe den Entwurf erneut.</p>':'')+
      '<div class="button-row">'+(rows&&!stale?b('Bestätigen','bot-confirm','data-token="'+e(d.token)+'" '+disabled,'button primary'):'')+
      b(stale?'Vorschau aktualisieren':rows?'Bearbeiten':'Angaben ergänzen','bot-edit',disabled,'button')+
      b('Verwerfen','bot-cancel','data-token="'+e(d.token)+'" '+disabled,'button')+'</div>':'')+'</section>';
}
function botItems(id,selected){
  const p=current.data.projects.find(project=>project.id===id);
  return '<option value="">Bitte wählen</option>'+(p?.items||[]).filter(i=>!i.archivedAt&&['task','work_package'].includes(i.type)).map(i=>
    '<option value="'+e(i.id)+'" '+(i.id===selected?'selected':'')+'>'+e(i.title)+' ('+e(statusNames[i.status])+', '+e(name(i.assignee||i.responsible))+')</option>').join('');
}
function botEdit(){
  const {kind,fields:f,token}=bot.thread.pending;
  const select=(key,label,options,empty='Bitte wählen')=>'<label>'+label+'<select name="'+key+'">'+
    '<option value="">'+empty+'</option>'+options.map(([id,text])=>'<option value="'+e(id)+'" '+(f[key]===id?'selected':'')+'>'+e(text)+'</option>').join('')+'</select></label>';
  const input=(key,label,type='text')=>'<label>'+label+'<input type="'+type+'" name="'+key+'" value="'+e(f[key])+'" '+(type==='number'?'min="0" step="any"':'maxlength="180"')+'></label>';
  const people=current.data.people.map(p=>[p.id,p.name]);
  const project=bot.thread.scope?'<strong>'+projectLink(bot.thread.scope)+'</strong>':select('projectId','Projekt',current.data.projects.filter(p=>!p.closedAt).map(p=>[p.id,p.title]));
  let fields;
  if(kind==='budgetDraft'){
    fields=projectLink(f.projectId)+'<label>Änderungsgrund<textarea name="comment" rows="4" required maxlength="2000">'+e(f.comment)+'</textarea></label>';
  }else if(kind==='project'){
    fields=input('title','Projektname')+select('method','Methode',[['classic','Classic'],['agile','Agile']])+
      input('startsOn','Start','date')+input('deadline','Zieltermin','date')+input('goal','Projektziel')+
      select('projectLead','Projektleitung',people,e(name(actor))+' (ich)')+
      '<fieldset><legend>Team</legend>'+people.filter(([id])=>id!==actor).map(([id,label])=>'<label class="check"><input type="checkbox" name="memberIds" value="'+e(id)+'" '+(f.memberIds?.includes(id)?'checked':'')+'>'+e(label)+'</label>').join('')+'</fieldset>';
  }else if(kind==='task'){
    fields=project+input('title','Aufgabe')+select('person','Bearbeitung',people,'Nicht zugewiesen')+input('startsOn','Start','date')+input('dueOn','Fällig','date')+input('hours','Schätzung in Stunden','number');
  }else{
    fields=project+'<label>Aufgabe oder Arbeitspaket<select name="itemId">'+botItems(f.projectId,f.itemId)+'</select></label>'+select('status','Neuer Status',Object.entries(statusNames));
  }
  modal={kind:'bot-edit'};
  showModal('Entwurf bearbeiten','<form class="bot-options" id="bot-edit" data-token="'+e(token)+'">'+fields+
    '<button class="button primary">Vorschau prüfen</button></form>');
}
document.addEventListener('change',event=>{
  if(event.target.matches('#bot-edit [name=projectId]')&&event.target.form.elements.itemId)
    event.target.form.elements.itemId.innerHTML=botItems(event.target.value);
});
async function decideBot(op,token,changes){
  const state=bot,thread=state.thread;
  if(state.deciding||state.waiting||!token||thread?.pending?.token!==token)return;
  state.deciding=true;
  const buttons=document.querySelectorAll('.bot-review button,#bot-edit button');
  buttons.forEach(el=>el.disabled=true);
  try{
    const result=await botApi(op,{token,id:thread.id,scope:thread.scope,changes});
    if(state!==bot)return;
    if(modal?.kind==='bot-edit')closeModal();
    if(bot.thread===thread){
      bot.thread=result.thread;bot.error='';bot.draft='';
      bot.list=[{id:thread.id,scope:thread.scope,title:thread.title,updated:result.thread.updated},...(bot.list||[]).filter(t=>t.id!==thread.id)];
    }
    if(op==='confirm')await pull(true).catch(()=>notify('Gespeichert. Bitte lade die Ansicht neu.'));
    else if(inBot())render();
  }catch(err){
    notify(err.message);
    if(op==='confirm'&&bot.thread===thread){
      const latest=await botApi('get',{id:thread.id}).catch(()=>null);
      if(latest&&state===bot){bot.thread=latest.thread;await pull(true).catch(()=>{});}
    }
  }finally{
    state.deciding=false;
    buttons.forEach(el=>el.disabled=false);
    if(state===bot&&inBot()&&!dialog.open)render();
  }
}

function botPage(){
  const thread=bot.thread;
  if(bot.history)return '<div class="bot-history"><h1>Agenten-Historie</h1><div class="bot-tools"><input type="search" aria-label="Chats durchsuchen" placeholder="Chats durchsuchen" id="bot-search"><select aria-label="Sortierung" id="bot-order"><option>Neueste zuerst</option><option>Älteste zuerst</option></select></div><div id="bot-rows">'+botRows()+'</div></div>';
  if(!thread&&!bot.waiting&&!bot.error)return botWelcome();
  return '<div class="bot-thread"><header>'+icon('bot')+'<strong>Agenten</strong><span>'+(thread?.scope?entityLink(botScope(thread.scope),{projectId:thread.scope}):e(botScope(thread?.scope??bot.scope)))+'</span></header>'+
    '<div class="bot-log" role="log">'+(thread?.messages||[]).map(m=>m.role==='user'?'<p class="bot-question">'+linkText(m.content,messageRefs(m),bot.thread?.scope)+'</p>':
      '<article><strong>'+icon('bot')+' Agenten</strong><small>'+e(m.model)+'</small>'+botText(m)+botVisual(m)+botReview(m,m===thread.messages.at(-1))+'</article>').join('')+
    (bot.waiting?'<p class="bot-question">'+e(bot.waiting)+'</p><p role="status">Der Agent prüft die Planungsdaten …</p>':'')+
    (bot.error?'<p role="alert">'+e(bot.error)+'</p>':'')+'</div>'+botComposer()+'</div>';
}
function botRows(){
  const q=app.querySelector('#bot-search')?.value.toLowerCase()||'';
  const rows=(bot.list||[]).filter(t=>(t.title+' '+botScope(t.scope)).toLowerCase().includes(q));
  if(app.querySelector('#bot-order')?.selectedIndex)rows.reverse();
  return rows.map(t=>b(icon('chat')+'<span><small>'+e(botScope(t.scope))+'</small>'+e(t.title)+'</span><time>'+new Date(t.updated).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'})+'</time>','bot-open','data-id="'+e(t.id)+'"','bot-row')).join('')||'<p class="muted">Keine Chats gefunden.</p>';
}
async function openBot(id='new'){
  const state=bot;
  try{
    const {threads}=await botApi('list');
    const thread=id==='new'||id==='history'?null:(await botApi('get',{id})).thread;
    if(state!==bot)return;
    Object.assign(bot,{list:threads,history:id==='history',thread,scope:projectId||'',draft:'',error:''});
    setAgentTab('agents');render();
  }catch(err){notify(err.message);}
}
async function askBot(form){
  const question=form.elements.question.value.trim();
  if(!question||bot.waiting||bot.deciding)return;
  const intent=agentJobIntent(question);
  if(project()&&intent.requested&&!project().closedAt)return intent.kind==='job'&&canControl(project())?stJobDialog(question):reportEditor('',question);
  dropLocal(recoveryKey(form));
  const thread=inBot()?bot.thread:null,scope=form.elements.scope.value;
  const state=bot;
  Object.assign(bot,{thread,history:false,scope,waiting:question,error:'',draft:''});
  setAgentTab('agents');render();
  try{
    const module=studioPanel==='agents'&&scope===projectId?stActive():null;
    const context=module?[module.title,studioTypes[module.type]?.[0],stScope()?stPartName(stScope()):'',module.type==='notes'?notePages(module).find(d=>d.page===paperId(module))?.noteTitle:''].filter(Boolean):[];
    const result=await botApi('ask',{question:context.length?'Ansicht '+JSON.stringify([...new Set(context)])+'\n'+question:question,scope,id:thread?.id});
    if(state!==bot)return;
    bot.thread=result.thread;
    bot.list=(await botApi('list')).threads;
  }catch(err){state.error=err.message;state.draft=question;}
  finally{
    state.waiting='';
    if(state===bot&&(inBot()||app.querySelector('#bot-form')))render();
  }
}
async function botSettings(){
  modal={kind:'bot-settings'};
  showModal('Agenten einrichten','<p>Lokale Modelle werden geladen …</p>');
  let info;
  try{info=await botApi('models');}catch(err){info={models:[],error:err.message};}
  if(modal?.kind!=='bot-settings')return;
  showModal('Agenten einrichten','<form id="bot-settings" class="bot-options"><label>Anbieter<select name="provider"><option>Ollama</option><option>Eigene Modell-API</option></select></label>'+
    '<div id="bot-local"><label>Dein lokales Modell<select name="model">'+info.models.map(m=>'<option '+(m===info.selected?'selected':'')+'>'+e(m)+'</option>').join('')+'</select></label><p>'+e(info.error||'Fragen und Projektdaten werden auf dem lokalen Ollama-Server verarbeitet.')+'</p></div>'+
    '<fieldset hidden disabled><label>API-Endpunkt<input type="url" placeholder="https://…"></label><label>Modell<input></label><label>API-Schlüssel<input type="password" autocomplete="off"></label><p>Eigene Modell-APIs werden mit dem Cloud-Betrieb verfügbar. Hier werden noch keine Schlüssel gespeichert.</p></fieldset>'+
    (info.skills?'<div><strong>Verfügbare Funktionen</strong><p>'+e(info.skills.join(', '))+'</p><p>Agenten zeigt Änderungen vorab an. Erst deine Bestätigung speichert sie mit deinen Berechtigungen.</p></div>':'')+
    '<button class="button primary" '+(!info.models.length?'disabled':'')+'>Speichern</button></form>');
}
document.addEventListener('input',event=>{
  const field=event.target;
  if(field.id==='bot-search'||field.id==='bot-order')app.querySelector('#bot-rows').innerHTML=botRows();
  if(field.matches('#bot-settings [name=provider]')){
    const custom=field.selectedIndex===1;
    field.form.querySelector('fieldset').hidden=!custom;
    field.form.querySelector('#bot-local').hidden=custom;
    field.form.querySelector('button').disabled=custom||!field.form.elements.model.value;
  }
});
document.addEventListener('keydown',event=>{
  if(event.target.matches('#bot-form textarea')&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing){
    event.preventDefault();event.target.form.requestSubmit();
  }
});

function sectionTabs(){
  if(agentPageOpen())return '';
  if(!project()&&page==='organizations'&&!orgCompany)return '';
  if(project()?section==='org-builder':page==='organizations')return workspaceTabs();
  if(inWorkflows())return workspaceTabs(true);
  if(viewingAssets()&&studioPanel!=='files')return '<nav class="section-tabs" aria-label="Dateibereiche">'+assetLibraries(current.data,projectId).map(lib=>
    b(icon(lib.symbol)+e(lib.title),'asset-tab','data-id="'+e(lib.id)+'" aria-pressed="'+(lib.id===activeLibrary().id)+'"','section-tab')).join('')+'</nav>';
  if(!project())return '';
  const symbols={Dashboard:'dashboard',Canvas:'canvas',Gantt:'bars',Backlog:'stack',Kanban:'kanban',Liste:'list'};
  let tabs;
  switch(section){
    case 'project':return '';
    case 'artifacts':tabs=[['all','Alle Items','items'],['artifact','Artefakte','artifacts'],['work','Arbeit & Steuerung','work']];break;
    case 'resources':tabs=[['','Alle','people'],...resourceGroups()];break;
    case 'finances':if(stScope())return '';tabs=[['','Übersicht','chart'],['calculation','Kalkulation','calculator'],['versions','Versionen','clock'],['plan','Plan','plan'],['target','Soll','calculator'],['actual','Ist','actual'],['bookings','Buchungen','calendar'],...(financeAllowed()?[['types','Kostenarten','list'],['rates','Stundensätze','calculator']]:[])];break;
    default:return '';
  }
  const main=section==='project';
  const active=main?view:section==='artifacts'?itemListFilters.category:subTab;
  return '<nav class="section-tabs" aria-label="Projektbereiche">'+tabs.map(([key,label,symbol])=>
    b(icon(symbol)+e(label),main?'project-view':'section-tab','data-view="'+e(key)+'" aria-pressed="'+(active===key)+'"',main?'view-tab':'section-tab')).join('')+'</nav>';
}
function header() {
  const activeProject=project();
  const settingsLabel=activeProject?'Projekteinstellungen':'Unternehmenseinstellungen';
  const settingsAttrs=(activeProject?'data-st="settings"':'data-id="settings"')+
    ' title="'+settingsLabel+'" aria-label="'+settingsLabel+'"'+((activeProject?section:page)==='settings'?' aria-current="page"':'');
  const collapsed=activeProject?sideCollapsed:companyCollapsed();
  const mark=collapsed?'logo':'wordm';
  return '<header class="topbar"><a href="/" class="brand" data-st="home"><img class="on-light" src="/brand/gridpm_'+mark+'_dark.svg" alt="gridPM"><img class="on-dark" src="/brand/gridpm_'+mark+'_light.svg" alt="gridPM"></a>'+
    b(icon(collapsed?'sidebarExpand':'sidebarCollapse'),'sidebar','aria-label="Seitenleiste umschalten"','icon-button st-collapse')+(activeProject?stHead():'<div class="st-crumb"><span>'+e(current.data.company.name)+'</span> / <strong>'+e(companyNav.find(n=>n[0]===page)?.[2]||({journey:'Neues Projekt',demoStart:'Demo',account:'Profil',notifications:'Posteingang',desk:'Mein Arbeitsplatz'})[page]||'Mein Arbeitsplatz')+'</strong></div>')+
    (activeProject&&paperTypes.has(stType())&&stActive()?'':sectionTabs())+'<div class="top-actions">'+
    (demoSession&&!demoPreview?'<a class="button exit-demo" title="Mailversand, Datei-Uploads und externe Integrationen sind deaktiviert" href="/">Demo beenden</a>':'')+
    productivityTools()+watchButton()+historyControl()+'<button type="button" class="icon-button theme-switch">'+
      '<span class="on-light" title="Dunkelmodus aktivieren"><span class="sr-only">Dunkelmodus aktivieren</span>'+icon('moon')+'</span>'+
      '<span class="on-dark" title="Hellmodus aktivieren"><span class="sr-only">Hellmodus aktivieren</span>'+icon('sun')+'</span></button>'+
    (activeProject&&section==='project'&&view==='Canvas'?b('?','tutorial-toggle','aria-label="Tutorialmodus" title="Tutorialmodus" aria-pressed="'+tutorialMode+'"','icon-button tutorial-toggle'):'')+
    '<button type="button" class="icon-button top-settings" '+settingsAttrs+(activeProject?'':' data-action="page"')+'>'+icon('gear')+'</button>'+
    '<span id="notification-bell">'+bellMarkup()+'</span>'+
    b(avatar(actor),'account','aria-label="Nutzereinstellungen"','account-button')+'</div></header>';
}
function accountPage(){
  const person=current.data.people.find(p=>p.id===actor);
  const control=current.identity?b('Abmelden','local-logout','','button'):
    '<label>Demo-Person wechseln<select id="actor">'+current.data.people.map(p=>'<option value="'+e(p.id)+'" '+(actor===p.id?'selected':'')+'>'+e(p.name)+'</option>').join('')+'</select></label>';
  return '<main class="company-content"><h1>Nutzereinstellungen</h1><section class="settings-card"><h2>'+avatar(actor)+' '+e(person.name)+'</h2>'+
    '<p>'+e(person.email||'')+'</p><div class="button-row">'+(companyCan(current.data,actor,'organizations')||companyCan(current.data,actor,'tags')?b('Profil bearbeiten','resource-edit',openProject(person),'button'):'')+
    '<button class="button theme-switch"><span class="on-light">Dunkelmodus aktivieren</span><span class="on-dark">Hellmodus aktivieren</span></button>'+control+'</div></section></main>';
}
function bellMarkup() {
  const count=unreadCount(projectEvents(current,actor));
  return b(bootstrapIcon('mailbox-flag')+(count?'<span class="bell-count" aria-hidden="true">'+(count>99?'99+':count)+'</span>':''),
    'notifications','aria-label="'+(count?'Benachrichtigungen: '+count+' ungelesen':'Benachrichtigungen')+'" title="Benachrichtigungen"','icon-button bell-button');
}
function paintBell() {
  const bell=document.querySelector('[data-action="notifications"]');
  if (bell) {
    const focused=document.activeElement===bell;
    bell.outerHTML=bellMarkup();
    if(focused)document.querySelector('[data-action="notifications"]')?.focus();
  }
}
const notificationInbox=createInbox({
  app,e,icon,avatar:personAvatar,typeIcons,time,projectLink,personLink,linkedText,
  context:()=>({workspace:current,actor,render}),
  async save(operation,ids){
    if(demoPreview){
      const change=changeInbox(current,actor,{operation,ids});
      if(!change)return false;
      current.inbox=change.state;
      return true;
    }
    const person=actor;
    const batches=[[]];
    let length=0;
    for(const id of ids){
      const size=JSON.stringify(id).length+1;
      if(length+size>56000){batches.push([]);length=0;}
      batches.at(-1).push(id);length+=size;
    }
    for(const batch of batches){
      try{
        const response=await workspaceFetch('/api/action',{method:'POST',
          headers:{'Content-Type':'application/json','x-demo-person':person},
          body:JSON.stringify({action:'inbox',operation,ids:batch})});
        const result=await response.json();
        if(!current||actor!==person)return false;
        if(!response.ok){notify(result.error);return false;}
        if((result.inboxRevision||0)>=(current.inboxRevision||0)){
          current.inbox=result.inbox;current.inboxRevision=result.inboxRevision;
          if(demoSession)current.revision=result.revision;
          current.notifications=result.notifications;
        }
      }catch{notify('Die Auswahl konnte nicht gespeichert werden.');return false;}
    }
    return true;
  },
  open(event){
    const target=current.data.projects.find(p=>p.id===event.projectId);
    if(!target||!canSeeProject(target))return;
    if(event.source==='item'&&!event.archived&&target.id===projectId)return itemModal(event.ref);
    if(selectProject(target.id,true,event.source==='plan'?'Gantt':'Dashboard')===false)return;
    switch(event.source){
      case 'report':setAgentTab('jobs');render();reportResult(event.reportId);break;
      case 'budget':{
        openSection('finances');
        subTab='plan';render();
        const detail=[...app.querySelectorAll('.skill-report details[data-skill]')].find(x=>x.dataset.skill===event.ref);
        if(detail){detail.open=true;detail.scrollIntoView({block:'center'});}
        break;
      }
      case 'chat':
        directPeer="";channel=event.ref;chatFocus={messageId:event.messageId,scroll:true};openSection('chat');break;
      case 'item':
        if(event.archived)openSection('item-archive');else itemModal(event.ref);
        break;
      case 'post':showBroadcastPost(event.ref);break;
      case 'file':{
        const file=current.data.assets.find(entry=>entry.id===event.fileId);
        openSection('files');
        if(file){assetState.folder=file.folderId||null;render();previewProjectFile(file.id);}
        break;
      }
      case 'calendar':
        calendarDay=berlinDateTime(event.at).slice(0,10);calendarMonth=calendarDay.slice(0,7);openSection('calendar');break;
    }
  }
});
function projectAttention(item){
  return !item.archivedAt&&(item.status==='blocked'||item.status==='review'||
    (item.flags||[]).some(flag=>flag!=='competency_mismatch')||missingCompetencyTags(current.data,item).length>0);
}
let mobileCompanyOpen=false;
function companyCollapsed(){return innerWidth<900?!mobileCompanyOpen:stPref('company-collapse',false)}
function closeMobileNav(){
 mobileCompanyOpen=false;
 if(project()&&innerWidth<850)sideCollapsed=true;
}
function sidebar(inProject) {
  if(inProject)return stRail();
  const stars=stPref('stars');
  const notices='<div class="side-notices" aria-live="polite">'+noticeMarkup()+'</div>';
  const navButton=([id,symbol,label])=>'<div class="st-row">'+b(icon(symbol)+'<span>'+label+'</span>','page',
    'data-id="'+id+'" title="'+label+'" aria-label="'+label+'"','nav-link'+(page===id?' selected':''))+
    stBtn('star',icon(stars.includes(id)?'star-fill':'star'),id,'st-hover '+(stars.includes(id)?'starred':''),stars.includes(id)?'Favorit entfernen':'Favorisieren')+'</div>';
  const groups=[['overview','projects'],['organizations','resources','timebook',...(financeAllowed()?['finance']:[]),'files'],
    ['catalog','templates','workflows',...(companyCan(current.data,actor,'gridbot')?['manageAgents']:[])]];
  const pinned=companyNav.filter(([id])=>groups.flat().includes(id)&&stars.includes(id));
  return '<nav class="sidebar company-sidebar" aria-label="Unternehmen"><div class="st-switch">'+projectSwitcher(null)+'</div><div class="company-nav-scroll">'+
    (pinned.length?'<div class="st-caption">Favoriten</div>'+pinned.map(navButton).join('')+'<div class="st-gap"></div>':'')+
    groups.map(ids=>ids.map(id=>navButton(companyNav.find(n=>n[0]===id))).join('')).join('<div class="st-gap"></div>')+
    '</div>'+notices+stDock()+'</nav>';
}
function table(headers, rows) {
  return '<div class="table-wrap"><table><thead><tr>'+headers.map(value=>'<th scope="col">'+value+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const settingsTabs={users:'Nutzer',permissions:'Berechtigungen',billing:'Abonnement',company:'Unternehmen',tags:'Tags',finance:'Finanzen',bot:'Agenten'};
let settingsTab='users';
function tagPill(tag) {
  return '<span class="tag-pill tag-'+(tagColors.includes(tag.color)?tag.color:'slate')+'">'+e(tag.name)+'</span>';
}
function tagPills(entry,kind) {
  const ids=new Set(entityTagIds(current.data,entry));
  return companyTags(current.data).filter(tag=>ids.has(tag.id)&&(!kind||tag.kind===kind)).map(tagPill).join(' ');
}
function tagPicker(entry={},editable=true) {
  const ids=new Set(entityTagIds(current.data,entry));
  return Object.entries({competency:'Kompetenzen',responsibility:'Verantwortlichkeiten'}).map(([kind,label])=>
    '<details class="tag-picker"><summary>'+label+(ids.size?' '+tagPills(entry,kind):'')+'</summary><div class="tag-options">'+
    companyTags(current.data).filter(tag=>tag.kind===kind).map(tag=>'<label class="check"><input type="checkbox" name="tagId" value="'+e(tag.id)+'"'+
      (ids.has(tag.id)?' checked':'')+(editable?'':' disabled')+'>'+tagPill(tag)+'</label>').join('')+'</div></details>').join('');
}
const companyTagKinds={competency:'Kompetenzen',responsibility:'Verantwortlichkeiten'};
const companyTagColorNames={blue:'Blau',violet:'Violett',teal:'Türkis',green:'Grün',amber:'Bernstein',rose:'Rosé',slate:'Grau'};
function companyTagSettings() {
  const tags=companyTags(current.data);
  return '<div class="company-tag-catalog">'+Object.entries(companyTagKinds).map(([kind,label])=>{
    const entries=tags.filter(tag=>tag.kind===kind).sort((a,b)=>a.name.localeCompare(b.name,'de'));
    return '<section class="settings-card company-tag-section"><header><h2>'+label+'</h2>'+
      b(bootstrapIcon('plus-lg')+' Neuer Tag','company-tag-edit','data-kind="'+kind+'" aria-label="Neuer Tag für '+label+'"','button')+'</header>'+
      (entries.length?'<ul class="company-tag-list">'+entries.map(tag=>
        '<li>'+tagPill(tag)+b(icon('pencil'),'company-tag-edit','data-id="'+e(tag.id)+'" data-kind="'+kind+'" aria-label="'+
          e(tag.name+' bearbeiten')+'" title="'+e(tag.name+' bearbeiten')+'"','icon-button')+'</li>').join('')+'</ul>':
        '<p class="muted">Noch keine Tags.</p>')+'</section>';
  }).join('')+'</div>';
}
function companyTagEditor(kind,id) {
  if(!Object.hasOwn(companyTagKinds,kind))return;
  const tag=companyTags(current.data).find(entry=>entry.kind===kind&&entry.id===id);
  modal={kind:'company-tag-editor'};
  showModal(tag?'Tag bearbeiten':'Neuer Tag','<form id="company-tag-form" class="panel-body">'+
    '<input type="hidden" name="tagId" value="'+e(tag?.id||'')+'"><input type="hidden" name="kind" value="'+kind+'">'+
    '<p class="company-tag-editor-kind">'+companyTagKinds[kind]+'</p><label>Name<input name="name" required maxlength="60" autofocus value="'+e(tag?.name||'')+'"></label>'+
    '<fieldset class="company-tag-palette"><legend>Farbe</legend>'+tagColors.map(color=>
      '<label class="tag-'+color+'"><input type="radio" name="color" value="'+color+'" aria-label="'+companyTagColorNames[color]+'"'+
        (color===(tag?.color||'blue')?' checked':'')+'><span title="'+companyTagColorNames[color]+'"></span></label>').join('')+'</fieldset>'+
    '<div class="button-row company-tag-actions">'+b('Abbrechen','close','','button')+'<button class="button primary">'+
    (tag?'Speichern':'Tag anlegen')+'</button></div></form>');
}
function resourceContactFields(person={},editable=true) {
  const locked=editable?'':' readonly';
  return '<label>E-Mail<input type="email" name="email" maxlength="254" value="'+e(person.email||'')+'"'+(person.id?'':' required')+locked+'></label>'+
    '<label>Telefon<input type="tel" name="phone" maxlength="80" value="'+e(person.phone||'')+'"'+locked+'></label>'+
    '<div class="two-fields"><label>Verfügbare Wochenstunden<input type="number" name="weeklyHours" min="0" max="168" step="0.25" value="'+e(person.weeklyHours??'')+'"'+locked+'></label>'+
    '<label>Eingeplante Wochenstunden<input type="number" name="plannedWeeklyHours" min="0" max="168" step="0.25" value="'+e(person.plannedWeeklyHours??'')+'"'+locked+'></label></div>';
}
function resourceProfile(id,returnTo) {
  const person=current.data.people.find(entry=>entry.id===id);
  if(!person)return;
  const projects=visibleProjects().filter(p=>!p.closedAt&&projectPeople(current.data,p).some(entry=>entry.id===id));
  const contact=(value,scheme)=>value?'<a href="'+scheme+e(value)+'">'+e(value)+'</a>':'—';
  const canEdit=companyCan(current.data,actor,'organizations')||companyCan(current.data,actor,'tags');
  modal={kind:'resource-profile',id,returnTo};
  showModal(person.name,'<div class="panel-body resource-profile"><div class="resource-profile-title">'+avatar(id)+
    '<div><strong>'+personLink(person.id)+'</strong><p>'+e(person.company||'')+'</p></div></div>'+
    '<dl><div><dt>E-Mail</dt><dd>'+contact(person.email,'mailto:')+'</dd></div><div><dt>Telefon</dt><dd>'+contact(person.phone,'tel:')+'</dd></div>'+
    '<div><dt>Verfügbare Wochenarbeitszeit</dt><dd>'+e(person.weeklyHours==null?'—':person.weeklyHours+' Std.')+'</dd></div>'+
    '<div><dt>Eingeplante Wochenarbeitszeit</dt><dd>'+e(person.plannedWeeklyHours==null?'—':person.plannedWeeklyHours+' Std.')+'</dd></div></dl>'+
    resourceLoadMarkup(person,e)+'<h3>Laufende Projekte</h3>'+
    (projects.length?'<ul>'+projects.map(p=>'<li>'+b(e(p.title),'resource-project',openProject(p),'text-button')+'</li>').join('')+'</ul>':
      '<p class="muted">Keine sichtbaren laufenden Projekte.</p>')+
    (canEdit?b('Bearbeiten','resource-edit','data-id="'+e(id)+'"','button'):'')+'</div>');
}
function resourceEditor(id,returnTo) {
  const person=current.data.people.find(person=>person.id===id);
  if(!person)return;
  const canManage=companyCan(current.data,actor,'organizations');
  const companies=[...new Set([current.data.company.name,...current.data.people.map(person=>person.company)].filter(Boolean))].sort();
  modal={kind:'resource-editor',id,returnTo};
  showModal(person.name,'<form id="resource-form" class="panel-body"><label>Name<input name="name" maxlength="120" required value="'+e(person.name)+'"'+(canManage?'':' readonly')+'></label>'+
    '<label>Unternehmen<input name="company" list="known-companies" maxlength="160" value="'+e(person.company||'')+'"></label>'+
    '<datalist id="known-companies">'+companies.map(company=>'<option value="'+e(company)+'"></option>').join('')+'</datalist>'+
    resourceContactFields(person,canManage)+
    (companyCan(current.data,actor,'tags')?tagPicker(person):'')+'<button class="button primary">Speichern</button></form>');
}
function companyRoleMatrix(editable){
  const roles=Object.entries(companyRoles).map(([id,label])=>({id,label,rights:companyRoleRights(current.data,id)}));
  const rows=Object.entries(companyRights).map(([right,label])=>{
    const levels=companyViewRights.includes(right)?['view','edit']:['edit'];
    const cells=roles.map(({id,label:role,rights})=>{
      const disabled=!editable||id==='admin';
      const controls=levels.map(level=>{
        const access=level==='view'?'Sehen':levels.length===2?'Bearbeiten':'Erlauben';
        const checked=rights[right]==='edit'||rights[right]===level;
        return '<label><input type="checkbox" name="'+id+':'+right+':'+level+'" aria-label="'+
          e(role+' / '+label+' / '+access)+'" '+(checked?'checked ':'')+(disabled?'disabled':'')+'>'+access+'</label>';
      }).join('');
      return '<td><div class="role-cell">'+controls+'</div></td>';
    }).join('');
    return '<tr><th scope="row">'+e(label)+'</th>'+cells+'</tr>';
  }).join('');
  return '<section class="settings-card role-matrix-card"><h2>Rollen und Berechtigungen</h2>'+
    '<p class="muted">Bearbeiten schließt Sehen ein. Admin hat alle Rechte.</p>'+
    '<form id="company-role-matrix" data-company-action="company_role_matrix">'+
    '<div class="role-matrix-scroll" tabindex="0" role="region" aria-label="Berechtigungsmatrix"><table class="role-matrix"><thead><tr><th scope="col">Berechtigung</th>'+
    roles.map(({label})=>'<th scope="col">'+e(label)+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
    (editable?'<button class="button primary">Änderungen speichern</button>':'')+'</form></section>';
}
function companyHeaderAdd(label,action){
 return b(icon('plus-lg')+' '+e(label),action,'','button nb-add');
}

function companySettingsPage() {
  const settings=current.data.companySettings||{};
  const billing=settings.billing||{plan:'self_hosted',seats:0,assigned:[]};
  const allow=right=>companyCan(current.data,actor,right,'view');
  const editable=companyCan(current.data,actor,settingsTab);
  const canAssign=companyCan(current.data,actor,'permissions');
  const buttons=Object.entries(settingsTabs).filter(([id])=>id!=='finance'||financeAllowed()).filter(([id])=>id!=='bot'||companyCan(current.data,actor,'gridbot')).map(([id,label])=>b(label,'company-setting-tab','data-id="'+id+'" aria-pressed="'+(id===settingsTab)+'"','button')).join('');
  const input=(key,label,value='',attrs='')=>'<label>'+label+'<input name="'+key+'" value="'+e(value)+'" '+attrs+'></label>';
  const checkbox=(key,label,checked)=>'<label class="check"><input type="checkbox" name="'+key+'" '+(checked?'checked':'')+'>'+label+'</label>';
  const save=(label='Speichern')=>'<button class="button primary">'+label+'</button>';
  const roleSelect=(selected,disabled=false)=>'<select name="role" '+(disabled?'disabled':'')+'>'+
    Object.entries(companyRoles).filter(([id])=>id===selected||(canAssign&&
      (id==='admin'?companyRoleId(current.data,actor)==='admin':
        Object.entries(companyRoleRights(current.data,id)).every(([right,level])=>companyCan(current.data,actor,right,level)))))
      .map(([id,label])=>'<option value="'+id+'" '+(id===selected?'selected':'')+'>'+e(label)+'</option>').join('')+'</select>';
  const addressFields=entity=>[input('street','Straße und Hausnummer',entity.street),input('zip','Postleitzahl',entity.zip),input('city','Ort',entity.city),input('country','Land',entity.country)].join('');
  let body='<p class="muted">Deine Rolle hat keinen Zugriff auf diesen Bereich.</p>';
  if(settingsTab==='finance'&&financeAllowed())body=budgetSettings();
  if(settingsTab==='bot')body='<section class="settings-card"><h2>Agenten</h2><p>Lege fest, mit welchem Modell du arbeiten möchtest.</p>'+b('Modell einrichten','bot-settings','','button primary')+'</section>';
  if(allow(settingsTab)&&settingsTab==='tags')body=companyTagSettings();
  if(allow(settingsTab)&&settingsTab==='users'){
    const people=[...current.data.people.map(person=>({...person,role:companyRoleId(current.data,person.id)})),...(settings.invitations||[]).map(entry=>({...entry,role:Object.hasOwn(companyRoles,entry.role??entry.profile)?entry.role??entry.profile:'observer',pending:true}))];
    body='<section class="settings-card"><h2>Nutzer einladen</h2><form data-company-action="company_invite" id="company-invite" class="settings-inline">'+
      input('email','E-Mail-Adresse','','required type="email"')+'<label>Rolle'+roleSelect('member',!canAssign)+' '+(!canAssign?'<input type="hidden" name="role" value="member">':'')+'</label>'+save('Einladung vormerken')+'</form><p class="muted">Vorgemerkte Einladungen werden in der lokalen Demo gespeichert.</p></section>'+
      '<section class="settings-card"><h2>Nutzer und Lizenzen</h2><p class="muted">'+(billing.assigned?.length||0)+' von '+billing.seats+' Lizenzen belegt</p>'+people.map(person=>
      '<form data-company-action="company_user" id="company-user-'+e(person.id)+'" class="settings-inline settings-person"><input type="hidden" name="userId" value="'+e(person.id)+'"><div><strong>'+(person.pending?e(person.name||person.email):personLink(person.id))+'</strong><small>'+e(person.pending?'Einladung vorgemerkt':person.email)+'</small></div>'+
      '<label>Rolle'+roleSelect(person.role,!canAssign||person.id==='lea')+'</label>'+
      checkbox('licensed','Lizenz zugewiesen',billing.assigned?.includes(person.id))+save()+(person.pending?'':b('Ressource bearbeiten','resource-edit','data-id="'+e(person.id)+'"','button'))+'</form>').join('')+'</section>';
  }
  if(allow(settingsTab)&&settingsTab==='permissions')body=companyRoleMatrix(editable);
  if(allow(settingsTab)&&settingsTab==='company'){
    const company=current.data.company;
    body='<section class="settings-card"><h2>Unternehmensprofil</h2><form data-company-action="company_details" id="company-details"><div class="two-fields">'+input('name','Firmierung',company.name,'required')+input('industry','Branche',company.industry)+addressFields(company)+input('employees','Anzahl Mitarbeitende',company.employees,'type="number" min="0"')+'</div>'+save()+'</form></section>';
  }
  if(allow(settingsTab)&&settingsTab==='billing'){
    const selected=(a,b)=>a===b?'selected':'';
    body='<section class="settings-card"><h2>Abonnement und Zahlungsdaten</h2><form id="company-billing" data-company-action="company_billing"><label>Bereitstellung<select name="plan"><option value="self_hosted" '+selected(billing.plan,'self_hosted')+'>Community – selbst betreiben</option><option value="hosted" '+selected(billing.plan,'hosted')+'>Community Hosting – 5 € pro Nutzer und Monat</option></select></label>'+
      '<div class="two-fields">'+input('recipient','Rechnungsempfänger',billing.recipient)+input('email','Rechnungs-E-Mail',billing.email,'type="email"')+addressFields(billing)+
      '<label>Zahlungsart<select name="paymentMethod"><option value="">Auswählen</option><option value="invoice" '+selected(billing.paymentMethod,'invoice')+'>Rechnung</option><option value="card" '+selected(billing.paymentMethod,'card')+'>Karte</option></select></label>'+
      input('cardLast4','Letzte vier Kartenziffern, optional',billing.cardLast4,'inputmode="numeric" maxlength="4" pattern="[0-9]{0,4}"')+'</div>'+save()+'</form></section>'+
      '<section class="settings-card"><h2>Lizenzen</h2><p>'+billing.seats+' Lizenzen / '+(billing.assigned?.length||0)+' zugewiesen'+(billing.plan==='hosted'?' / '+money(billing.seats*5)+' monatlich':'')+'</p>'+
      '<p class="muted">In der lokalen Demo wird keine Zahlung ausgelöst.</p>'+
      (billing.plan==='hosted'?'<form id="company-seats" data-company-action="company_seats" class="settings-inline">'+input('count','Zusätzliche Lizenzen','1','type="number" min="1" max="10000" required')+save('Lizenzen hinzufügen')+'</form>':'<p class="muted">Lizenzen sind für Community Hosting verfügbar.</p>')+'</section>';
  }
  if(allow(settingsTab)&&!editable&&settingsTab!=='permissions')body='<fieldset class="settings-readonly" disabled>'+body+'</fieldset>';
  return '<main class="company-content company-settings"><nav class="button-row settings-tabs" aria-label="Unternehmenseinstellungen">'+buttons+'</nav>'+body+'</main>';
}
function companyOverviewHero(projects) {
  const tiles=projects.map(p=>{
    const active=p.items.filter(i=>!i.archivedAt);
    const done=active.filter(i=>i.status==='done').length;
    const lead=active.find(i=>i.type==='charter')?.projectLead;
    const pct=Math.round(100*done/(active.length||1));
    return b('<span>'+icon('project')+e(p.title)+'</span><small>'+e(p.projectNumber)+'</small>'+
      '<span>'+health(p)+'</span><span title="'+done+' von '+active.length+' Items erledigt"><progress value="'+pct+'" max="100"></progress>'+pct+' %</span>'+
      '<span>'+e(formatDate(p.deadline))+'</span><span>'+(lead?avatar(lead)+e(name(lead)):'—')+'</span>',
      'project',openProject(p),'overview-project-tile');
  }).join('');
  return '<section class="nb-projects"><h2>Laufende Projekte <small>'+projects.length+'</small></h2>'+
    (tiles?'<div class="nb-columns"><span>Projekt</span><span>Nummer</span><span>Status</span><span>Fortschritt</span><span>Deadline</span><span>Projektleitung</span></div>'+tiles:'<p>Keine laufenden Projekte.</p>')+'</section>';
}
function companyPage() {
  if(page==='journey')return journeyMarkup();
  if(page==='demoStart')return '<main class="company-content">'+demoChoices()+'</main>';
  if(page==='desk')return '<main class="company-content">'+stDesktop()+'</main>';
  if(page==='templates'||page==='catalog')return stCompany();
  if(page==='manageAgents'&&companyCan(current.data,actor,'gridbot')){
    const jobs=reportList()+budgetJobList(visibleProjects());
    return '<main class="company-content nb-admin">'+stAgentControl()+'<h3>Jobs</h3>'+(jobs||'<p class="muted">Noch keine Jobs. Öffne ein Projekt und beschreibe im Agentenchat, was regelmäßig geprüft werden soll.</p>')+'</main>';
  }
  if(page==='timebook')return '<main class="company-content nb-admin">'+(myTimer()?stBtn('timer',icon('clock')+' Timer öffnen　<span data-elapsed>'+elapsedTime(myTimer())+'</span>'):'')+
    companyProjectPicker('time','Zeit im Projekt erfassen')+'<h3>'+(financeAllowed()?'Projektübergreifende Buchungen':'Meine Buchungen')+'</h3>'+ledgerTable(null,true)+'</main>';
  if(page==='finance'&&financeAllowed())return '<main class="company-content nb-admin">'+
    b('Sätze und Freigaben','company-setting-tab','data-id="finance"','button nb-add')+
    '<h3>Projektbudgets</h3>'+table(['Projekt','Soll','Plan','Ist'],visibleProjects().map(p=>{
     const v=projectBudget(p);return [projectLink(p.id),money(v.target),v.planned==null?'—':money(v.planned),money(v.actual)];
    }))+'<h3>Buchungen</h3>'+ledgerTable(null)+'</main>';
  if(page==='bot')return agentPage();
  if(page==='files')return '<main class="company-content"><h1>Assets</h1>'+projectFilesMarkup()+'</main>';
  if(page==='account')return accountPage();
  if(page==='notifications')return notificationInbox();
  if(page==='settings')return companySettingsPage();
  if(page==='organizations'&&!orgCompany)return companyTiles();
  if(page==='organizations')return '<main class="company-content company-org org-full" aria-label="Organisationen">'+orgMarkup()+'</main>';
  if(page==='chat')return '<main class="company-content company-chat chat-panel" aria-label="Projektchat">'+chatContent(true)+'</main>';
  const title = companyNav.find(entry=>entry[0]===page)?.[2] || 'Übersicht';
  let body = '', headerAction = '';
  if (page === 'overview') {
    const runningProjects = visibleProjects().filter(p=>!p.closedAt);
    const attention = runningProjects.flatMap(p=>p.items.flatMap(i=>{
      if(i.archivedAt)return [];
      const missing=missingCompetencyTags(current.data,i).length>0;
      return projectAttention(i)?[[p,i,missing]]:[];
    }));
    body = '<h2>Braucht Aufmerksamkeit</h2>'+table(['Typ','Item','Projekt','Zuständig','Status'],attention.map(([p,i,missing])=>[e(typeNames[i.type]||i.type),b(e(i.title),'project-item','data-project="'+e(p.id)+'" data-id="'+e(i.id)+'"','text-button'),projectLink(p.id),personLink(i.responsible||i.assignee),i.flags?.includes('budget_overrun')?'Budget über Plan':missing?'Kompetenz prüfen':status(i)]))+'<h2>Gemeinsam genutzt</h2>'+table(['Organisation oder Workflow','Art'],[['Legal','Team'],...current.data.workflows.map(w=>[e(w.title),'Workflow'])]);
    return '<main class="company-content company-overview">'+companyOverviewHero(runningProjects)+body+'</main>';
  }
  if(page==='projects'){
    const rows=visibleProjects().map(p=>[entityLink(p.projectNumber,{projectId:p.id}),
      b(e(p.title),'project',openProject(p),'text-button'),p.method==='classic'?'Klassisch':'Agil',
      health(p),formatDate(p.deadline),
      !(p.modules||[]).some(m=>m.type!=='group')?'':'<select class="project-open-view" data-project-id="'+e(p.id)+'" aria-label="'+e(p.title+' öffnen in')+'">'+
        '<option value="" selected disabled>Öffnen in</option>'+
        [stFirst,...(p.modules||[])].filter(m=>m.type!=='group'&&(!studioViews.includes(m.type)||projectViews(p).includes(m.type))).map(m=>'<option value="'+e(m.id)+'">'+e(m.title)+'</option>').join('')+'</select>'
    ]);
    if(actor==='lea')headerAction=companyHeaderAdd('Projekt anlegen','new-project');
    if(rows.length>6)headerAction='<div class="ux-project-actions"><input type="search" aria-label="Projekte suchen" placeholder="Projekt suchen" id="ux-project-search">'+headerAction+'</div>';
    body='<div class="project-list">'+(rows.length?table(['Nummer','Projekt','Methode','Status','Zieldatum',''],rows):'<p class="muted">Keine sichtbaren Projekte.</p>')+'</div>';
  }
  if (page === 'resources') {
    if(companyCan(current.data,actor,'organizations'))headerAction=companyHeaderAdd('Mitarbeiter anlegen','resource-new');
    body=resourceTable().replace('<div class="cap-head">','<div class="cap-head">'+headerAction);headerAction='';
  }
  if(page==='workflows')return flowWorkspace();
  return '<main class="company-content">'+headerAction+body+'</main>';
}
let capacityDate='',capacityMode='week';
function planPeriod(){
  const anchor=capacityDate||current.data.asOf||scheduleToday();
  if(capacityMode==='week')return weekOf(anchor);
  const month=anchor.slice(0,7);
  return {from:month+'-01',through:scheduleDate(scheduleDay(moveMonth(month,1)+'-01')-1)};
}
function skillWarning(row){
  if(row.delta<=0)return row.delta===0?'Ausgeschöpft':hours(-row.delta)+' unverplant';
  const amount=row.extra==null?'':' / +'+euro(row.extra);
  return (row.limit?'+'+hours(row.delta):'Kein Budget / '+hours(row.forecast))+amount;
}
function skillPanel(p,compact=false){
  const report=skillForecast(current.data,p);
  if(!report)return '';
  const risks=report.rows.filter(r=>r.delta>0);
  if(compact&&!risks.length&&!report.gaps.length)return '';
  const link=item=>entityLink(item.title,{projectId:p.id,itemId:item.id});
  const entries=r=>r.entries.length?'<details data-skill="'+e(r.id)+'"><summary>'+e(r.title)+'</summary>'+r.entries.map(({item,personId,actual,open})=>
    '<p>'+link(item)+(personId?' / '+personLink(personId):'')+' / '+hours(actual+open)+'</p>').join('')+'</details>':e(r.title);
  const rows=compact?risks:report.rows;
  const gaps=report.gaps.map(g=>'<p>'+link(g.item)+' / '+e(g.reason)+(g.actual+g.open?' / '+hours(g.actual+g.open):'')+'</p>').join('');
  return '<section class="budget skill-report"><div class="inbox-clean">'+icon('calculator')+'<div><strong>'+
    (compact?projectLink(p.id)+' / ':'')+'Kompetenzbudget / V'+report.version+'</strong><p>Gesamtlaufzeit / Ist und Restaufwand aus Aufgaben und Arbeitspaketen</p></div>'+
    (risks.length?'<strong class="skill-risk">'+risks.length+' über Budget</strong>':'')+'</div>'+
    (rows.length?table(['Kompetenz','Freigegeben','Ist','Restaufwand','Prognose','Abweichung'],rows.map(r=>[
      entries(r),hours(r.limit),hours(r.actual),hours(r.open),hours(r.forecast),
      '<strong class="'+(r.delta>0?'skill-risk':'')+'">'+skillWarning(r)+'</strong>'])):'')+
    (gaps?'<details class="skill-gaps"><summary>Prognose unvollständig / '+report.gaps.length+(report.gaps.length===1?' Item':' Items')+' prüfen</summary>'+gaps+'</details>':'')+
    (risks.some(r=>r.extra!=null)?'<small class="muted">Mehrkosten zum freigegebenen internen Satz, vor Reserve. Freie Stunden anderer Kompetenzen bleiben getrennt.</small>':'')+'</section>';
}
function effortBudgetHint(p,item){
  const report=skillForecast(current.data,p);
  if(!report)return '';
  const gap=report.gaps.find(g=>g.item.id===item.id);
  const row=report.rows.find(r=>r.entries.some(x=>x.item.id===item.id));
  if(!row)return gap?'Budgetprüfung / '+e(gap.reason):'';
  return '<strong class="'+(row.delta>0?'skill-risk':'')+'">'+e(row.title)+' / '+hours(row.forecast)+' von '+hours(row.limit)+' / '+skillWarning(row)+'</strong>';
}
document.addEventListener('input',event=>{
  const form=event.target.form;
  if(form?.id!=='item-form'||!['estimateMinutes','remainingMinutes','tagId','assignee','status'].includes(event.target.name))return;
  const hint=form.querySelector('.effort-budget');
  if(!hint)return;
  const p=project(),item=p.items.find(i=>i.id===modal?.id);
  if(!item)return;
  const data=new FormData(form);
  const edited={...item,...effortPayload(form),status:data.get('status')||item.status};
  if(data.has('assignee'))edited[item.type==='task'?'assignee':'responsible']=data.get('assignee');
  if(form.elements.namedItem('tagId'))edited.tagIds=data.getAll('tagId');
  hint.innerHTML=effortBudgetHint({...p,items:p.items.map(i=>i===item?edited:i)},edited);
});

function capacityPanel(people){
  const period=planPeriod(),result=capacity(current.data,period);
  const rows=result.rows.filter(r=>people.includes(r.person));
  const detail=r=>personLink(r.person.id)+'<details><summary>Aufteilung</summary>'+
    r.details.map(d=>'<div>'+projectLink(d.project)+' / '+entityLink(current.data.projects.find(p=>p.id===d.project)?.items.find(i=>i.id===d.id)?.title||d.label,{projectId:d.project,itemId:d.id})+(d.package?' (Paketrest)':'')+' – '+hours(d.minutes)+'</div>').join('')+
    (r.over.length?'<p>Überlastet am '+r.over.map(formatDate).join(', ')+'</p>':'')+
    r.issues.map(i=>'<p>'+linkedText(i)+'</p>').join('')+(!r.details.length?'<p>Keine verteilten Stunden</p>':'')+'</details>';
  return '<section class="capacity"><div class="cap-head"><h2>Kapazitätsplanung</h2><div class="button-row">'+
    ['week','month'].map((m,i)=>b(i?'Monat':'Woche','cap-mode','data-id="'+m+'" aria-pressed="'+(m===capacityMode)+'"','button')).join('')+
    b(icon('chevron-left'),'cap-date','data-id="-1" aria-label="Zurück"','button')+'<input aria-label="Planungsdatum" type="date" id="cap-date" value="'+period.from+'">'+
    b(icon('right'),'cap-date','data-id="1" aria-label="Weiter"','button')+b('Stichtag','cap-date','data-id="0"','button')+'</div></div>'+
    '<div class="cap-scroll"><table><thead><tr>'+['Person','Abwesend','Verfügbar','Termine','Projektarbeit','Auslastung','Saldo'].map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(r=>'<tr><td>'+detail(r)+(r.issues.length?'<small>'+r.issues.length+' Planungslücken</small>':'')+'</td><td data-label="Abwesend">'+hours(r.perDay==null?null:r.away)+'</td><td data-label="Verfügbar">'+hours(r.available)+'</td><td data-label="Termine">'+hours(r.meeting)+'</td><td data-label="Projektarbeit">'+hours(r.work)+'</td><td data-label="Auslastung">'+
      (r.percent==null?'—':'<meter min="0" max="100" value="'+Math.min(r.percent,100)+'"></meter> '+r.percent+' %')+
      '</td><td data-label="Saldo" class="'+(r.free<0||r.over.length?'over':'')+'">'+hours(r.free)+(r.over.length?'<small>'+r.over.length+(r.over.length===1?' Tag':' Tage')+' überplant</small>':'')+(r.perDay==null?(companyCan(current.data,actor,'organizations')?b('Stunden eintragen','resource-edit','data-id="'+e(r.person.id)+'"','text-button'):'<small>Wochenstunden fehlen</small>'):r.issues.length?'<small>vorläufig</small>':'')+'</td></tr>').join('')+
    '</tbody></table></div>'+(result.unassigned.length?'<details><summary>'+result.unassigned.length+' ohne Zuständigkeit</summary>'+result.unassigned.map(l=>'<p>'+linkedText(l)+'</p>').join('')+'</details>':'')+
    '</section>';
}
function effortFields(item,editable=true){
  const create=!item;
  if(!create&&!['work_package','task'].includes(item.type))return '';
  const pack=item?.type==='work_package';
  const part=create?null:effortParts(project(),item);
  const field=(key,label)=>'<label>'+label+'<input name="'+key+'" type="number" step="any" min="0" max="100000" placeholder="'+(key==='remainingMinutes'&&part?.own!=null?hours(part.own)+' automatisch':key==='remainingMinutes'?'Automatisch':'—')+'" value="'+(item?.[key]==null?'':item[key]/60)+'"></label>';
  return '<fieldset class="effort" '+(editable?'':'disabled')+'><legend>Aufwand</legend><div>'+
    field('estimateMinutes',pack?'Grobplanung':'Schätzung')+(create?'':'<label>'+(pack?'Ist ohne Aufgaben':'Ist')+'<output>'+hours(item.actualMinutes||0)+'</output></label>'+field('remainingMinutes',pack?'Paketrest':'Rest'))+
    '<label>Einheit<select name="effortUnit"><option value="60">Stunden</option><option value="480">PT (8 h)</option></select></label></div>'+
    (create?'':'<p class="muted">'+(pack?'Aufgaben geschätzt '+hours(part.allocated)+' / Ist gesamt '+hours(part.actual)+' / Rest gesamt '+hours(part.open)+'<br>':'')+
    'Leeres Restfeld berechnet die Schätzung abzüglich '+(pack?'zugeteilter Aufgaben und eigener ':'')+'Ist-Stunden. Ein eingetragener Rest hat Vorrang.</p>')+
    (item&&budgetBase(project())?'<div class="effort-budget" aria-live="polite">'+effortBudgetHint(project(),item)+'</div>':'')+'</fieldset>';
}
function effortPayload(form){
  const box=form.querySelector('.effort');
  if(!box||box.disabled)return {};
  const unit=Number(box.querySelector('select').value);
  return Object.fromEntries([...box.querySelectorAll('input')].map(input=>[input.name,input.value===''?null:Math.round(input.valueAsNumber*unit)]));
}
document.addEventListener('input',event=>{
  const form=event.target.closest('#item-form');
  if(!form||!event.target.closest('.effort')||event.target.name==='effortUnit')return;
  const item=items().find(i=>i.id===modal?.id);
  if(!item)return;
  const part=effortParts(project(),{...item,...effortPayload(form)});
  form.elements.remainingMinutes.placeholder=part.own==null?'Automatisch':hours(part.own)+' automatisch';
  if(item.type==='work_package'){
    form.querySelector('.effort p').firstChild.textContent='Aufgaben geschätzt '+hours(part.allocated)+' / Ist gesamt '+hours(part.actual)+' / Rest gesamt '+hours(part.open);
  }
});
document.addEventListener('change',event=>{
  const field=event.target;
  if(field.id==='cap-date'&&field.value){capacityDate=field.value;render();}
  if(field.name==='effortUnit'){
    const box=field.closest('.effort');
    for(const input of box.querySelectorAll('input'))if(input.value)input.value=Number(input.value)*(Number(box.dataset.unit)||60)/Number(field.value);
    box.dataset.unit=field.value;
  }
});

function resourceTable() {
  const teams=project()?resourceGroups().find(([key])=>key===subTab)?.[3]:null;
  const people=teams?current.data.people.filter(p=>teams.includes(p.teamId)):current.data.people;
  const budgets=project()?skillPanel(project()):visibleProjects().filter(p=>!p.closedAt).map(p=>skillPanel(p,true)).join('');
  if(!people.length)return '<p>Keine Personen zugeordnet.</p>'+budgets;
  return capacityPanel(people)+budgets+'<div class="resource-cards">'+people.map(person=>{
    const team=current.data.teams.find(team=>team.id===person.teamId);
    const absences=current.data.absences.filter(a=>a.personId===person.id);
    return '<article class="resource-card">'+'<div class="resource-card-title">'+personAvatar(person.id)+'<strong>'+personLink(person.id)+'</strong>'+
      b('Profil','resource-profile','data-id="'+e(person.id)+'"','text-button')+'</div>'+
      '<small>'+e([person.company,team?.name].filter(Boolean).join(' / '))+'</small>'+
      '<span>'+e(person.email||'')+'</span><div class="resource-card-tags">'+tagPills(person,'competency')+'</div>'+
      (absences.length?'<small>Abwesenheit: '+e(absences.map(a=>formatDate(a.from)+' – '+formatDate(a.through)).join(', '))+'</small>':'')+
      resourceLoadMarkup(person,e)+'</article>';
  }).join('')+'</div>';
}
function charterItem() { return items().find(i=>i.type==='charter'); }
function charterGoal(charter) {
  return items().find(i=>i.id===charter.goalId)||items().find(i=>i.type==='project_goal'||i.type==='product_goal');
}
function charterGateways(charter) {
  const stakeholderId=items().find(i=>i.type==='stakeholders')?.id||charter.id;
  return '<div class="charter-gateways" role="group" aria-label="Projektgrundlagen">'+
    b(icon('stakeholders')+' Stakeholder','stakeholder-map','data-id="'+e(stakeholderId)+'"','gateway-button')+
    b(icon('budget')+' Budget','project-budget','data-id="'+e(charter.id)+'"','gateway-button')+'</div>';
}
function criterionLabel(criterion) {
  const unit=criterion.unit==='percent'?'%':criterion.unit||'';
  return [criterion.metric,criterion.target!=null?[criterion.target,unit].filter(value=>value!=='').join(' '):''].filter(Boolean).join(' / ');
}
function packageTasks(id) {
  const ids=new Set(project()?.links.filter(link=>link.source===id&&link.type==='contains').map(link=>link.target));
  return items().filter(item=>item.type==='task'&&ids.has(item.id));
}
function packageTasksDetail(item) {
  const tasks=packageTasks(item.id);
  return '<section class="detail-block"><div class="planning-head"><h3>Zugehörige Aufgaben</h3>'+
    (canCreateProjectItem(current.data,project(),actor)?b(bootstrapIcon('plus-lg'),'package-task-new','data-id="'+e(item.id)+'" aria-label="Aufgabe im Arbeitspaket anlegen" title="Aufgabe anlegen"','icon-button'):'')+
    '</div><p class="muted">'+tasks.filter(task=>task.status==='done').length+' von '+tasks.length+' erledigt</p>'+linkedTasks(tasks)+'</section>';
}
function linkedTasks(tasks) {
  return tasks.length?table(['Aufgabe','Status','Bearbeiter','Soll-Datum'],tasks.map(task=>[
    b(e(task.title),'item','data-id="'+e(task.id)+'"','text-button'),status(task),personLink(task.assignee),itemDateMarkup(task)
  ])):'<p class="muted">Keine Aufgaben zugeordnet.</p>';
}
function packageAssignee(item,display=name,empty='Nicht zugewiesen') {
  const people=new Set(packageTasks(item.id).map(task=>task.assignee).filter(Boolean));
  if(!people.size&&(item.assignee||item.responsible))return display(item.assignee||item.responsible);
  return people.size>1?'Verschiedene':people.size?display([...people][0]):empty;
}
function itemFields(i) {
  const who=(label,content)=>'<span class="field"><small>'+label+'</small><strong>'+content+'</strong></span>';
  if (i.type==='budget') {
    const totals=projectBudget(project());
    return field('Soll',money(totals.target))+field('Plan',totals.planned==null?'—':money(totals.planned))+field('Ist',money(totals.actual));
  }
  if (i.type==='charter') {
    const decision=i.approval?.decision;
    const label=decision==='approved'?'Freigegeben':!i.sponsorId?'Sponsor fehlt':decision==='changes_requested'?'Nacharbeit':'Zur Freigabe';
    return itemStatusField(i,label)+who('Projektleitung',personLink(i.projectLead))+field('Projekt-Deadline',formatDate(project()?.deadline||i.deadline));
  }
  if (i.type==='stakeholders') return itemStatusField(i)+who('Projektleitung',personLink(i.projectLead));
  if (projectAnchor(i)) return itemStatusField(i)+(i.successCriteria?.[0]?field('Erfolgskriterium',criterionLabel(i.successCriteria[0])):'');
  if (i.type==='approval') return itemStatusField(i,i.approval?.decision==='approved'?'Freigegeben':i.approval?.decision==='changes_requested'?'Nacharbeit':statusNames[i.status])+who('Freigabe durch',personLink(activeApprovalStep(current.data,i)?.personId||i.responsible));
  const assignee=i.type==='work_package'?packageAssignee(i,personLink,''):
    i.responsible||i.assignee?personLink(i.responsible||i.assignee):'';
  return itemStatusField(i)+(assignee?who('Bearbeiter',assignee):'')+(!itemDueDate(i)?'':
    '<span class="field item-date-field"><small>Soll-Datum</small><strong>'+e(formatDate(itemDueDate(i)))+'</strong>'+overdueTag(i)+'</span>');
}
function gridCardFields(i){
  if(projectAnchor(i)||['budget','stakeholders','approval'].includes(i.type)||project().closedAt)return itemFields(i);
  const assign=actor==='lea'||(i.type==='task'&&project().links.some(l=>l.type==='contains'&&l.target===i.id&&items().some(a=>a.id===l.source&&a.type==='work_package'&&a.responsible===actor&&!a.archivedAt)));
  if(!assign&&![i.assignee,i.responsible,i.projectLead].includes(actor))return itemFields(i);
  const owner=['work_package','milestone','deliverable'].includes(i.type);
  const person=owner?i.responsible:i.assignee;
  const label=owner?'Verantwortlich':'Bearbeiter';
  const date=itemDueDate(i)||'';
  const field=(title,text,control)=>'<label class="field grid-core"><small>'+title+'</small><strong>'+text+'</strong>'+control+'</label>';
  return itemStatusField(i)+
   field(label,person?e(name(person)):icon('plus-lg'),assign?'<select aria-label="'+label+'" name="assignee"><option value="">Nicht zugewiesen</option>'+projectPeople(current.data,project()).map(a=>'<option value="'+e(a.id)+'" '+(a.id===person?'selected':'')+'>'+e(a.name)+'</option>').join('')+'</select>':'')+
   field('Fällig',date?e(formatDate(date))+overdueTag(i):icon('plus-lg'),'<input type="date" name="dueOn" aria-label="Fällig" value="'+e(date)+'">');
}
document.addEventListener('change',async ev=>{
  const control=ev.target.closest('#canvas .grid-core :is(input,select)');
  if(!control||savingPosition)return;
  const node=control.closest('[data-node]');
  if(!node)return;
  const pid=projectId;
  savingPosition=true;
  const inputs=[...app.querySelectorAll('.grid-core :is(input,select)')];
  inputs.forEach(el=>el.disabled=true);
  try{
    const ok=await update({action:'edit_core',itemId:node.dataset.node,[control.name]:control.value},current.revision,false);
    if(projectId===pid){render();if(ok)notify('Gespeichert','success')}
  }finally{savingPosition=false;inputs.forEach(el=>el.disabled=false)}
});
function card(i, preview=false, nested=null) {
  const contents='<div class="card-title">'+icon(typeIcons[i.type])+'<strong title="'+e(i.title)+'">'+e(i.title)+'</strong><span class="card-chevron" aria-hidden="true">'+icon('down')+'</span></div><div class="card-meta">'+(preview?itemFields(i):gridCardFields(i))+'</div>';
  return '<article class="card'+(projectAnchor(i)?' anchor-card':'')+(i.status==='done'?' completed':'')+(i.type==='approval'?(i.approval?.decision==='approved'?' approval-card approved':' approval-card pending'):'')+'"><small class="card-type">'+e(typeNames[i.type])+'</small>'+
    (nested?'<div class="packet-frame">'+actionCard(contents,'item','data-id="'+e(i.id)+'"','card-button')+
      '<div class="packet-tasks" aria-label="Zugehörige Aufgaben">'+(nested.length?nested.map(task=>'<div class="packet-task-row">'+tutorialButton(task,true)+
        actionCard(icon(typeIcons[task.type])+'<strong>'+e(task.title)+'</strong><span>'+status(task)+' / '+personLink(task.assignee)+' / '+itemDateMarkup(task)+'</span>',
          'item','data-id="'+e(task.id)+'" data-embedded-task="'+e(task.id)+'"','packet-task')+'</div>').join(''):'<small>Aufgabe hierher ziehen</small>')+'</div></div>':
      preview?'<div class="card-button">'+contents+'</div>':actionCard(contents,'item','data-id="'+e(i.id)+'"','card-button'))+'</article>';
}
let canvasBacklogOpen=false, canvasBacklogDrag=null, canvasBacklogSaving=false;
const canvasBacklogTypes=['user_story','task','spike'];
let canvasBacklogType=canvasBacklogTypes[0], canvasBacklogTitle='';
function sprintRunningMark(sprint){
  return sprint?.status==='in_progress'?'<span class="sprint-running">Läuft</span>':'';
}
function visible(i) {
  if (['budget','stakeholders','charter','product_goal'].includes(i.type)) return false;
  if(project().method==='agile'){
    if(i.type==='epic')return true;
    if(layer===1)return ['project_goal','sprint','sprint_goal','increment'].includes(i.type);
    return !['epic','user_story','task','spike'].includes(i.type)||!!scrumSprintId(project(),i);
  }
  if (i.type==='work_package') return layer>=2;
  return true;
}
function canvas() {
  const p = project();
  const visibleItems = items().filter(i=>visible(i)&&!(i.type==='project_goal'&&i.title==='Projektziel festlegen'&&!i.description&&!i.successCriteria?.length&&!i.canvasPositions));
  const groups=new Map();
  if(layer>=2){
    if(p.method==='agile'){
      const stories=new Set(visibleItems.filter(item=>item.type==='user_story').map(item=>item.id));
      for(const task of visibleItems.filter(item=>item.type==='task')){
        const story=scrumParentStory(p,task);
        if(!stories.has(story?.id))continue;
        if(!groups.has(story.id))groups.set(story.id,[]);
        groups.get(story.id).push(task);
      }
    }else{
      for(const item of visibleItems.filter(item=>item.type==='work_package'))groups.set(item.id,packageTasks(item.id));
    }
  }
  const embedded=new Set([...groups.values()].flat().map(task=>task.id));
  const shown=visibleItems.filter(item=>!embedded.has(item.id)&&(p.method!=='agile'||item.type!=='sprint'));
  const canCreate=canCreateProjectItem(current.data,p,actor);
  // Keep the original classic slot indices for cards without a saved position.
  const layoutItems=p.items.filter(item=>p.method==='classic'?(item.type==='charter'||visible(item)):visible(item)&&!embedded.has(item.id));
  if(layer===2)layoutItems.sort((a,b)=>Number(a.type==='task')-Number(b.type==='task'));
  positions = new Map();
  cardBounds.clear();
  if (p.method==='classic') {
    const map = {crm:[52,291],portal:[52,449],logistics:[52,607],legal:[407,291],readiness:[407,607],mailing:[762,291],portal_release:[762,449],pilot:[762,607],goal:[762,773],copy:[407,382],design:[407,475]};
    for (const [index,i] of layoutItems.entries()) positions.set(i.id,map[i.id] || [52+355*(index%3), index<6?245+140*Math.floor(index/3):880+130*Math.floor((index-6)/3)]);
    if(layer===1) { const direct={legal:[52,291],readiness:[52,449],mailing:[407,291],portal_release:[407,449],pilot:[407,607],goal:[762,449]}; for(const [id,xy] of Object.entries(direct)) positions.set(id,xy); }
  } else {
    const sprintGroups=new Map();
    for(const item of layoutItems){
      const key=scrumSprintId(p,item);
      if(!sprintGroups.has(key))sprintGroups.set(key,[]);
      sprintGroups.get(key).push(item);
    }
    let top=75;
    for(const group of [...(sprintGroups.has(null)?[sprintGroups.get(null)]:[]),...[...sprintGroups].filter(([key])=>key).map(([,entries])=>entries)]){
      group.forEach((item,index)=>positions.set(item.id,[52+475*(index%3),top+(layer===3?220:160)*Math.floor(index/3)]));
      top+=(layer===3?220:160)*Math.ceil(group.length/3)+60;
    }
  }
  const visibleIds=new Set(visibleItems.map(item=>item.id));
  for(const id of positions.keys())if(!visibleIds.has(id))positions.delete(id);
  for (const i of visibleItems.filter(item=>!embedded.has(item.id))) {
    const saved=i.canvasPositions?.[layer]||(i.type==='task'?i.canvasPositions?.[3]:null);
    if(saved)positions.set(i.id,[saved.x,saved.y]);
  }
  if(p.method==='agile'){
    for(const [parent,tasks] of groups)for(const task of tasks)positions.set(task.id,positions.get(parent));
  }
  const lines=p.links.filter(l=>(p.method!=='agile'||l.type==='blocks')&&positions.has(l.source)&&positions.has(l.target)&&!(l.type==='contains'&&groups.get(l.source)?.some(task=>task.id===l.target))).map(l=>{
    const state=items().find(i=>i.id===l.source)?.status==='done'?'solid':'pending';
    const {d,x,y}=route(l.source,l.target);
    return '<g data-from="'+e(l.source)+'" data-to="'+e(l.target)+'" data-relation="'+e(l.type)+'"><path class="link-hit" d="'+d+'"/><path class="connector '+state+'" d="'+d+'"/><circle class="'+state+'" cx="'+x+'" cy="'+y+'" r="3"/></g>';
  }).join('');
  const first=canCreate&&!demoPreview&&!p.closedAt&&!canvasItemDraft&&!noteDraft&&!visibleItems.length&&!visibleNotes().length&&!p.frames?.length&&mode==='select';
  const empty=first?'<div class="ux-first-grid">'+b(icon('plus-lg')+(p.method==='classic'?' Erstes Arbeitspaket':' Erstes Epic'),'first-grid','','text-button')+
   '<small>Oder doppelklicke auf eine freie Stelle</small></div>':'';
  return empty+'<div class="canvas-scroll" id="canvas" tabindex="0" aria-label="Grid" title="Doppelklick auf freie Fläche zum Anlegen" data-mode="'+mode+'"><div class="canvas-grid">'+frameMarkup(p)+scrumFrameMarkup(p)+'<svg class="connections" width="1" height="1" aria-hidden="true">'+lines+'</svg><div class="link-ports"></div>'+shown.map(i=>{const [x,y]=positions.get(i.id);return '<div class="node" data-node="'+e(i.id)+'" style="left:'+x+'px;top:'+y+'px;width:'+canvasCardWidth(i)+'px">'+tutorialButton(i)+card(i,false,groups.get(i.id))+
    (canCreate?Object.entries({top:'oben',right:'rechts',bottom:'unten',left:'links'}).map(([side,label])=>
      b(bootstrapIcon('plus-lg'),'canvas-item-near','data-id="'+e(i.id)+'" data-side="'+side+'" aria-label="'+
        e('Nachfolger zu '+i.title+' '+label+' anlegen')+'" title="Verbundenes Item anlegen"','canvas-item-near canvas-item-near-'+side)).join(''):'')+
    '</div>';}).join('')+noteMarkup()+canvasItemDraftMarkup()+'</div><div id="canvas-cursors" aria-hidden="true"></div></div>';
}
function scrumFrameActions(sprint,editable){
  const canRunSprint=actor===charterItem()?.projectLead||companyRoleId(current.data,actor)==='admin';
  const round=(symbol,action,label)=>b(symbol==='kanban'||['sort-down','trash','magnet','magnet-fill'].includes(symbol)?bootstrapIcon(symbol):icon(symbol),action,'data-id="'+e(sprint.id)+'" aria-label="'+e(label)+'" title="'+e(label)+'"','frame-button scrum-frame-round');
  return '<div class="scrum-frame-actions" role="group" aria-label="Sprint-Aktionen">'+
    round('kanban','scrum-frame-kanban','Sprint-Kanban öffnen')+
    (editable?round('sort-down','scrum-frame-align','Items am Raster ausrichten')+round('pencil','scrum-frame-rename','Sprint umbenennen')+
      (canRunSprint?(sprint.status==='in_progress'?round('check','scrum-close','Sprint abschließen'):
        sprint.status==='done'?round('undo','scrum-reopen','Sprint wieder öffnen'):
        sprint.status==='todo'?round('arrow','scrum-start','Sprint starten'):''):''):'')+'</div>';
}
function scrumFrameMarkup(p){
  if(p.method!=='agile')return '';
  const editable=canCreateProjectItem(current.data,p,actor)||actor===charterItem()?.projectLead;
  return items().filter(item=>item.type==='sprint').map(sprint=>{
    const ids=items().filter(item=>positions.has(item.id)&&scrumSprintId(p,item)===sprint.id).map(item=>item.id);
    if(!ids.length)return '';
    const dates=[sprint.startsOn,sprint.dueOn||sprint.endsOn].filter(Boolean).map(formatDate).join(' – ');
    const goal=items().find(item=>item.id===sprint.sprintGoalId||item.type==='sprint_goal'&&item.sprintId===sprint.id);
    return '<div class="canvas-frame scrum-frame" data-scrum-frame="'+e(sprint.id)+'" aria-label="'+e(sprint.title)+'">'+tutorialButton(sprint)+'<span class="scrum-frame-header"'+(editable?' data-scrum-drag':'')+'>'+
      (editable?b(bootstrapIcon('grip-vertical'),'scrum-frame-grip','aria-label="Sprint-Rahmen verschieben" title="Sprint-Rahmen verschieben"','frame-button scrum-frame-grip'):'')+
      b(e(sprint.title),'item','data-id="'+e(sprint.id)+'"','text-button scrum-frame-title')+(dates?' <small>'+e(dates)+'</small>':'')+sprintRunningMark(sprint)+
      (goal?' <small>'+itemLink(goal)+'</small>':'')+'</span>'+scrumFrameActions(sprint,editable)+(editable?b(bootstrapIcon('arrows-angle-expand'),'scrum-frame-resize','aria-label="Sprint-Rahmen skalieren" title="Sprint-Rahmen skalieren"','frame-button scrum-frame-resize'):'')+'</div>';
  }).join('');
}
function paintScrumFrames(el){
  const frames=el.querySelectorAll('[data-scrum-frame]');
  if(!frames.length)return;
  const p=project(), grouped=new Map();
  for(const item of items()){
    const id=scrumSprintId(p,item);
    if(!id||!positions.has(item.id))continue;
    if(!grouped.has(id))grouped.set(id,[]);
    grouped.get(id).push(item);
  }
  for(const frame of frames){
    const members=grouped.get(frame.dataset.scrumFrame)||[];
    if(!members.length)continue;
    const cards=members.filter(item=>item.type!=='sprint');
    const boxes=(cards.length?cards:members).map(item=>{
      const [x,y]=positions.get(item.id);
      const bounds=cardBounds.get(item.id);
      return {x,y,right:x+canvasCardWidth(item),bottom:y+(bounds?.top||0)+(bounds?.height||100)};
    });
    const natural={x:Math.min(...boxes.map(box=>box.x))-16,y:Math.min(...boxes.map(box=>box.y))-36,
      right:Math.max(...boxes.map(box=>box.right))+16,bottom:Math.max(...boxes.map(box=>box.bottom))+16};
    const manual=members.find(item=>item.id===frame.dataset.scrumFrame)?.scrumFrameBounds?.[layer];
    const x=Math.min(natural.x,manual?.x??Infinity);
    const y=Math.min(natural.y,manual?.y??Infinity);
    const width=Math.max(natural.right,manual?manual.x+manual.width:-Infinity)-x;
    const height=Math.max(natural.bottom,manual?manual.y+manual.height:-Infinity)-y;
    Object.assign(frame.dataset,{minRight:String(natural.right),minBottom:String(natural.bottom)});
    frame.style.cssText=frameStyle({x,y,width,height});
    const anchor=positions.get(frame.dataset.scrumFrame);
    if(anchor)cardBounds.set(frame.dataset.scrumFrame,{frame:true,left:x-anchor[0],top:y-anchor[1],width,height});
  }
}
function scrumFrameDraft(frame){
  const el=frame.closest('#canvas'), id=frame.dataset.scrumFrame, p=project();
  const members=items().filter(item=>scrumSprintId(p,item)===id&&positions.has(item.id)&&
    (item.id===id||el.querySelector('[data-node="'+CSS.escape(item.id)+'"]')));
  const points=members.map(item=>({id:item.id,point:[...positions.get(item.id)]}));
  const backlog=items().find(item=>item.type==='sprint_backlog'&&(item.id===members.find(entry=>entry.id===id)?.sprintBacklogId||item.sprintId===id));
  const order=new Map((backlog?.orderedItemIds||scrumBacklog(p).map(item=>item.id)).map((itemId,index)=>[itemId,index]));
  const priority={sprint_goal:0,sprint_backlog:1,increment:3};
  const cards=members.filter(item=>item.id!==id).sort((a,b)=>
    (priority[a.type]??2)-(priority[b.type]??2)||(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity)).map(item=>{
      const bounds=cardBounds.get(item.id);
      return {id:item.id,width:canvasCardWidth(item),height:(bounds?.top||0)+(bounds?.height||100)};
    });
  const box=Object.fromEntries(['x','y','width','height'].map(key=>[key,parseFloat(frame.style[{x:'left',y:'top'}[key]||key])]));
  return {frame,el,id,points,cards,box,revision:current.revision,projectId,layer};
}
function packScrumFrame(cards,box){
  const inset=16, gap=18, header=44;
  const cell=Math.max(0,...cards.map(card=>card.width));
  const width=Math.max(240,cell+2*inset,box.width);
  const columns=Math.max(1,Math.floor((width-2*inset+gap)/(cell+gap)));
  const points=[];
  let y=box.y+header;
  for(let offset=0;offset<cards.length;offset+=columns){
    const row=cards.slice(offset,offset+columns);
    row.forEach((card,column)=>points.push({id:card.id,x:box.x+inset+column*(cell+gap),y}));
    y+=Math.max(...row.map(card=>card.height))+gap;
  }
  const height=Math.max(70,box.height,y-box.y+inset-(points.length?gap:0));
  return {box:{...box,width,height},points};
}
let scrumFrameGesture=null;
document.addEventListener('pointerdown',event=>{
  const handle=event.target.closest('.scrum-frame-grip,.scrum-frame-resize')||
    (!event.target.closest('button,.entity-link')&&event.target.closest('[data-scrum-drag]'));
  if(!handle||event.button!==0||scrumFrameGesture||savingPosition)return;
  scrumFrameGesture={...scrumFrameDraft(handle.closest('[data-scrum-frame]')),pointer:event.pointerId,x:event.clientX,y:event.clientY,
    resize:handle.classList.contains('scrum-frame-resize'),dx:0,dy:0};
  handle.setPointerCapture(event.pointerId);
  event.stopImmediatePropagation();
  event.preventDefault();
});
function applyScrumFrameGesture(gesture,dx,dy){
  const {frame,el,box,resize,points,cards}=gesture;
  if(resize){
    const packed=packScrumFrame(cards,{...box,width:box.width+dx,height:box.height+dy});
    gesture.next=packed.box;
    gesture.reflow=packed.points;
  }else{
    gesture.next={...box,x:box.x+dx,y:box.y+dy};
  }
  const moved=resize?gesture.reflow:points.map(({id,point})=>({id,x:point[0]+dx,y:point[1]+dy}));
  for(const {id,x,y} of moved){
    const node=el.querySelector('[data-node="'+CSS.escape(id)+'"]');
    positions.set(id,[x,y]);
    if(node){node.style.left=x+'px';node.style.top=y+'px';}
  }
  measureEmbeddedTasks(el);
  for(const note of visibleNotes()){
    const element=el.querySelector('[data-note="'+CSS.escape(note.id)+'"]');
    if(element)paintNote(element,notePoint(note));
  }
  frame.style.cssText=frameStyle(gesture.next);
  const anchor=positions.get(gesture.id);
  if(anchor)cardBounds.set(gesture.id,{frame:true,left:gesture.next.x-anchor[0],top:gesture.next.y-anchor[1],width:gesture.next.width,height:gesture.next.height});
  repaintConnections(el);
}
document.addEventListener('pointermove',event=>{
  const g=scrumFrameGesture;
  if(!g||g.pointer!==event.pointerId)return;
  g.dx=Math.round((event.clientX-g.x)/camera().zoom);
  g.dy=Math.round((event.clientY-g.y)/camera().zoom);
  if(!g.next&&Math.hypot(event.clientX-g.x,event.clientY-g.y)<5)return;
  if(!g.resize){
    g.frame.classList.add('scrum-frame-moving');
    if(canCreateProjectItem(current.data,project(),actor))showCanvasTrash(event);
  }
  applyScrumFrameGesture(g,g.dx,g.dy);
});
async function endScrumFrameGesture(event){
  const g=scrumFrameGesture;
  if(!g||g.pointer!==event.pointerId)return;
  scrumFrameGesture=null;
  const sameCanvas=g.projectId===projectId&&g.layer===layer;
  const toTrash=sameCanvas&&g.next&&!g.resize&&event.type==='pointerup'&&
    canCreateProjectItem(current.data,project(),actor)&&showCanvasTrash(event);
  hideCanvasTrash();
  if(!sameCanvas||!g.next)return;
  skipClick=true;
  setTimeout(()=>{skipClick=false;},0);
  if(toTrash){
    if(!await archiveCanvasItem(g.id,true)&&g.projectId===projectId)render();
    return;
  }
  if(event.type==='pointercancel'||(!g.dx&&!g.dy)){
    render();
    return;
  }
  const box=Object.fromEntries(Object.entries(g.next).map(([key,value])=>[key,Math.round(value)]));
  const command={action:g.resize?'scrum_frame_resize':'scrum_frame_move',itemId:g.id,layer,box};
  if(g.resize)command.points=g.reflow.map(({id,x,y})=>({id,x:Math.round(x),y:Math.round(y)}));
  else{
    command.dx=g.dx;command.dy=g.dy;
    command.points=g.points.map(({id,point})=>({id,x:Math.round(point[0]+g.dx),y:Math.round(point[1]+g.dy)}));
  }
  savingPosition=true;
  await update(command,g.revision,false);
  savingPosition=false;
  if(g.projectId===projectId)render();
}
document.addEventListener('pointerup',endScrumFrameGesture);
document.addEventListener('pointercancel',endScrumFrameGesture);
function canvasBacklogMarkup(){
  if(!canvasBacklogOpen||project().method!=='agile'||!stModules().some(m=>m.type==='Backlog'))return '';
  const p=project(), backlog=scrumBacklog(p).filter(item=>!scrumSprintId(p,item)&&stMatch(item));
  const sprints=items().filter(item=>item.type==='sprint'&&item.status!=='done');
  const canCreate=canCreateProjectItem(current.data,p,actor);
  const canPlan=canCreate||charterItem()?.projectLead===actor;
  const quick=canCreate?'<form id="canvas-backlog-quick" class="canvas-backlog-quick">'+
    '<label><span class="sr-only">Item-Typ</span><select name="type">'+canvasBacklogTypes.map(type=>'<option value="'+type+'" '+(type===canvasBacklogType?'selected':'')+'>'+e(typeNames[type])+'</option>').join('')+
    '</select></label><div><label><span class="sr-only">Titel des neuen Backlog-Items</span><input name="title" maxlength="180" required placeholder="Titel eingeben, Enter zum Speichern" value="'+e(canvasBacklogTitle)+'"></label>'+
    '<button class="tool" aria-label="Item anlegen" title="Item anlegen">'+bootstrapIcon('plus-lg')+'</button></div>'+
    b('Mit Details anlegen','canvas-backlog-detail','','text-button')+'</form>':'';
  return '<aside class="canvas-backlog" id="canvas-backlog" aria-label="Ungeplanter Backlog"><header><h2>Backlog <small>'+backlog.length+'</small></h2>'+
    b(icon('closeX'),'canvas-backlog-toggle','aria-label="Backlog schließen"','tool')+'</header>'+quick+(canCreate?'':'<p class="canvas-backlog-access muted">'+
      (canPlan?'Du kannst Items einplanen. Zum Anlegen fehlt dir die Berechtigung.':'Du kannst den Backlog ansehen. Zum Anlegen und Einplanen fehlt dir die Berechtigung.')+'</p>')+'<div class="canvas-backlog-list">'+
    (backlog.length?backlog.map(item=>'<article data-canvas-backlog-item="'+e(item.id)+'" '+(canPlan&&sprints.length?'draggable="true"':'')+'>'+
      '<small>'+icon(typeIcons[item.type])+e(typeNames[item.type])+(canPlan&&sprints.length?'<span class="canvas-backlog-grip" title="In Sprint-Rahmen ziehen" aria-hidden="true">'+bootstrapIcon('grip-vertical')+'</span>':'')+'</small>'+b(e(item.title),'item','data-id="'+e(item.id)+'"','text-button')+
      '<div>'+status(item)+overdueTag(item)+(canPlan&&sprints.length?'<select class="canvas-backlog-sprint" data-id="'+e(item.id)+'" aria-label="'+
        e('Sprint für '+item.title)+'"><option value="">In Sprint</option>'+sprints.map(sprint=>'<option value="'+e(sprint.id)+'">'+e(sprint.title)+'</option>').join('')+
        '</select>':'')+'</div></article>').join(''):'<p class="muted">Keine ungeplanten Items.</p>')+'</div></aside>';
}
async function assignCanvasBacklog(item,sprintId,revision,point=null){
  if(canvasBacklogSaving)return;
  canvasBacklogSaving=true;
  const before=projectId, targetLayer=Math.max(layer,item.type==='task'?3:2), currentCamera={...camera()};
  const command={action:'scrum_plan',itemId:item.id,sprintId};
  if(point)command.canvasPosition={layer:targetLayer,x:Math.round(canvasCoordinate(point.x)),y:Math.round(canvasCoordinate(point.y))};
  const saved=await update(command,revision,false);
  canvasBacklogSaving=false;
  if(!saved||projectId!==before)return;
  if(section==='project'&&view==='Canvas'&&targetLayer!==layer){cameras.set(projectId+':'+targetLayer,currentCamera);layer=targetLayer;}
  render();
  notify('Item wurde dem Sprint zugeordnet.','success');
}
function canvasSprintDrop(event){
  const el=document.elementFromPoint(event.clientX,event.clientY)?.closest('#canvas');
  if(!canvasBacklogDrag||!el||canvasBacklogDrag.projectId!==projectId)return null;
  const openSprints=new Set(items().filter(item=>item.type==='sprint'&&item.status!=='done').map(item=>item.id));
  const matches=[...el.querySelectorAll('[data-scrum-frame]')].filter(frame=>openSprints.has(frame.dataset.scrumFrame)).map(frame=>
    ({frame,rect:frame.getBoundingClientRect()})).filter(({rect})=>event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom);
  return matches.sort((a,b)=>a.rect.width*a.rect.height-b.rect.width*b.rect.height)[0]||null;
}
function clearCanvasBacklogDrop(){
  app.querySelector('.scrum-frame-drop')?.classList.remove('scrum-frame-drop');
}
document.addEventListener('dragstart',event=>{
  const card=event.target.closest('[data-canvas-backlog-item][draggable="true"]');
  if(!card||event.target.closest('select'))return;
  canvasBacklogDrag={id:card.dataset.canvasBacklogItem,projectId,revision:current.revision};
  event.dataTransfer.setDragImage?.(card,22,18);
  event.dataTransfer.setData('text/plain',canvasBacklogDrag.id);
  event.dataTransfer.effectAllowed='move';
});
document.addEventListener('dragover',event=>{
  if(!canvasBacklogDrag)return;
  const target=canvasSprintDrop(event);
  clearCanvasBacklogDrop();
  if(!target)return;
  event.preventDefault();
  event.dataTransfer.dropEffect='move';
  target.frame.classList.add('scrum-frame-drop');
});
function dropCanvasBacklog(event){
  if(!canvasBacklogDrag)return;
  const target=canvasSprintDrop(event);
  const {id,revision}=canvasBacklogDrag;
  canvasBacklogDrag=null;
  clearCanvasBacklogDrop();
  if(!target)return;
  event.preventDefault();
  const item=items().find(entry=>entry.id===id);
  if(!item)return;
  const el=target.frame.closest('#canvas'), zoom=camera().zoom;
  const x=Math.max(target.rect.left+16*zoom,Math.min(event.clientX-12*zoom,target.rect.right-(canvasCardWidth(item)+16)*zoom));
  const y=Math.max(target.rect.top+36*zoom,Math.min(event.clientY-14*zoom,target.rect.bottom-100*zoom));
  assignCanvasBacklog(item,target.frame.dataset.scrumFrame,revision,pointInWorld(el,x,y));
}
document.addEventListener('drop',dropCanvasBacklog);
document.addEventListener('dragend',()=>{
  if(!canvasBacklogDrag)return;
  canvasBacklogDrag=null;
  clearCanvasBacklogDrop();
});
document.addEventListener('pointerdown',event=>{
  const grip=event.target.closest('.canvas-backlog-grip');
  if(!grip||event.button!==0||canvasBacklogDrag||canvasBacklogSaving)return;
  const card=grip.closest('[data-canvas-backlog-item]');
  canvasBacklogDrag={id:card.dataset.canvasBacklogItem,projectId,revision:current.revision,
    pointer:event.pointerId,card,x:event.clientX,y:event.clientY};
  grip.setPointerCapture(event.pointerId);
  event.preventDefault();
});
document.addEventListener('pointermove',event=>{
  const drag=canvasBacklogDrag;
  if(!drag||drag.pointer!==event.pointerId)return;
  if(!drag.preview){
    if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5)return;
    const preview=drag.card.cloneNode(true);
    preview.classList.add('canvas-backlog-preview');
    preview.inert=true;
    preview.setAttribute('aria-hidden','true');
    document.body.append(preview);
    drag.preview=preview;
  }
  drag.preview.style.transform='translate3d('+(event.clientX+12)+'px,'+(event.clientY+12)+'px,0)';
  const target=canvasSprintDrop(event);
  clearCanvasBacklogDrop();
  target?.frame.classList.add('scrum-frame-drop');
});
function finishCanvasBacklogPointer(event){
  const drag=canvasBacklogDrag;
  if(!drag||drag.pointer!==event.pointerId)return;
  drag.preview?.remove();
  if(drag.preview&&event.type==='pointerup')dropCanvasBacklog(event);
  else{
    canvasBacklogDrag=null;
    clearCanvasBacklogDrop();
  }
}
document.addEventListener('pointerup',finishCanvasBacklogPointer);
document.addEventListener('pointercancel',finishCanvasBacklogPointer);
function visibleNotes() {
  if(notesHidden())return [];
  return (project()?.canvasNotes||[]).filter(note=>note.layer===layer&&(!note.anchorId||positions.has(note.anchorId)));
}
function notePoint(note) {
  const [x,y]=positions.get(note.anchorId)||[0,0];
  return {x:x+note.x,y:y+note.y};
}
function noteMarkup() {
  const draft=noteDraft?.projectId===projectId&&noteDraft?.layer===layer?noteDraft:null;
  const list=[...visibleNotes()];
  if(draft&&!draft.id)list.push(draft);
  return list.map(note=>{
    const editing=draft&&(draft===note||draft.id===note.id);
    const {x,y}=notePoint(note);
    const anchor=items().find(item=>item.id===note.anchorId);
    const author=current.data.people.find(person=>person.id===note.authorId)?.name||'Unbekannt';
    const deletable=note.id&&(note.authorId===actor||actor==='lea'||project().items.find(item=>item.type==='charter')?.projectLead===actor);
    const heading='<span class="sticky-head">'+(anchor?icon('pin'):bootstrapIcon('sticky'))+'<span>'+(anchor?itemLink(anchor):'Sticky Note')+'</span></span>';
    return '<aside class="sticky-note" data-note="'+e(note.id||'draft')+'" style="left:'+x+'px;top:'+y+'px">'+
      (editing?'<form id="inline-note" class="sticky-button"><label class="sr-only" for="inline-note-text">Notiz</label><textarea id="inline-note-text" name="text" maxlength="1000" required>'+e(draft.text||'')+
        '</textarea><div class="sticky-actions"><button type="submit" class="text-button">Speichern</button>'+b('Abbrechen','note-cancel','','text-button')+'</div></form>':
        actionCard(heading+'<span class="sticky-text">'+linkedText(note.text)+'</span><span class="sticky-author" title="'+e('Erstellt von '+author)+'">'+entityLink(author,{personId:note.authorId})+'</span>',
          'note-edit','data-id="'+e(note.id)+'" aria-label="'+e('Notiz bearbeiten: '+note.text)+'"','sticky-button'))+
      (deletable?b(bootstrapIcon('trash'),'note-delete','data-id="'+e(note.id)+'" title="Notiz löschen" aria-label="Notiz löschen"','sticky-trash'):'')+'</aside>';
  }).join('');
}
function paintNote(el,point) {
  el.style.left=point.x+'px';
  el.style.top=point.y+'px';
}
function noteEditor(el,clientX,clientY,existing=null) {
  const hit=existing?null:document.elementFromPoint(clientX,clientY)?.closest('[data-node]');
  const anchorId=existing?.anchorId||hit?.dataset.node||null;
  const point=pointInWorld(el,clientX,clientY);
  const anchorBox=cardBounds.get(anchorId);
  const siblings=(project().canvasNotes||[]).filter(note=>note.anchorId===anchorId&&note.layer===layer).length;
  noteDraft={projectId,layer,authorId:actor,anchorId,revision:current.revision,
    ...(existing||{x:Math.round(anchorId?(anchorBox?.width||302)+18:point.x),
      y:Math.round(anchorId?(anchorBox?.top||16)+siblings*(noteHeight+8):point.y),text:''})};
  mode='select';
  render();
  document.querySelector('#inline-note-text')?.focus();
}
async function moveNote(el,note,origin,point) {
  const delta={x:Math.round(point.x-origin.x),y:Math.round(point.y-origin.y)};
  if(!delta.x&&!delta.y){paintNote(el,origin);return;}
  paintNote(el,{x:origin.x+delta.x,y:origin.y+delta.y});
  savingPosition=true;
  const ok=await update({action:'note_move',noteId:note.id,x:note.x+delta.x,y:note.y+delta.y},current.revision,false);
  savingPosition=false;
  if(!ok)paintNote(el,origin);
}
function frameStyle({x,y,width,height}) {
  return 'left:'+x+'px;top:'+y+'px;width:'+width+'px;height:'+height+'px';
}
function frameMarkup(p) {
  return (p.frames||[]).filter(f=>f.layer===layer&&f.itemIds.some(id=>positions.has(id))).map(f=>
    '<section class="canvas-frame" data-frame="'+e(f.id)+'" style="'+frameStyle(f)+'" aria-label="'+e(f.title)+'">'+
    '<div class="frame-bar"><button type="button" class="frame-grip" title="Gruppe ziehen oder mit Alt und Pfeiltasten verschieben" aria-label="'+e(f.title)+' verschieben"><span aria-hidden="true">'+bootstrapIcon('grip-vertical')+'</span> '+e(f.title)+'</button>'+
    '<small>'+f.itemIds.length+' Items</small>'+b(icon('pencil'),'frame-rename','data-id="'+e(f.id)+'" aria-label="Gruppe umbenennen" title="Gruppe umbenennen"','frame-button')+
    (actor==='lea'?b('Als Workflow speichern','frame-save','data-id="'+e(f.id)+'"','frame-button'):'')+
    b(icon('closeX'),'frame-remove','data-id="'+e(f.id)+'" aria-label="Rahmen auflösen" title="Rahmen auflösen"','frame-button')+'</div>'+
    b(bootstrapIcon('arrows-angle-expand'),'frame-resize','aria-label="Rahmen skalieren" title="Rahmen skalieren"','frame-button frame-resize')+'</section>'
  ).join('');
}
function frameById(id) { return project()?.frames?.find(frame=>frame.id===id); }
function pointInWorld(el,clientX,clientY) {
  const box=el.getBoundingClientRect(),c=camera();
  return {x:(clientX-box.left-c.x)/c.zoom,y:(clientY-box.top-c.y)/c.zoom};
}
function boxBetween(a,b) {
  return {x:Math.floor(Math.min(a.x,b.x)),y:Math.floor(Math.min(a.y,b.y)),width:Math.ceil(Math.abs(a.x-b.x)),height:Math.ceil(Math.abs(a.y-b.y))};
}
function membersIn(el,box) {
  return [...el.querySelectorAll('[data-node]')].flatMap(node=>{
    const [x,y]=positions.get(node.dataset.node);
    return x>=box.x&&y>=box.y&&x+node.offsetWidth<=box.x+box.width+1&&y+node.offsetHeight<=box.y+box.height+1?[{id:node.dataset.node,x:Math.round(x),y:Math.round(y)}]:[];
  });
}
function frameElements(el,frame) {
  return [...el.querySelectorAll('[data-node]')].filter(node=>frame.itemIds.includes(node.dataset.node)).map(node=>({node,origin:[...positions.get(node.dataset.node)]}));
}
function translateFrame(draft,dx,dy) {
  draft.frameEl.style.left=draft.frame.x+dx+'px';
  draft.frameEl.style.top=draft.frame.y+dy+'px';
  for(const {node,origin:[x,y]} of draft.members)place(node,[x+dx,y+dy]);
}
async function commitFrame(draft,dx,dy) {
  const x=Math.round(canvasCoordinate(draft.frame.x+dx)),y=Math.round(canvasCoordinate(draft.frame.y+dy));
  translateFrame(draft,x-draft.frame.x,y-draft.frame.y);
  if(x===draft.frame.x&&y===draft.frame.y)return;
  savingPosition=true;
  const ok=await update({action:'frame_move',frameId:draft.frame.id,x,y},current.revision,false);
  savingPosition=false;
  if(!ok)translateFrame(draft,0,0);
}
function frameDraft(el,frameEl) {
  const frame=frameById(frameEl.dataset.frame);
  return {frameEl,frame,members:frameElements(el,frame)};
}
function resizeCanvasFrame(gesture,dx,dy){
  const {frame,members}=gesture;
  const minWidth=Math.max(80,...members.map(({node,origin})=>origin[0]+node.offsetWidth-frame.x));
  const minHeight=Math.max(60,...members.map(({node,origin})=>origin[1]+node.offsetHeight-frame.y));
  const box={width:Math.max(minWidth,Math.round(frame.width+dx)),height:Math.max(minHeight,Math.round(frame.height+dy))};
  gesture.frameEl.style.width=box.width+'px';
  gesture.frameEl.style.height=box.height+'px';
  return box;
}
async function commitCanvasFrameSize(gesture,box){
  if(!box||box.width===gesture.frame.width&&box.height===gesture.frame.height)return;
  savingPosition=true;
  const ok=await update({action:'frame_resize',frameId:gesture.frame.id,...box},gesture.revision,false);
  savingPosition=false;
  if(!ok){
    gesture.frameEl.style.width=gesture.frame.width+'px';
    gesture.frameEl.style.height=gesture.frame.height+'px';
  }
}
async function createFrame(el,box) {
  const points=membersIn(el,box);
  if(points.length<2){notify('Ziehe den Rahmen vollständig um mindestens zwei Karten.');return;}
  if(await update({action:'frame_create',layer,box,points})) {
    setMode('select');
    notify('Gruppe erstellt.');
  }
}
function workflowPreview(workflow) {
  const template=workflowTemplate(current.data,workflow);
  if(!template?.items.length)return '<p class="muted">Dieser Workflow enthält keine Items.</p>';
  const entries=template.items;
  const left=Math.min(0,...entries.map(item=>item.x))-24;
  const top=Math.min(0,...entries.map(item=>item.y))-33;
  const width=Math.max(template.width,...entries.map(item=>item.x+canvasCardWidth(item)+24))-left;
  const height=Math.max(template.height,...entries.map(item=>item.y+132))-top;
  const ids=new Set(entries.map(item=>item.id));
  const links=template.links.filter(link=>ids.has(link.source)&&ids.has(link.target));
  return '<div class="workflow-preview-window" data-width="'+width+'" data-height="'+height+'" tabindex="0" role="region" aria-label="Workflow-Editor">'+
    '<div class="workflow-preview-space"><div class="canvas-grid workflow-preview-grid">'+
    '<div class="canvas-frame" style="left:'+(-left)+'px;top:'+(-top)+'px;width:'+template.width+'px;height:'+template.height+'px"><div class="frame-bar"><span class="frame-grip">'+e(workflow.title)+'</span></div></div>'+
    '<svg class="connections" width="1" height="1" aria-hidden="true">'+links.map(link=>'<g data-from="'+e(link.source)+'" data-to="'+e(link.target)+'"><path class="connector pending"/><circle class="pending" r="3"/></g>').join('')+'</svg>'+
    entries.map(entry=>{
      const item={...entry.props,id:entry.id,type:entry.type,title:entry.title,status:'todo'};
      const style='left:'+(entry.x-left)+'px;top:'+(entry.y-top)+'px;width:'+canvasCardWidth(item)+'px';
      return '<div class="node" data-preview-node="'+e(entry.id)+'" style="'+style+'">'+card(item,true)+'</div>';
    }).join('')+'</div></div></div><div class="workflow-preview-zoom" aria-label="Zoom der Workflow-Vorschau">'+
    b(bootstrapIcon('dash-lg'),'workflow-zoom-out','aria-label="Workflow-Vorschau verkleinern"','tool')+'<output class="workflow-preview-readout"></output>'+
    b(bootstrapIcon('plus-lg'),'workflow-zoom-in','aria-label="Workflow-Vorschau vergrößern"','tool')+b('Einpassen','workflow-zoom-fit','','tool')+'</div>';
}
function paintWorkflowPreview(zoom) {
  const viewport=(dialog.open?dialog:app).querySelector('.workflow-preview-window');
  if(!viewport||!viewport.clientWidth)return;
  const {width,height}=viewport.dataset;
  const scale=zoom??Math.min(1,viewport.clientWidth/width,viewport.clientHeight/height);
  const grid=viewport.querySelector('.workflow-preview-grid');
  const space=viewport.querySelector('.workflow-preview-space');
  viewport.dataset.zoom=scale;
  Object.assign(space.style,{width:width*scale+'px',height:height*scale+'px',backgroundSize:18*scale+'px '+18*scale+'px'});
  grid.style.transform='scale('+scale+')';
  const base=grid.getBoundingClientRect();
  const boxes=new Map([...grid.querySelectorAll('[data-preview-node]')].map(node=>{
    const rect=node.querySelector('.card-button').getBoundingClientRect();
    return [node.dataset.previewNode,{x:(rect.left-base.left)/scale,y:(rect.top-base.top)/scale,width:rect.width/scale,height:rect.height/scale}];
  }));
  for(const link of grid.querySelectorAll('.connections g')){
    const points=connectorRoute(boxes.get(link.dataset.from),boxes.get(link.dataset.to));
    link.firstElementChild.setAttribute('d',points.map(([x,y],index)=>(index?'L':'M')+x+' '+y).join(' '));
    link.lastElementChild.setAttribute('cx',points.at(-1)[0]);
    link.lastElementChild.setAttribute('cy',points.at(-1)[1]);
  }
  viewport.parentElement.querySelector('.workflow-preview-readout').textContent=Math.round(scale*100)+' %';
}
function workflowEditor(id,slot=null) {
  if(!companyCan(current.data,actor,'workflows'))return;
  const workflow=current.data.workflows.find(entry=>entry.id===id);
  if(id&&!workflow)return;
  const template=workflow&&workflowTemplate(current.data,workflow);
  const fromPicker=!slot&&(modal?.kind==='workflow-picker'||Boolean(modal?.fromPicker));
  const markup='<div class="workflow-builder">'+
    '<div class="workflow-builder-bar"><label>Workflow-Name<input name="workflow-title" maxlength="120" required></label>'+
    '<label>Methode<select name="workflow-method"></select></label><div class="button-row">'+
    (!workflow&&current.data.projects.length?b('Aus Projekt übernehmen','workflow-import','','button'):'')+
    (slot&&workflow?'<small>v'+e(workflow.version)+'</small>':b('Zurück','workflow-return','','button'))+'<button class="button primary" type="button" data-builder="save">Workflow speichern</button></div></div>'+
    '<div class="workflow-builder-space"><div class="workflow-builder-camera canvas-scroll" tabindex="0" aria-label="Workflow-Editor" data-mode="select">'+
    '<div class="canvas-grid"></div><div class="workflow-builder-marquee" hidden></div></div>'+
    '<p class="workflow-builder-empty muted">Füge über das Plus dein erstes Item hinzu.</p>'+
    '<p class="workflow-builder-hint" role="status"></p><div class="canvas-tools canvas-bottom" role="toolbar" aria-label="Workflow-Werkzeuge"></div>'+
    '<div class="canvas-zoom" role="group" aria-label="Zoom im Workflow-Editor"></div><div class="workflow-builder-trash" hidden aria-hidden="true">'+bootstrapIcon('trash')+'</div><div class="workflow-builder-picker" hidden></div>'+
    '<form class="workflow-builder-inspector" hidden><div class="workflow-inspector-head"><h3></h3>'+
    '<button type="button" class="icon-button" data-builder="inspect-close" aria-label="Kartendetails schließen">'+icon('closeX')+'</button></div>'+
    '<label>Titel<input name="itemTitle" maxlength="180" required></label><label>Beschreibung<textarea name="description" rows="4" maxlength="10000"></textarea></label>'+
    '<button type="submit" class="button">Karte übernehmen</button></form></div></div>';
  if(slot)slot.innerHTML=markup;
  else {
    modal={kind:'workflow-editor',id,fromPicker};
    showModal(workflow?'Workflow bearbeiten':'Workflow anlegen',markup,true);
  }
  mountWorkflowBuilder((slot||dialog).querySelector('.workflow-builder'),{
    workflow:{...workflow, method:workflow?.method||project()?.method||'classic'},template,
    existing:Boolean(workflow),methods:[['classic','Classic'],['agile','Agile']],
    typeNames,typeIcons,card,icon,escape:e,
    save:async draft=>{
      const ids=new Set(current.data.workflows.map(entry=>entry.id));
      if(await update({action:'workflow_builder_save',workflowId:id,version:workflow?.version,...draft},current.revision,false)){
        returnToWorkflows(id||current.data.workflows.find(entry=>!ids.has(entry.id))?.id,fromPicker);
        notify('Workflow gespeichert.','success');
      }
    }
  });
}
function workflowSourceItems(source) {
  return source?.items.filter(item=>!['budget','stakeholders'].includes(item.type)).map(item=>
    '<label class="check"><input type="checkbox" name="item" value="'+e(item.id)+'"><span>'+e(item.title)+' <small class="muted">'+e(typeNames[item.type])+'</small></span></label>').join('')||
    '<p class="muted">Dieses Projekt enthält keine Items.</p>';
}
function newWorkflowDialog() {
  const fromPicker=modal?.kind==='workflow-picker'||Boolean(modal?.fromPicker);
  const sources=current.data.projects.filter(entry=>!fromPicker||entry.method===project().method);
  const source=project()||sources[0];
  if(!source)return notify('Lege zuerst ein Projekt mit den gewünschten Items an.');
  modal={kind:'workflow-new',fromPicker};
  showModal('Neuer Workflow','<form id="workflow-form" class="panel-body"><label>Workflow-Name<input name="title" maxlength="120" required autofocus></label>'+
    '<label>Quellprojekt<select name="sourceProjectId">'+sources.map(entry=>'<option value="'+e(entry.id)+'" '+(entry===source?'selected':'')+'>'+e(entry.title)+'</option>').join('')+'</select></label>'+
    '<fieldset><legend>Items übernehmen</legend><div class="workflow-source-items">'+workflowSourceItems(source)+'</div></fieldset>'+
    '<label class="check"><input type="checkbox" name="checklists" checked>Checklisten übernehmen</label>'+
    '<label class="check"><input type="checkbox" name="assignees">Verantwortliche übernehmen</label>'+
    '<div class="button-row">'+b('Zurück','workflow-return','','button')+'<button class="button primary">Workflow erstellen</button></div></form>',true);
}
function returnToWorkflows(selectedId,fromPicker=modal?.fromPicker) {
  flowMode='view';
  if(!project()){
    if(selectedId)companyWorkflowId=selectedId;
    closeModal();
    render();
  }else if(fromPicker)workflowPicker(selectedId);
  else openSection('workflows',selectedId);
}
function workflowBrowser(workflows,selectedId,insert=false) {
  const create=project()&&companyCan(current.data,actor,'workflows')?'<div class="page-action">'+b(bootstrapIcon('plus-lg')+' Neuer Workflow','workflow-new','','button primary')+'</div>':'';
  if(!workflows.length)return create+'<p>Es sind noch keine Workflows gespeichert.</p>';
  const workflow=workflows.find(entry=>entry.id===selectedId)||workflows[0];
  return create+'<div class="workflow-browser"><div><h3>Gespeicherte Workflows</h3>'+
    table(['Workflow','Methode','Version'],workflows.map(entry=>[b(e(entry.title),'workflow-preview',
      'data-id="'+e(entry.id)+'" aria-pressed="'+(entry.id===workflow.id)+'"','text-button workflow-choice'),entry.method==='classic'?'Classic':'Agile','v'+entry.version]))+
    '</div><section class="workflow-preview" aria-label="Workflow-Vorschau"><h3>Vorschau</h3><p>'+e(workflow.title)+'</p>'+workflowPreview(workflow)+
    '<div class="button-row">'+(insert?b('Einfügen','workflow-place','data-id="'+e(workflow.id)+'"','button primary'):'')+
    (companyCan(current.data,actor,'workflows')?b('Workflow bearbeiten','workflow-edit','data-id="'+e(workflow.id)+'"','button'):'')+'</div>'+'</section></div>';
}
function workflowPicker(selectedId) {
  modal={kind:'workflow-picker'};
  const workflows=current.data.workflows.filter(workflow=>workflow.method===project().method);
  showModal('Workflow einfügen','<div class="panel-body">'+workflowBrowser(workflows,selectedId,true)+'</div>',true);
}
function saveFrameDialog(id) {
  const frame=frameById(id);
  if(!frame)return;
  modal={kind:'frame-save',id};
  showModal('Als Workflow speichern','<form id="frame-form" class="panel-body"><label>Name<input name="title" value="'+(frame.title==='Gruppe'?'':e(frame.title))+'" required maxlength="120"></label><p>'+frame.itemIds.length+' Items mit ihrer Anordnung und ihren Verbindungen</p><fieldset><legend>Zusätzlich übernehmen</legend><label class="check"><input type="checkbox" name="checklists" checked>Checklisten</label><label class="check"><input type="checkbox" name="assignees">Verantwortliche und Bearbeiter</label></fieldset><button class="button primary">Workflow speichern</button></form>');
}
async function insertAt(el,x,y) {
  if(!insertion||savingPosition)return;
  const point=pointInWorld(el,x,y);
  const targetLayer=insertion.layer;
  savingPosition=true;
  const ok=await update({action:'workflow_insert',workflowId:insertion.id,layer:targetLayer,x:Math.round(canvasCoordinate(point.x)),y:Math.round(canvasCoordinate(point.y))},current.revision,false);
  savingPosition=false;
  if(!ok)return;
  insertion=null;
  if (project()&&section==='project'&&view==='Canvas') {
    if(layer!==targetLayer){cameras.set(projectId+':'+targetLayer,{...camera()});layer=targetLayer;}
    mode='select';
    render();
  }
  notify('Workflow eingefügt.');
}
function route(from,to) {
  const box = id => {
    const [x,y]=positions.get(id);
    const {left,top,width,height}=cardBounds.get(id)||{left:0,top:17,width:canvasCardWidth(items().find(i=>i.id===id)),height:76};
    return {x:x+left,y:y+top,width,height};
  };
  const obstacles=[...cardBounds.keys()].filter(id=>id!==from&&id!==to&&positions.has(id)&&!cardBounds.get(id).embedded&&!cardBounds.get(id).frame).map(box);
  const path=connectorRoute(box(from),box(to),obstacles);
  const [x,y]=path.at(-1);
  return {start:path[0],d:path.map(([px,py],index)=>(index?'L':'M')+px+' '+py).join(' '),x,y};
}
function repaintConnections(el, id) {
  for(const link of el.querySelectorAll('.connections g')){
    if(id&&link.dataset.from!==id&&link.dataset.to!==id)continue;
    const {d,x,y}=route(link.dataset.from,link.dataset.to);
    link.querySelector('.connector').setAttribute('d',d);
    link.querySelector('.link-hit')?.setAttribute('d',d);
    link.lastElementChild.setAttribute('cx',x);
    link.lastElementChild.setAttribute('cy',y);
  }
}
function measureEmbeddedTasks(el) {
  const grid=el.querySelector('.canvas-grid').getBoundingClientRect();
  const zoom=camera().zoom;
  for(const row of el.querySelectorAll('[data-embedded-task]')){
    const box=row.getBoundingClientRect(),id=row.dataset.embeddedTask;
    positions.set(id,[(box.left-grid.left)/zoom,(box.top-grid.top)/zoom]);
    cardBounds.set(id,{embedded:true,left:0,top:0,width:box.width/zoom,height:box.height/zoom});
  }
}
function measureCards(el) {
  const zoom=camera().zoom;
  const unscale=value=>Math.round(value/zoom*64)/64;
  for(const node of el.querySelectorAll('[data-node]')){
    const card=node.querySelector('.packet-frame,.card-button');
    const outer=node.getBoundingClientRect(), box=card.getBoundingClientRect();
    cardBounds.set(node.dataset.node,{
      left:unscale(box.left-outer.left),top:unscale(box.top-outer.top),
      width:unscale(box.width),height:unscale(box.height)
    });
  }
  measureEmbeddedTasks(el);
  paintScrumFrames(el);
  for(const note of visibleNotes()){
    const element=el.querySelector('[data-note="'+CSS.escape(note.id)+'"]');
    if(element)paintNote(element,notePoint(note));
  }
  repaintConnections(el);
  paintLinkPorts(el);
}
let linkSource=null, selectedLink=null, linkEnd=null;
function sameLink(element,link) {
  return element.dataset.from===link?.source&&element.dataset.to===link?.target&&element.dataset.relation===link?.type;
}
function paintLinkSelection(el) {
  const toolbar=document.querySelector('#link-selection-tools');
  if(!el||!toolbar)return;
  const selected=mode==='link'&&selectedLink&&[...el.querySelectorAll('.connections [data-relation]')].find(element=>sameLink(element,selectedLink));
  for(const element of el.querySelectorAll('.connections .link-selected'))element.classList.remove('link-selected');
  toolbar.hidden=!selected;
  if(!selected){toolbar.replaceChildren();return;}
  selected.classList.add('link-selected');
  const target=items().find(item=>item.id===selectedLink.target);
  const source=items().find(item=>item.id===selectedLink.source);
  const protectedLink=selectedLink.type==='contains'||target?.requiredApprovalIds?.includes(selectedLink.source);
  toolbar.innerHTML='<span>'+itemLink(source)+' → '+itemLink(target)+'</span>'+
    (protectedLink?'<small>'+ (selectedLink.type==='contains'?'Aufgabenzuordnung durch Ziehen der Aufgabe ändern.':'Pflichtfreigabe in der Item-Detailansicht verwalten.')+'</small>':
      b('Start ändern','link-change-end','data-end="source" aria-pressed="'+(linkEnd==='source')+'"','button')+
      b('Ziel ändern','link-change-end','data-end="target" aria-pressed="'+(linkEnd==='target')+'"','button')+
      b(bootstrapIcon('trash'),'link-remove','aria-label="Verbindung entfernen" title="Verbindung entfernen"','icon-button'));
  if(protectedLink)return;
  const {start,x,y}=route(selectedLink.source,selectedLink.target);
  const host=el.querySelector('.link-ports');
  for(const [end,point,label] of [['source',start,'Startpunkt verschieben'],['target',[x,y],'Zielpunkt verschieben']]){
    host.insertAdjacentHTML('beforeend',b('','link-change-end','data-end="'+end+'" data-link-handle="'+end+
      '" aria-label="'+label+'" title="'+label+'" style="left:'+point[0]+'px;top:'+point[1]+'px"','link-port link-handle'));
  }
}
function selectCanvasLink(element) {
  linkSource=null;
  linkEnd=null;
  selectedLink={source:element.dataset.from,target:element.dataset.to,type:element.dataset.relation};
  paintLinkPorts(document.querySelector('#canvas'));
}
async function editCanvasLink(end,id,remove=false) {
  if(!selectedLink||savingPosition||(!remove&&!id))return;
  const previous=selectedLink;
  const sourceId=end==='source'?id:previous.source;
  const targetId=end==='target'?id:previous.target;
  if(!remove&&sourceId===targetId){notify('Wähle zwei verschiedene Karten.');return;}
  if(!remove&&sourceId===previous.source&&targetId===previous.target)return;
  savingPosition=true;
  const ok=await update({action:'dependency_edit',itemId:previous.target,previous,sourceId,targetId,remove},current.revision,false);
  savingPosition=false;
  if(!ok)return;
  linkEnd=null;
  selectedLink=remove?null:{source:sourceId,target:targetId,type:previous.type};
  render();
  notify(remove?'Verbindung entfernt.':'Verbindung geändert.','success');
}
function canvasItemAt(el,x,y) {
  const target=document.elementFromPoint(x,y)?.closest('[data-link-port],[data-embedded-task],[data-node]');
  if(!target||!el.contains(target))return null;
  return target.dataset.linkPort||target.dataset.embeddedTask||target.dataset.node;
}
function paintLinkPorts(el) {
  const host=el.querySelector('.link-ports');
  if(!host)return;
  const hint=document.querySelector('#canvas-link-hint');
  if(hint){
    hint.hidden=mode!=='link'||Boolean(selectedLink);
    hint.textContent=linkSource?'Wähle die Nachfolgerkarte.':'Ziehe von einem Anschlusspunkt zur nächsten Karte.';
  }
  if(!['link','select'].includes(mode)){host.replaceChildren();paintLinkSelection(el);return;}
  host.innerHTML=[...cardBounds].map(([id,bounds])=>{
    const item=items().find(entry=>entry.id===id);
    const point=positions.get(id);
    if(!item||!point)return '';
    const x=point[0]+bounds.left,y=point[1]+bounds.top;
    const anchors=connectorAnchors({...bounds,x,y});
    return anchors.map(([px,py,side])=>b('','link-port',
      'data-link-port="'+e(id)+'" title="Verbindung ziehen" style="left:'+px+'px;top:'+py+'px" aria-label="'+e(item.title+', Anschluss '+side)+'" aria-pressed="'+(linkSource===id)+'"','link-port'+(el.dataset.hoverConnector===id?' near-card':''))).join('');
  }).join('');
  paintLinkSelection(el);
}
function previewLink(gesture,event) {
  const {el,source}=gesture;
  const target=canvasItemAt(el,event.clientX,event.clientY);
  if(!gesture.line){
    gesture.line=document.createElementNS('http://www.w3.org/2000/svg','path');
    gesture.line.setAttribute('class','link-preview');
    el.querySelector('.connections').append(gesture.line);
  }
  const targetId=target!==source?target:null;
  for(const node of el.querySelectorAll('.connector-target'))node.classList.remove('connector-target');
  if(targetId){
    const node=el.querySelector('[data-embedded-task="'+CSS.escape(targetId)+'"],[data-node="'+CSS.escape(targetId)+'"] .card-button');
    node?.classList.add('connector-target');
    gesture.line.setAttribute('d',(gesture.moveEnd==='source'?route(targetId,source):route(source,targetId)).d);
  }else{
    const point=pointInWorld(el,event.clientX,event.clientY);
    const origin=positions.get(source),bounds=cardBounds.get(source);
    if(!bounds||!origin)return;
    gesture.line.setAttribute('d',connectorPreview({...bounds,x:origin[0]+bounds.left,y:origin[1]+bounds.top},point));
  }
}
document.addEventListener('pointermove',event=>{
  const el=event.target.closest('#canvas[data-mode="select"]');
  if(drag||!el)return;
  const id=canvasItemAt(el,event.clientX,event.clientY);
  if(el.dataset.hoverConnector===(id||''))return;
  el.dataset.hoverConnector=id||'';
  for(const port of el.querySelectorAll('[data-link-port]'))port.classList.toggle('near-card',port.dataset.linkPort===id);
});
document.addEventListener('pointerout',event=>{
  const canvas=event.target.closest('#canvas');
  if(!canvas||canvas.contains(event.relatedTarget))return;
  delete canvas.dataset.hoverConnector;
  for(const port of canvas.querySelectorAll('.near-card'))port.classList.remove('near-card');
});

async function connectCanvasItems(source,target) {
  if(!source||!target||source===target||savingPosition)return;
  linkSource=null;
  paintLinkPorts(document.querySelector('#canvas'));
  savingPosition=true;
  const ok=await update({action:'dependency_add',sourceId:source,itemId:target},current.revision);
  savingPosition=false;
  if(ok)notify('Vorgänger und Nachfolger verknüpft.','success');
}
function pickLinkItem(id) {
  if(linkEnd){editCanvasLink(linkEnd,id);return;}
  if(selectedLink){selectedLink=null;paintLinkPorts(document.querySelector('#canvas'));}
  if(linkSource&&linkSource!==id){connectCanvasItems(linkSource,id);return;}
  linkSource=linkSource===id?null:id;
  for(const port of document.querySelectorAll('[data-link-port]'))port.setAttribute('aria-pressed',String(port.dataset.linkPort===linkSource));
  const hint=document.querySelector('#canvas-link-hint');
  if(hint)hint.textContent=linkSource?'Wähle die Nachfolgerkarte.':'Ziehe von einem Anschlusspunkt zur nächsten Karte.';
}
let canvasItemDraft=null;
// Keep the connectors reachable across the gutter without covering adjacent cards.
let nearCard=null,nearTimeout;
function clearNearCard(){
  clearTimeout(nearTimeout);
  nearTimeout=null;
  nearCard?.classList.remove('near-active');
  nearCard=null;
}
app.addEventListener('pointerover',event=>{
  if(event.pointerType==='touch'||event.buttons)return;
  const card=event.target.closest('#canvas[data-mode=select]:not(.dragging) .node[data-node]');
  if(!card)return;
  clearNearCard();
  nearCard=card;
  card.classList.add('near-active');
});
app.addEventListener('pointermove',event=>{
  if(!nearCard||event.pointerType==='touch')return;
  if(!nearCard.isConnected||!event.target.closest('#canvas[data-mode=select]'))return clearNearCard();
  if(nearCard.contains(event.target))return;
  const r=nearCard.getBoundingClientRect();
  const gap=Math.max(r.left-event.clientX,event.clientX-r.right,r.top-event.clientY,event.clientY-r.bottom);
  if(gap<=16){
    clearTimeout(nearTimeout);
    nearTimeout=null;
  }else if(!nearTimeout)nearTimeout=setTimeout(clearNearCard,150);
});
app.addEventListener('pointerleave',clearNearCard);
app.addEventListener('pointerdown',clearNearCard);
window.addEventListener('blur',clearNearCard);

function canvasItemPicker(button,predecessor) {
  const structure=button.dataset.action==='scrum-structure';
  const prior=document.querySelector('#canvas-item-picker');
  const side=structure?'structure':button.dataset.side||'';
  const kanbanStatus=button.dataset.action==='kanban-item-picker'?button.dataset.id:'';
  if(prior?.dataset.trigger===String(predecessor||'')&&prior.dataset.side===side&&
    prior.dataset.kanbanStatus===kanbanStatus){prior.remove();return;}
  prior?.remove();
  if(canvasItemDraft){document.querySelector('#canvas-item-draft input')?.focus();return;}
  if(!canCreateProjectItem(current.data,project(),actor))return;
  const popup=document.createElement('div');
  popup.id='canvas-item-picker';
  popup.className='canvas-item-picker';
  popup.dataset.trigger=predecessor||'';
  popup.dataset.side=side;
  popup.dataset.kanbanStatus=kanbanStatus;
  popup.setAttribute('role','group');
  popup.setAttribute('aria-label','Item-Typ auswählen');
  const typeAction=structure?'new-item':'canvas-item-type';
  popup.innerHTML='<strong>'+(structure?'Scrum-Struktur':'Neues Item')+'</strong>'+(structure?scrumStructure:itemTypesForCreation(kanbanStatus)).map(type=>
    b(icon(typeIcons[type])+e(typeNames[type]),typeAction,'data-type="'+type+'"','text-button')).join('');
  app.append(popup);
  const anchor=button.getBoundingClientRect();
  const width=popup.offsetWidth;
  const below=anchor.bottom+8;
  const y=(predecessor||kanbanStatus)&&below+popup.offsetHeight<=window.innerHeight-8?below:Math.max(8,anchor.top-popup.offsetHeight-8);
  popup.style.left=Math.max(8,Math.min(window.innerWidth-width-8,anchor.left+anchor.width/2-width/2))+'px';
  popup.style.top=y+'px';
  popup.querySelector('button').focus({preventScroll:true});
}
function canvasItemDraftMarkup() {
  const draft=canvasItemDraft;
  if(!draft||draft.projectId!==projectId||draft.layer!==layer)return '';
  const {type,point,values,predecessor}=draft;
  const isApproval=type==='approval';
  const personLabel=isApproval?'Freigabe durch':['work_package','deliverable','milestone'].includes(type)?'Verantwortlich':'Bearbeiter';
  const select=(choices,selected)=>choices.map(([id,label])=>'<option value="'+e(id)+'"'+(id===selected?' selected':'')+'>'+e(label)+'</option>').join('');
  const source=predecessor&&items().find(item=>item.id===predecessor);
  return '<form id="canvas-item-draft" class="node canvas-item-draft" aria-label="Neues '+e(typeNames[type])+'" style="left:'+point.x+'px;top:'+point.y+'px;width:'+point.width+'px">'+
    '<small class="card-type">'+e(typeNames[type])+(['epic','work_package'].includes(type)?'　Tab → '+(type==='epic'?'Story':'Aufgabe'):'')+'</small><div class="canvas-item-form">'+
    '<div class="canvas-item-title">'+icon(typeIcons[type])+'<input name="title" aria-label="Titel" placeholder="Titel eingeben" required maxlength="180" value="'+e(values.title||'')+'"></div>'+
    '<div class="canvas-item-fields"><label>'+personLabel+'<select name="person" '+(isApproval?'required':'')+'>'+
    select([['','Auswählen'],...projectPeople(current.data,project()).map(person=>[person.id,person.name])],values.person??(studioFilter.user==='me'&&!isApproval?actor:''))+'</select></label>'+
    (isApproval?'':'<label>Fällig<input type="date" name="dueOn" value="'+e(values.dueOn||'')+'"></label>')+'</div>'+
    (draft.owner?.parentId||draft.owner?.epicId?'<small>'+e(items().find(i=>i.id===(draft.owner.parentId||draft.owner.epicId))?.title)+'</small>':'')+
    (source?'<p class="canvas-item-predecessor">Vorgänger: '+itemLink(source)+'</p>':'')+
    '<div class="canvas-item-actions">'+b('Abbrechen','canvas-item-cancel','','text-button')+
    '<button class="button primary">Anlegen</button></div></div></form>';
}
document.addEventListener('dblclick',ev=>{
 const el=ev.target.closest('#canvas');
 if(!el||demoPreview||project().closedAt||!ev.target.matches('#canvas,.canvas-grid,svg.connections')||mode!=='select'||insertion||noteDraft||canvasItemDraft||!canCreateProjectItem(current.data,project(),actor))return;
 ev.preventDefault();
 startCanvasItem(project().method==='classic'?'work_package':'epic',null,null,pointInWorld(el,ev.clientX,ev.clientY));
});
document.addEventListener('keydown',ev=>{
 if(!ev.target.matches('#canvas-item-draft input[name=title]')||ev.isComposing||ev.shiftKey||ev.altKey||ev.ctrlKey||ev.metaKey)return;
 const d=canvasItemDraft;
 if(!d||!['work_package','task','epic','user_story'].includes(d.type))return;
 const child=ev.key==='Tab'&&['work_package','epic'].includes(d.type);
 if(!child&&ev.key!=='Enter'||!ev.target.value.trim())return;
 ev.preventDefault();
 if(savingPosition)return;
 d.next=child?'child':'sibling';
 ev.target.form.requestSubmit();
 delete d.next;
});
function startCanvasItem(type,predecessor,side,origin=null,owner={}) {
  const el=document.querySelector('#canvas');
  if(!el||canvasItemDraft||!workItemTypes(project().method).includes(type))return;
  const box=el.getBoundingClientRect(),width=canvasCardWidth({type});
  const zoom=camera().zoom;
  const center=pointInWorld(el,box.left+box.width/2,box.top+box.height/2);
  const point={x:center.x-width/2,y:center.y-77,width};
  const source=predecessor&&el.querySelector('[data-node="'+CSS.escape(predecessor)+'"]');
  if(source){
    const bounds=source.getBoundingClientRect();
    const gap=Math.max(32,40*zoom),height=164*zoom,screenWidth=width*zoom;
    const centerX=bounds.left+(bounds.width-screenWidth)/2,centerY=bounds.top+(bounds.height-height)/2;
    const locations={top:[centerX,bounds.top-height-gap],right:[bounds.right+gap,centerY],
      bottom:[centerX,bounds.bottom+gap],left:[bounds.left-screenWidth-gap,centerY]};
    const [x,y]=locations[side]||locations.bottom;
    if(x>=box.left+8&&x+screenWidth<=box.right-8&&y>=box.top+8&&y+height<=box.bottom-8){
      Object.assign(point,pointInWorld(el,x,y));
    }
  }
  if(origin)Object.assign(point,origin);
  const occupied=[...el.querySelectorAll('[data-node]')].map(node=>{
    const rect=node.getBoundingClientRect();
    return {...pointInWorld(el,rect.left,rect.top),width:rect.width/zoom,height:rect.height/zoom};
  });
  const bounds={...pointInWorld(el,box.left+10,box.top+25),width:(box.width-20)/zoom,height:(box.height-105)/zoom};
  Object.assign(point,draftPosition({...point,height:165},bounds,occupied,canvasCoordinate));
  canvasItemDraft={projectId,layer,type,point,predecessor,side,owner,values:{}};
  setMode('select');
  render();
  document.querySelector('#canvas-item-draft input')?.focus({preventScroll:true});
}
function cancelCanvasItem() {
  const {predecessor,side}=canvasItemDraft||{};
  canvasItemDraft=null;
  document.querySelector('#canvas-item-draft')?.remove();
  if(!app.querySelector('#canvas [data-node]')&&app.querySelector('#canvas'))render();
  const origin=predecessor?document.querySelector('[data-action="canvas-item-near"][data-id="'+CSS.escape(predecessor)+'"][data-side="'+CSS.escape(side)+'"]'):
    document.querySelector('[data-action="canvas-item-picker"]');
  origin?.focus({preventScroll:true});
}

async function undoCanvasAction() {
  if(!project()?.canUndoCanvas||savingPosition||canvasItemDraft)return;
  savingPosition=true;
  const ok=await update({action:'canvas_undo'});
  savingPosition=false;
  if(ok)notify('Aktion im Grid rückgängig gemacht.','success');
}
function paintCanvasUndo() {
  const button=document.querySelector('[data-action="canvas-undo"]');
  if(button)button.disabled=!project()?.canUndoCanvas;
}
function tools() {
  return '<div class="canvas-bottom" role="group" aria-label="Grid-Werkzeuge"><div class="tool-group">'+
    b(bootstrapIcon(snapToCanvasGrid?'magnet-fill':'magnet'),'canvas-snap','aria-label="Am Raster ausrichten" title="Am Raster ausrichten" aria-pressed="'+snapToCanvasGrid+'"','tool')+
    b(icon('undo'),'canvas-undo','aria-label="Rückgängig" title="Rückgängig (⌘Z oder Strg+Z)" '+(project()?.canUndoCanvas?'':'disabled'),'tool')+
    b(icon('cursor'),'select-mode','aria-label="Auswählen" title="Auswählen (V)" aria-pressed="'+(mode==='select')+'"','tool')+
    b(bootstrapIcon('hand-index'),'pan-mode','aria-label="Verschieben" title="Verschieben (H)" aria-pressed="'+(mode==='pan')+'"','tool')+
    b(bootstrapIcon('bounding-box'),'frame-mode','aria-label="Rahmen zeichnen" title="Rahmen zeichnen (F)" aria-pressed="'+(mode==='frame')+'"','tool')+
    b(icon('connect'),'link-mode','aria-label="Karten verbinden" title="Karten verbinden (L)" aria-pressed="'+(mode==='link')+'"','tool')+'</div>'+
    (canCreateProjectItem(current.data,project(),actor)?'<div class="tool-group">'+b(bootstrapIcon('plus-lg'),'canvas-item-picker','aria-haspopup="true" aria-label="Item hinzufügen" title="Item hinzufügen"','tool')+(project().method==='agile'?b(icon(typeIcons.sprint),'scrum-structure','aria-label="Scrum-Struktur" title="Scrum-Struktur" aria-haspopup="true"','tool'):'')+'</div>':'')+
    '<div class="tool-group">'+b(bootstrapIcon('sticky'),'note-mode','aria-label="Sticky Note hinzufügen" title="Sticky Note hinzufügen" aria-pressed="'+(mode==='note')+'"','tool')+
    b(bootstrapIcon(notesHidden()?'eye-slash':'eye'),'notes-toggle','aria-label="'+(notesHidden()?'Notizen einblenden':'Notizen ausblenden')+'" title="'+(notesHidden()?'Notizen einblenden':'Notizen ausblenden')+'"','tool')+'</div>'+
    '<div class="tool-group">'+b(icon('workflow'),actor==='lea'?'workflow-picker':'panel','data-id="workflows" aria-label="Workflows" title="Workflows"','tool')+'</div>'+
    (project().method==='agile'&&stModules().some(m=>m.type==='Backlog')?'<div class="tool-group">'+b(icon('stack'),'canvas-backlog-toggle',
      'aria-label="Backlog" title="Backlog" aria-controls="canvas-backlog" aria-pressed="'+canvasBacklogOpen+'"','tool')+'</div>':'')+'</div>'+
    '<p id="canvas-link-hint" class="canvas-link-hint" role="status" hidden></p><div id="link-selection-tools" class="link-selection-tools" role="group" aria-label="Verbindung bearbeiten" hidden></div>'+
    '<div id="canvas-trash" class="canvas-trash'+(trashFlash===projectId?' filled':'')+'" '+(trashFlash===projectId?'':'hidden')+' aria-hidden="true"><span class="trash-empty">'+bootstrapIcon('trash')+'</span><span class="trash-full">'+bootstrapIcon('trash-fill')+'</span></div>'+
    '<div class="canvas-zoom" role="group" aria-label="Grid-Zoom">'+b(bootstrapIcon('dash-lg'),'zoom-out','aria-label="Verkleinern"','tool')+
    b('100 %','zoom-reset','id="zoom-readout" aria-label="Zoom auf 100 Prozent zurücksetzen"','tool')+
    b(bootstrapIcon('plus-lg'),'zoom-in','aria-label="Vergrößern"','tool')+b(bootstrapIcon('arrows-fullscreen'),'fit','aria-label="Alle Items einpassen" title="Alle Items einpassen"','tool')+'</div>';
}
const canvasCursorTab=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
let cursorPointer=null, remoteCursors=[], cursorScope='', cursorRequest=false;
function currentCursorScope() {
  return projectId&&section==='project'&&view==='Canvas'&&!document.hidden&&!dialog.open?JSON.stringify([projectId,layer,actor]):'';
}
function paintRemoteCursors() {
  const host=document.querySelector('#canvas-cursors');
  if(!host)return;
  const {x,y,zoom}=camera();
  const shown=cursorScope===currentCursorScope()?remoteCursors:[];
  const visible=new Set(shown.map(cursor=>cursor.actor));
  for(const node of [...host.children]){
    if(!visible.has(node.dataset.cursorActor))node.remove();
  }
  for(const cursor of shown){
    let node=host.querySelector('[data-cursor-actor="'+CSS.escape(cursor.actor)+'"]');
    if(!node){
      node=document.createElement('span');
      node.className='canvas-live-cursor';
      node.dataset.cursorActor=cursor.actor;
      node.innerHTML=avatar(cursor.actor);
      host.append(node);
    }
    node.style.transform='translate('+Math.round(x+cursor.x*zoom)+'px,'+Math.round(y+cursor.y*zoom)+'px)';
  }
}
async function exchangeCanvasCursors() {
  if(cursorRequest)return;
  const scope=currentCursorScope();
  if(!scope){
    if(cursorScope){remoteCursors=[];cursorScope='';cursorPointer=null;paintRemoteCursors();}
    return;
  }
  const canvas=document.querySelector('#canvas');
  if(!canvas)return;
  if(scope!==cursorScope){remoteCursors=[];cursorScope=scope;paintRemoteCursors();}
  const point=cursorPointer?.scope===scope?pointInWorld(canvas,cursorPointer.x,cursorPointer.y):null;
  cursorRequest=true;
  try{
    const response=await workspaceFetch('/api/canvas-presence',{method:'POST',
      headers:{'Content-Type':'application/json','x-demo-person':actor},
      body:JSON.stringify({projectId,layer,tabId:canvasCursorTab,point}),
      signal:AbortSignal.timeout(2000)});
    if(!response.ok)throw new Error('Canvas presence unavailable');
    const result=await response.json();
    if(scope===currentCursorScope()&&scope===cursorScope){remoteCursors=result.cursors;paintRemoteCursors();}
  }catch{
    if(scope===cursorScope){remoteCursors=[];paintRemoteCursors();}
  }finally{cursorRequest=false;}
}
document.addEventListener('pointermove',event=>{
  const scope=currentCursorScope();
  const canvas=event.target.closest('#canvas');
  const box=canvas?.getBoundingClientRect();
  cursorPointer=scope&&box&&event.pointerType!=='touch'&&event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom?
    {scope,x:event.clientX,y:event.clientY}:null;
});
document.addEventListener('pointerout',event=>{if(!event.relatedTarget)cursorPointer=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cursorPointer=null;});
setInterval(exchangeCanvasCursors,250);

function paintCamera() {
  const el=document.querySelector('#canvas');
  if(!el)return;
  const {x,y,zoom}=camera();
  el.querySelector('.canvas-grid').style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
  el.style.backgroundPosition=x+'px '+y+'px';
  el.style.backgroundSize=canvasGridStep*zoom+'px '+canvasGridStep*zoom+'px';
  document.querySelector('#zoom-readout').textContent=Math.round(zoom*100)+' %';
  paintRemoteCursors();
}
function revealSprint(id) {
  const canvas=document.querySelector('#canvas');
  const frame=canvas?.querySelector('[data-scrum-frame="'+CSS.escape(id)+'"]');
  if(!frame)return;
  const viewport=canvas.getBoundingClientRect(), box=frame.getBoundingClientRect(), c=camera();
  if(box.left>=viewport.left+172&&box.right<=viewport.right-20&&box.top>=viewport.top+60&&box.bottom<=viewport.bottom-64)return;
  c.x+=viewport.left+Math.max(172,(viewport.width-box.width)/2)-box.left;
  c.y+=viewport.top+Math.max(60,(viewport.height-box.height)/2)-box.top;
  paintCamera();
}
function zoomCanvas(next,clientX,clientY) {
  const el=document.querySelector('#canvas');
  if(!el)return;
  const box=el.getBoundingClientRect(),c=camera(),zoom=Math.max(.2,Math.min(3,next));
  const x=clientX===undefined?box.width/2:clientX-box.left,y=clientY===undefined?box.height/2:clientY-box.top;
  c.x=x-(x-c.x)*zoom/c.zoom;
  c.y=y-(y-c.y)*zoom/c.zoom;
  c.zoom=zoom;
  paintCamera();
}
function fit() {
  const el=document.querySelector('#canvas');
  if(!el)return;
  const points=[...Array.from(positions,([id,[x,y]])=>{const box=cardBounds.get(id),item=items().find(i=>i.id===id);return [x,y,box?.width||canvasCardWidth(item),(box?.top||16)+(box?.height||86)+(item?.type==='charter'?31:0)];}),...visibleNotes().map(note=>{
    const {x,y}=notePoint(note);
    return [x,y,noteWidth,noteHeight];
  })];
  if(!points.length)return;
  const l=Math.min(...points.map(([x])=>x)),r=Math.max(...points.map(([x,,width])=>x+width));
  const t=Math.min(...points.map(([,y])=>y)),bottom=Math.max(...points.map(([,y,,height])=>y+height));
  const reserve=el.clientWidth>640&&!sideCollapsed?195:65;
  const zoom=Math.max(.2,Math.min(1,(el.clientWidth-reserve-38)/(r-l),(el.clientHeight-135)/(bottom-t)));
  Object.assign(camera(),{zoom,x:reserve+(el.clientWidth-reserve-(r-l)*zoom)/2-l*zoom,y:58-t*zoom});
  paintCamera();
}
function setMode(next) {
  if(mode!==next){linkSource=null;selectedLink=null;linkEnd=null;}
  mode=next;
  const el=document.querySelector('#canvas');
  if(!el)return;
  el.dataset.mode=mode;
  paintLinkPorts(el);
  for(const button of document.querySelectorAll('[data-action="select-mode"],[data-action="pan-mode"],[data-action="frame-mode"],[data-action="link-mode"],[data-action="note-mode"]'))button.setAttribute('aria-pressed',String(button.dataset.action===mode+'-mode'));
}
function place(node,point) {
  const el=node.closest('#canvas');
  if(!el)return;
  const id=node.dataset.node;
  positions.set(id,point);
  node.style.left=point[0]+'px';
  node.style.top=point[1]+'px';
  const nested=node.querySelector('[data-embedded-task]');
  if(nested)measureEmbeddedTasks(el);
  if(!drag?.sprintDrop)paintScrumFrames(el);
  repaintConnections(el,nested||project().method==='agile'?undefined:id);
  for(const note of visibleNotes()){
    if(note.anchorId!==id&&!node.querySelector('[data-embedded-task="'+CSS.escape(note.anchorId||'')+'"]'))continue;
    const element=el.querySelector('[data-note="'+CSS.escape(note.id)+'"]');
    if(element)paintNote(element,notePoint(note));
  }
}
async function savePosition(node,origin,point) {
  const [x,y]=point.map(value=>Math.round(canvasCoordinate(value)));
  if(origin[0]===x&&origin[1]===y){place(node,origin);return;}
  place(node,[x,y]);
  savingPosition=true;
  const ok=await update({action:'move_item',itemId:node.dataset.node,layer,x,y},current.revision,false);
  savingPosition=false;
  if(!ok)place(node,origin);
}
function showCanvasTrash(event,trash=document.querySelector('#canvas-trash')) {
  if(!trash)return false;
  trash.hidden=false;
  const rect=trash.getBoundingClientRect();
  const over=event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
  trash.classList.toggle('over',over);
  return over;
}
function hideCanvasTrash() {
  const trash=document.querySelector('#canvas-trash');
  if(trash){trash.classList.remove('over');trash.hidden=trashFlash!==projectId;}
}
async function archiveCanvasItem(id,dragged) {
  const sourceProject=projectId;
  savingPosition=true;
  const ok=await update({action:'archive_item',itemId:id},current.revision,false);
  savingPosition=false;
  if(!ok||projectId!==sourceProject)return ok;
  if(dialog.open)closeModal();
  if(dragged){
    clearTimeout(trashTimer);
    trashFlash=projectId;
    trashTimer=setTimeout(()=>{trashFlash=null;hideCanvasTrash();},900);
  }
  render();
  document.querySelector('#canvas')?.focus({preventScroll:true});
  notify('Item archiviert. Wiederherstellen über Items → Archiv.','success');
  return true;
}
function taskDropTarget(event,gesture) {
  const target=document.elementsFromPoint(event.clientX,event.clientY)
    .map(element=>element.closest('.packet-frame'))
    .find(frame=>frame&&gesture.el.contains(frame)&&(gesture.embedded||frame.closest('[data-node]')!==gesture.node));
  for(const frame of gesture.el.querySelectorAll('.drop-target')){
    if(frame!==target)frame.classList.remove('drop-target');
  }
  target?.classList.add('drop-target');
  return target?.closest('[data-node]').dataset.node||null;
}
async function placeTaskInPackage(gesture,parentId,event) {
  const point=gesture.embedded?pointInWorld(gesture.el,event.clientX,event.clientY):positions.get(gesture.node.dataset.node);
  const [x,y]=gesture.embedded?[canvasCoordinate(point.x-24),canvasCoordinate(point.y-18)]:point;
  savingPosition=true;
  const ok=await update({action:'assign_task_package',itemId:gesture.task.id,parentId,x:Math.round(x),y:Math.round(y)},current.revision,false);
  savingPosition=false;
  if(ok)render();
  else if(!gesture.embedded)place(gesture.node,gesture.origin);
}
function sprintCardDrop(gesture,event) {
  const match=gesture.sprintDrop?.frames.find(({rect})=>
    event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom);
  return match?.id||null;
}
async function moveSprintCard(gesture,sprintId) {
  const sourceProject=projectId;
  const [x,y]=positions.get(gesture.node.dataset.node).map(Math.round);
  savingPosition=true;
  const ok=await update({action:'scrum_plan',itemId:gesture.node.dataset.node,sprintId,
    ...(sprintId?{canvasPosition:{layer,x,y}}:{})},gesture.sprintDrop.revision,false);
  savingPosition=false;
  if(sourceProject!==projectId)return;
  if(ok&&!sprintId)canvasBacklogOpen=true;
  render();
  if(ok)notify(sprintId?'Item in den Sprint verschoben.':'Item zurück im Product Backlog.','success');
}
document.addEventListener('pointerdown',event=>{
  const el=event.target.closest('#canvas');
  const resize=event.target.closest('[data-action="frame-resize"]');
  if(el&&!drag&&!savingPosition&&resize&&event.button===0){
    drag={el,kind:'frame-resize',pointer:event.pointerId,x:event.clientX,y:event.clientY,moved:false,
      revision:current.revision,...frameDraft(el,resize.closest('[data-frame]'))};
    event.preventDefault();
    return;
  }
  if(el&&canvasItemDraft?.continuation&&!Object.values(canvasItemDraft.values).some(Boolean)&&!event.target.closest('#canvas-item-draft'))cancelCanvasItem();
  if(!el||drag||savingPosition||![0,1].includes(event.button)||event.target.closest('.grid-core,.entity-link,.tutorial-card-help,.frame-button,.sticky-trash,.gateway-button,#inline-note,.canvas-item-near,#canvas-item-draft'))return;
  if((insertion||mode==='note')&&event.button===0)return;
  if((mode==='link'||event.target.closest('[data-link-port]'))&&event.button===0){
    const handle=event.target.closest('[data-link-handle]');
    if(handle&&selectedLink){
      const moveEnd=handle.dataset.linkHandle;
      const source=selectedLink[moveEnd==='source'?'target':'source'];
      drag={el,kind:'link',source,moveEnd,pointer:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
      return;
    }
    const source=canvasItemAt(el,event.clientX,event.clientY);
    if(source)drag={el,kind:'link',source,pointer:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    return;
  }
  const embedded=event.target.closest('[data-embedded-task]');
  if(embedded&&project().method==='agile'&&event.button===0&&mode==='select')return;
  const node=event.target.closest('[data-node]'),grip=event.target.closest('.frame-grip'),sticky=event.target.closest('[data-note]');
  const kind=event.button===1||mode==='pan'?'pan':mode==='frame'?'draw':grip?'frame':sticky?'note':node?'item':'pan';
  const task=kind==='item'?items().find(item=>item.id===(embedded?.dataset.embeddedTask||node.dataset.node)&&item.type==='task'):null;
  if(embedded&&kind==='item'&&!canCreateProjectItem(current.data,project(),actor))return;
  drag={el,node,kind,embedded,task,pointer:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  if(kind==='pan')drag.origin=[camera().x,camera().y];
  if(kind==='item'){
    drag.origin=[...positions.get(node.dataset.node)];
    const p=project();
    if(p.method==='agile'&&!embedded&&(canCreateProjectItem(current.data,p,actor)||actor===charterItem()?.projectLead)){
      const item=scrumBacklog(p).find(entry=>entry.id===node.dataset.node);
      const source=item&&items().find(entry=>entry.id===scrumSprintId(p,item)&&entry.status!=='done'&&!entry.sprintClosure);
      if(source){
        const open=new Set(items().filter(entry=>entry.type==='sprint'&&entry.status!=='done').map(entry=>entry.id));
        const frames=[...el.querySelectorAll('[data-scrum-frame]')].filter(frame=>open.has(frame.dataset.scrumFrame))
          .map(frame=>({id:frame.dataset.scrumFrame,rect:frame.getBoundingClientRect()}))
          .sort((a,b)=>a.rect.width*a.rect.height-b.rect.width*b.rect.height);
        drag.sprintDrop={source:source.id,frames,revision:current.revision};
      }
    }
  }
  if(kind==='note'){
    drag.sticky=sticky;
    drag.note=visibleNotes().find(note=>note.id===sticky.dataset.note);
    drag.noteOrigin=notePoint(drag.note);
  }
  if(kind==='frame')Object.assign(drag,frameDraft(el,grip.closest('[data-frame]')));
  if(kind==='draw')drag.start=pointInWorld(el,event.clientX,event.clientY);
});
document.addEventListener('pointermove',event=>{
  if(!drag||drag.pointer!==event.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  if(!drag.moved){
    drag.moved=true;
    drag.el.setPointerCapture(event.pointerId);
    drag.el.classList.add('dragging');
    if(drag.kind==='item'&&!drag.embedded)drag.node.classList.add('item-dragging');
    if(drag.embedded&&drag.kind==='item'){
      drag.ghost=drag.embedded.cloneNode(true);
      drag.ghost.removeAttribute('data-embedded-task');
      drag.ghost.classList.add('packet-task-ghost');
      drag.ghost.setAttribute('aria-hidden','true');
      drag.ghost.tabIndex=-1;
      document.body.append(drag.ghost);
    }
    if(drag.kind==='draw'){
      drag.preview=document.createElement('div');
      drag.preview.className='frame-preview';
      drag.el.querySelector('.canvas-grid').append(drag.preview);
    }
  }
  if(drag.kind==='link'){previewLink(drag,event);return;}
  const c=camera();
  if(drag.kind==='pan'){c.x=drag.origin[0]+dx;c.y=drag.origin[1]+dy;paintCamera();}
  if(drag.kind==='note'){
    drag.notePosition={x:drag.noteOrigin.x+dx/c.zoom,y:drag.noteOrigin.y+dy/c.zoom};
    paintNote(drag.sticky,drag.notePosition);
  }
  if(drag.kind==='item'){
    if(drag.ghost)Object.assign(drag.ghost.style,{left:event.clientX+12+'px',top:event.clientY+12+'px'});
    else place(drag.node,[canvasCoordinate(drag.origin[0]+dx/c.zoom),canvasCoordinate(drag.origin[1]+dy/c.zoom)]);
    if(canCreateProjectItem(current.data,project(),actor)){
      const overTrash=showCanvasTrash(event);
      if(drag.task&&!overTrash)taskDropTarget(event,drag);
      else for(const frame of drag.el.querySelectorAll('.drop-target'))frame.classList.remove('drop-target');
    }
  }
  if(drag.kind==='frame-resize')drag.box=resizeCanvasFrame(drag,dx/c.zoom,dy/c.zoom);
  if(drag.kind==='frame'){
    drag.offset=[canvasCoordinate(drag.frame.x+dx/c.zoom)-drag.frame.x,canvasCoordinate(drag.frame.y+dy/c.zoom)-drag.frame.y];
    translateFrame(drag,...drag.offset);
  }
  if(drag.kind==='draw'){
    drag.box=boxBetween(drag.start,pointInWorld(drag.el,event.clientX,event.clientY));
    drag.preview.style.cssText=frameStyle(drag.box);
  }
});
function finishDrag(event,cancelled=false) {
  if(!drag||drag.pointer!==event.pointerId)return;
  const g=drag;drag=null;g.el.classList.remove('dragging');
  g.node?.classList.remove('item-dragging');
  if(!g.moved)return;
  skipClick=true;setTimeout(()=>{skipClick=false;},0);
  if(g.kind==='link'){
    g.line?.remove();
    for(const node of g.el.querySelectorAll('.connector-target'))node.classList.remove('connector-target');
    if(!cancelled){
      const target=canvasItemAt(g.el,event.clientX,event.clientY);
      if(g.moveEnd||linkEnd)editCanvasLink(g.moveEnd||linkEnd,target);
      else connectCanvasItems(g.source,target);
    }
    return;
  }
  if(g.kind==='item'){
    const dropped=!cancelled&&canCreateProjectItem(current.data,project(),actor)&&showCanvasTrash(event);
    const editableTask=!cancelled&&!dropped&&g.task&&canCreateProjectItem(current.data,project(),actor);
    const parent=editableTask?taskDropTarget(event,g):null;
    for(const frame of g.el.querySelectorAll('.drop-target'))frame.classList.remove('drop-target');
    g.ghost?.remove();
    hideCanvasTrash();
    if(cancelled){if(!g.embedded)place(g.node,g.origin);}
    else if(dropped){
      if(!g.embedded)place(g.node,g.origin);
      archiveCanvasItem(g.task?.id||g.node.dataset.node,true);
    }else if(g.sprintDrop){
      const target=document.elementFromPoint(event.clientX,event.clientY);
      const inBacklog=target?.closest('#canvas-backlog');
      if(!inBacklog&&!target?.closest('#canvas')){place(g.node,g.origin);return;}
      const sprintId=inBacklog?null:sprintCardDrop(g,event);
      if(sprintId!==g.sprintDrop.source)moveSprintCard(g,sprintId);
      else savePosition(g.node,g.origin,positions.get(g.node.dataset.node));
    }else if(editableTask&&(parent||g.embedded)){
      if(!g.embedded||parent!==g.node.dataset.node)placeTaskInPackage(g,parent,event);
    }else if(!g.embedded)savePosition(g.node,g.origin,positions.get(g.node.dataset.node));
  }
  if(g.kind==='note'){
    if(cancelled)paintNote(g.sticky,g.noteOrigin);
    else moveNote(g.sticky,g.note,g.noteOrigin,g.notePosition);
  }
  if(g.kind==='frame-resize'){
    if(cancelled){
      g.frameEl.style.width=g.frame.width+'px';
      g.frameEl.style.height=g.frame.height+'px';
    }else commitCanvasFrameSize(g,g.box);
  }
  if(g.kind==='frame'){
    if(cancelled)translateFrame(g,0,0);
    else commitFrame(g,...g.offset);
  }
  if(g.kind==='draw'){
    g.preview.remove();
    if(!cancelled)createFrame(g.el,g.box);
  }
}
document.addEventListener('pointerup',event=>finishDrag(event));
document.addEventListener('pointercancel',event=>finishDrag(event,true));
document.addEventListener('wheel',event=>{
  if(!event.target.closest('#canvas'))return;
  event.preventDefault();
  if(event.ctrlKey||event.metaKey)zoomCanvas(camera().zoom*Math.exp(-event.deltaY*.008),event.clientX,event.clientY);
  else {camera().x-=event.deltaX;camera().y-=event.deltaY;paintCamera();}
},{passive:false});
document.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.isComposing&&event.target.matches('#item-form .checklist-title:not([readonly])')){
    event.preventDefault();
    const row=event.target.closest('.checklist-row');
    if(!event.target.value.trim())return;
    if(!row.nextElementSibling){
      row.insertAdjacentHTML('afterend',row.classList.contains('review-check-row')?
        reviewCheckRow({title:'',done:false},true):checklistRow({title:'',done:false},true));
    }
    row.nextElementSibling.querySelector('.checklist-title').focus();
    return;
  }
  if((event.metaKey||event.ctrlKey)&&!event.shiftKey&&event.key.toLowerCase()==='z'&&!dialog.open&&section==='project'&&view==='Canvas'&&project()&&!event.target.closest('input,textarea,select,[contenteditable=true]')){
    event.preventDefault();
    undoCanvasAction();
    return;
  }
  if(event.key==='Escape'&&event.target.closest('#canvas-item-picker')){
    const picker=event.target.closest('#canvas-item-picker');
    const column=picker.dataset.kanbanStatus;
    picker.remove();
    const trigger=column?'[data-action="kanban-item-picker"][data-id="'+CSS.escape(column)+'"]':
      '[data-action="'+(view==='Gantt'?'gantt-item-picker':'canvas-item-picker')+'"]';
    document.querySelector(trigger)?.focus();
    return;
  }
  if(event.key==='Escape'&&event.target.closest('#canvas-item-draft')&&!savingPosition){cancelCanvasItem();return;}
  if(event.key==='Escape'&&event.target.closest('#inline-note')){event.preventDefault();noteDraft=null;render();return;}
  if(dialog.open||!document.querySelector('#canvas')||event.target.matches('input,textarea,select'))return;
  if(event.key==='Escape'&&(insertion||mode==='frame'||mode==='note'||mode==='link')){insertion=null;setMode('select');return;}
  if(event.key==='Enter'&&event.target.id==='canvas'&&(insertion||mode==='note')){
    const rect=event.target.getBoundingClientRect(), x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    event.preventDefault();
    if(insertion)insertAt(event.target,x,y);
    else noteEditor(event.target,x,y);
    return;
  }
  const grip=event.target.closest('.frame-grip');
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
  const node=event.target.closest('[data-node]');
  if(grip&&dir&&event.altKey&&!savingPosition){
    event.preventDefault();commitFrame(frameDraft(grip.closest('#canvas'),grip.closest('[data-frame]')),dir[0]*12,dir[1]*12);
  }else if(node&&dir&&event.altKey&&!savingPosition&&!event.target.closest('[data-embedded-task]')){
    event.preventDefault();const origin=positions.get(node.dataset.node);
    savePosition(node,origin,[origin[0]+dir[0]*12,origin[1]+dir[1]*12]);
  }else if(dir&&event.target.id==='canvas'){
    event.preventDefault();camera().x-=dir[0]*50;camera().y-=dir[1]*50;paintCamera();
  }else if(event.key==='v')setMode('select');
  else if(event.key==='l')setMode('link');
  else if(event.key==='h'){insertion=null;setMode('pan');}
  else if(event.key==='f'){insertion=null;setMode('frame');}
});
const artifactTypes=new Set(['charter','deliverable','project_goal','product_goal','sprint_goal','product_backlog','sprint_backlog','increment','budget','stakeholders']);
const itemCategoryNames={artifact:'Artefakte',work:'Arbeit & Steuerung'};
const itemListMultiLabels={types:'Typ',competency:'Kompetenzen',responsibility:'Verantwortlichkeiten'};
const itemListFilters={category:'all',sort:'default',types:new Set(),competency:new Set(),responsibility:new Set(),status:'',due:'',person:''};
function itemListMultiLabel(key) {
  const count=itemListFilters[key].size;
  return itemListMultiLabels[key]+' ('+(count?count+' ausgewählt':'alle')+')';
}
function itemListMultiFilter(key,options) {
  return '<details class="item-type-filter" name="item-list-filters"><summary><span data-item-list-summary="'+key+'">'+itemListMultiLabel(key)+'</span></summary>'+
    '<fieldset><legend>'+itemListMultiLabels[key]+' auswählen</legend>'+
    (options.length?options.map(([id,label])=>'<label class="check"><input type="checkbox" data-item-list-multi="'+key+'" value="'+e(id)+'"'+
      (itemListFilters[key].has(id)?' checked':'')+'>'+label+'</label>').join(''):'<p class="muted">Keine Auswahl verfügbar.</p>')+
    b('Auswahl leeren','item-list-clear-multi','data-id="'+key+'"','text-button')+'</fieldset></details>';
}
const itemListCategory=item=>artifactTypes.has(item.type)?'artifact':'work';

function itemListAssignees(item,packages) {
  return [...new Set([item.assignee,item.responsible,item.projectLead,...(packages.get(item.id)||[])].filter(Boolean))];
}

function listView() {
  const all=items();
  const types=[...new Set(all.map(item=>item.type))].sort((a,b)=>typeNames[a].localeCompare(typeNames[b],'de'));
  const options={default:'Projektreihenfolge',category:'Kategorie',type:'Item-Typ',title:'Titel'};
  const selectOptions=(choices,selected)=>Object.entries(choices).map(([key,label])=>
    '<option value="'+e(key)+'"'+(key===selected?' selected':'')+'>'+e(label)+'</option>').join('');
  const people=Object.fromEntries(projectPeople(current.data,project()).sort((a,b)=>a.name.localeCompare(b.name,'de')).map(person=>[person.id,person.name]));
  return '<section class="item-list">'+(itemListFilters.attention?'<p class="item-attention-filter">Items mit Handlungsbedarf</p>':'')+'<div class="item-list-controls"><div class="button-row" role="group" aria-label="Kategorien">'+
    Object.entries({all:'Alle Items',...itemCategoryNames}).map(([key,label])=>b(e(label)+' ('+
      (key==='all'?all.length:all.filter(item=>itemListCategory(item)===key).length)+')','item-list-filter',
      'data-id="'+key+'" aria-pressed="'+(itemListFilters.category===key)+'"','button')).join('')+
    '</div><label>Sortieren nach<select data-item-list-setting="sort">'+selectOptions(options,itemListFilters.sort)+'</select></label></div>'+
    (section==='project'?'':'<details class="nb-refine"'+(itemListFilters.types.size||itemListFilters.competency.size||itemListFilters.responsibility.size||itemListFilters.status||itemListFilters.person||itemListFilters.due?' open':'')+'><summary>Listenfilter</summary><div class="item-list-refinements">'+itemListMultiFilter('types',types.map(type=>[type,e(typeNames[type])]))+
    ['competency','responsibility'].map(kind=>itemListMultiFilter(kind,companyTags(current.data).filter(tag=>tag.kind===kind)
      .sort((a,b)=>a.name.localeCompare(b.name,'de')).map(tag=>[tag.id,tagPill(tag)]))).join('')+
    '<label>Status<select data-item-list-setting="status">'+selectOptions({'':'Alle Status',...statusNames},itemListFilters.status)+'</select></label>'+
    '<label>Zugewiesen an<select data-item-list-setting="person">'+selectOptions({'':'Alle Personen',unassigned:'Nicht zugewiesen',...people},itemListFilters.person)+'</select></label>'+
    quickFilters('item',itemListFilters.person===actor,itemListFilters.due)+b('Filter zurücksetzen','item-list-clear','','text-button')+'</div></details>')+
    '<div data-item-list-results>'+itemListResults()+'</div></section>';
}
function itemListResults() {
  const all=items();
  const packages=new Map();
  const tasks=new Map(all.filter(item=>item.type==='task'&&item.assignee).map(item=>[item.id,item.assignee]));
  for(const link of project().links){
    if(link.type!=='contains'||!tasks.has(link.target))continue;
    if(!packages.has(link.source))packages.set(link.source,[]);
    packages.get(link.source).push(tasks.get(link.target));
  }
  const {category,types,competency,responsibility,status:statusFilter,person,sort}=itemListFilters;
  const candidates=all.filter(i=>section!=='project'||stMatch(i)).filter(item=>{
    if(section==='project')return true;
    if(itemListFilters.attention&&!projectAttention(item))return false;
    if(category!=='all'&&itemListCategory(item)!==category)return false;
    if(types.size&&!types.has(item.type))return false;
    if(statusFilter&&statusFilter!==item.status)return false;
    if(competency.size||responsibility.size){
      const ids=entityTagIds(current.data,item);
      if(competency.size&&!ids.some(id=>competency.has(id)))return false;
      if(responsibility.size&&!ids.some(id=>responsibility.has(id)))return false;
    }
    if(!person)return true;
    const ids=itemListAssignees(item,packages);
    return person==='unassigned'?!ids.length:ids.includes(person);
  });
  const shown=section==='project'?candidates:filterByDueDate(candidates,itemListFilters.due);
  const collator=new Intl.Collator('de');
  if(sort==='category')shown.sort((a,b)=>collator.compare(itemListCategory(a),itemListCategory(b))||collator.compare(a.title,b.title));
  if(sort==='type')shown.sort((a,b)=>collator.compare(typeNames[a.type],typeNames[b.type])||collator.compare(a.title,b.title));
  if(sort==='title')shown.sort((a,b)=>collator.compare(a.title,b.title));
  return '<p class="muted item-list-count" role="status">'+shown.length+' von '+all.length+' Items</p>'+
    (shown.length?table(['Item','Typ','Kategorie','Status','Zuständig','Soll-Datum','Kompetenzen','Verantwortlichkeiten'],shown.map(i=>[
      b(e(i.title),'item','data-id="'+e(i.id)+'"','text-button'),e(typeNames[i.type]),e(itemListCategory(i)==='artifact'?'Artefakt':itemCategoryNames.work),
      status(i)+riskIndicator(i),itemListAssignees(i,packages).map(id=>personLink(id)).join(', ')||'Nicht zugewiesen',itemDateMarkup(i),
      tagPills(i,'competency')||'—',tagPills(i,'responsibility')||'—'
    ])):'<p class="muted">Keine Items passen zu den gewählten Filtern.</p>');
}
function refreshItemList() {
  const scope=(dialog.open?dialog:app).querySelector('.item-list');
  if(!scope)return;
  scope.querySelector('[data-action="item-mine"]')?.setAttribute('aria-pressed',String(itemListFilters.person===actor));
  for(const button of scope.querySelectorAll('[data-action="item-due"]'))button.setAttribute('aria-pressed',String(button.dataset.id===itemListFilters.due));
  if(section==='artifacts')for(const tab of app.querySelectorAll('.section-tab'))tab.setAttribute('aria-pressed',String(tab.dataset.view===itemListFilters.category));
  scope.querySelector('[data-item-list-results]').innerHTML=itemListResults();
  for(const summary of scope.querySelectorAll('[data-item-list-summary]'))summary.textContent=itemListMultiLabel(summary.dataset.itemListSummary);
  for(const button of scope.querySelectorAll('[data-action="item-list-filter"]'))button.setAttribute('aria-pressed',String(button.dataset.id===itemListFilters.category));
}
const kanbanStatuses=['todo','in_progress','blocked','review','done'];
let kanbanDrag=null, kanbanSaving=false, kanbanSprintFilter=null, kanbanScrumLevel="stories";
let kanbanMine=false, kanbanDue='';
function quickFilters(scope,mine,due){
  const toggle=(label,action,id,pressed)=>b(label,scope+'-'+action,
    'data-id="'+id+'" aria-pressed="'+pressed+'"','kanban-filter-control');
  return '<div class="quick-filters" role="group" aria-label="Zuweisung und Fälligkeit">'+
    toggle('Mir zugewiesen','mine','',mine)+
    toggle('Als Nächstes fällig','due','next',due==='next')+
    toggle('Überfällig','due','overdue',due==='overdue')+'</div>';
}
function filterByDueDate(cards,filter){
  if(!filter)return cards;
  if(filter==='overdue')return cards.filter(itemOverdue);
  const today=scheduleDay(scheduleToday());
  let nearest=Infinity;
  const upcoming=cards.filter(item=>{
    const day=scheduleDay(itemDueDate(item));
    if(!hasOpenDeadline(item)||!Number.isFinite(day)||day<today)return false;
    nearest=Math.min(nearest,day);
    return true;
  });
  return upcoming.filter(item=>scheduleDay(itemDueDate(item))===nearest);
}
function kanban() {
  const active=items();
  const charter=active.find(item=>item.type==='charter');
  const goals=active.filter(item=>item.type==='project_goal'||item.type==='product_goal');
  const p=project();
  const sprints=p.method==='agile'?active.filter(item=>item.type==='sprint'):[];
  const runningSprint=sprints.find(entry=>entry.status==='in_progress');
  if(kanbanSprintFilter===null)kanbanSprintFilter=runningSprint?.id||'';
  const sprint=sprints.find(entry=>entry.id===kanbanSprintFilter);
  const candidates=kanbanItems(p).filter(stMatch).filter(item=>!kanbanMine||[item.assignee,item.responsible].includes(actor)).filter(item=>p.method!=='agile'||(
    (kanbanScrumLevel==='tasks'?item.type==='task':['user_story','spike','increment'].includes(item.type)||item.type==='task'&&!scrumParentStory(p,item))&&
    (!sprint||scrumSprintId(p,item)===sprint.id)
  ));
  const work=filterByDueDate(candidates,kanbanDue);
  const sprintGoal=sprint&&active.find(item=>item.id===sprint.sprintGoalId||item.type==='sprint_goal'&&item.sprintId===sprint.id);
  const filterButton=(label,action,id,active)=>b(e(label),action,
    'data-id="'+e(id)+'" aria-pressed="'+active+'"','kanban-filter-control');
  const filters=quickFilters('kanban',kanbanMine,kanbanDue);
  const runner=icon('play-fill');
  const sprintState=entry=>entry.status==='in_progress'?'Läuft':entry.status==='done'?'Abgeschlossen':'Geplant';
  const filter=p.method==='agile'?'<div class="kanban-sprint-filter">'+
    '<div class="kanban-sprint-context">'+(sprint?
      '<strong>'+itemLink(sprint)+'</strong>'+(sprint.status==='in_progress'?sprintRunningMark(sprint):'<span class="muted">'+sprintState(sprint)+'</span>')+
      (sprintGoal?'<span class="muted">Sprint-Ziel / '+itemLink(sprintGoal)+'</span>':''):
      '<span class="muted">Alle Sprints und ungeplante Items</span>')+'</div>'+
    '<div class="kanban-filter-buttons">'+(runningSprint?b(runner+' Aktueller Sprint','kanban-sprint',
      'data-id="'+e(runningSprint.id)+'" aria-pressed="'+(sprint===runningSprint)+'" title="'+e(runningSprint.title)+'"','kanban-filter-control'):'')+
    '<details class="kanban-sprint-picker"><summary class="kanban-filter-control"><span>'+
      e(sprint&&sprint!==runningSprint?sprint.title:'Sprints')+'</span>'+
      icon('down')+'</summary>'+
    '<div class="kanban-sprint-options">'+b('Alle Sprints','kanban-sprint','data-id="" aria-current="'+!sprint+'"','kanban-sprint-option')+
    sprints.map(entry=>b('<span>'+e(entry.title)+'</span><small>'+sprintState(entry)+'</small>','kanban-sprint',
      'data-id="'+e(entry.id)+'" aria-current="'+(entry===sprint)+'"','kanban-sprint-option')).join('')+'</div></details>'+
    '<div class="kanban-filter-level" role="group" aria-label="Kanban-Ebene">'+
    filterButton('Stories','kanban-level','stories',kanbanScrumLevel==='stories')+
    filterButton('Aufgaben','kanban-level','tasks',kanbanScrumLevel==='tasks')+'</div>'+filters+'</div></div>':
    '<div class="kanban-person-filter">'+filters+'</div>';
  const canCreate=canCreateProjectItem(current.data,project(),actor)&&sprint?.status!=='done';
  const anchorLink=item=>b(e(item.title),'item','data-id="'+e(item.id)+'"','kanban-context-link text-button');
  const totals=projectBudget(project());
  const stakeholderId=active.find(item=>item.type==='stakeholders')?.id||charter?.id;
  const budgetValues=[['Soll',money(totals.target)],['Plan',totals.planned==null?'—':money(totals.planned)],['Ist',money(totals.actual)]];
  const context='<div class="kanban-context" aria-label="Projektgrundlagen">'+
    '<section class="kanban-context-box"><h2>'+icon('document')+' Projektauftrag</h2>'+
      (charter?anchorLink(charter)+'<div class="kanban-context-footer"><span>'+e(formatDate(project().deadline))+'</span>'+
        b('Stakeholder','stakeholder-map','data-id="'+e(stakeholderId)+'"','text-button')+'</div>':'<p class="muted">Kein Projektauftrag hinterlegt</p>')+
    '</section><section class="kanban-context-box"><h2>'+
      (charter?b(icon('budget')+' Budget','project-budget','data-id="'+e(charter.id)+'"','kanban-context-budget text-button'):icon('budget')+' Budget')+'</h2>'+
      '<dl class="kanban-budget-metrics">'+budgetValues.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+e(value)+'</dd></div>').join('')+'</dl>'+
    '</section><section class="kanban-context-box"><h2>'+icon(typeIcons[goals[0]?.type]||'target')+' Ziel</h2>'+
      (goals.length?goals.map(goal=>anchorLink(goal)+(goal.successCriteria?.[0]?'<p class="muted">'+e(criterionLabel(goal.successCriteria[0]))+'</p>':'')).join(''):'<p class="muted">Kein Ziel hinterlegt</p>')+
    '</section></div>';
  return (stModules().some(m=>m.type==='finances')?'<details class="nb-context"><summary>Projektgrundlagen</summary>'+context+'</details>':'')+filter+
    '<div class="kanban">'+kanbanStatuses.map(id=>{
      const column=work.filter(item=>item.status===id||id==='todo'&&!statusNames[item.status]);
      const add=b(icon('plus-lg'),'kanban-item-picker',
        'data-id="'+id+'" aria-label="Item in '+e(statusNames[id])+' anlegen" aria-haspopup="true" '+
        (canCreate?'title="Item anlegen"':'disabled title="Du hast keine Berechtigung, Items anzulegen"'),'tool kanban-add');
      const jump='<select class="ux-lane" aria-label="Spalte wechseln">'+stOptions(kanbanStatuses.map(key=>[key,statusNames[key]]),id)+'</select>';
      return '<section data-kanban-status="'+id+'"><header class="kanban-column-heading"><h2>'+statusNames[id]+'<span class="ux-lane-mark">'+icon('chevron-down')+'</span>'+jump+
        ' <span class="kanban-count">'+column.length+'</span></h2>'+add+'</header>'+
        column.map(item=>kanbanCard(item,canCreate)).join('')+(column.length?'':'<p class="kanban-empty">Keine Items</p>')+'</section>';
    }).join('')+'</div>';
}
function kanbanCard(item,canCreate){
  const canMove=canMoveKanbanItem(project(),item,actor);
  return projectWorkCard(item,'kanban-card',(canMove?' data-kanban-move="true"':'')+
    (canMove||canCreate?' draggable="true" title="Karte ziehen"':''));
}
function projectWorkCard(item,extraClass='',attrs=''){
  const approval=item.type==='approval';
  const person=approval?activeApprovalStep(current.data,item)?.personId||item.responsible:item.responsible||item.assignee;
  const planned=item.dueOn||item.endsOn;
  const tasks=item.type==='work_package'?packageTasks(item.id):item.type==='user_story'?
    items().filter(task=>scrumParentStory(project(),task)?.id===item.id):[];
  const scrum=project().method==='agile';
  const story=scrum?scrumParentStory(project(),item):null;
  const epic=scrum?storyEpic(item,items()):null;
  const metadata=[item.type==='work_package'?packageAssignee(item,personLink):person?personLink(person):'Nicht zugewiesen',planned?e(formatDate(planned)):'',tasks.length?
    tasks.filter(task=>task.status==='done').length+'/'+tasks.length+' Aufgaben':'',itemLink(story),itemLink(epic),scrum&&item.estimate!=null?'Schätzung '+e(item.estimate):''].filter(Boolean).join(' / ');
  return actionCard('<span class="kanban-card-heading"><span class="kanban-card-label">'+icon(typeIcons[item.type])+
    e(typeNames[item.type])+'</span>'+
    '<span class="item-state-tags">'+(extraClass==='kanban-card'&&kanbanStatuses.includes(item.status)?'':status(item))+overdueTag(item)+riskIndicator(item)+'</span></span><strong>'+e(item.title)+'</strong>'+
    (metadata?'<span class="kanban-card-meta">'+metadata+'</span>':''),
    'item','data-id="'+e(item.id)+'"'+attrs,'project-work-card '+extraClass);
}
function clearKanbanDrag(){
  app.querySelector('.kanban-drop-target')?.classList.remove('kanban-drop-target');
  app.querySelector('[data-kanban-placement]')?.removeAttribute('data-kanban-placement');
  kanbanDrag?.card.classList.remove('is-dragging');
  kanbanDrag=null;
}
async function moveKanbanItem(id,status,revision,restoreFocus=false,order=null){
  if(kanbanSaving||!kanbanStatuses.includes(status))return;
  kanbanSaving=true;
  const before=projectId;
  const saved=await update(order?{action:'kanban_reorder',itemId:id,...order}:{action:'kanban_status',itemId:id,status},revision,false);
  kanbanSaving=false;
  if(!saved||projectId!==before)return;
  const boardScroll=app.querySelector('.kanban')?.scrollLeft||0;
  const pageScroll=app.querySelector('.alternate')?.scrollTop||0;
  render();
  if(view==='Kanban'){
    app.querySelector('.kanban').scrollLeft=boardScroll;
    app.querySelector('.alternate').scrollTop=pageScroll;
  }
  if(restoreFocus&&view==='Kanban')app.querySelector('.kanban-card[data-id="'+CSS.escape(id)+'"]')?.focus();
}
document.addEventListener('dragstart',event=>{
  const card=event.target.closest('.kanban-card[draggable="true"]');
  if(!card)return;
  if(kanbanSaving){event.preventDefault();return;}
  kanbanDrag={id:card.dataset.id,status:card.closest('[data-kanban-status]').dataset.kanbanStatus,
    projectId,revision:current.revision,card};
  event.dataTransfer.effectAllowed='move';
  event.dataTransfer.setData('text/plain',card.dataset.id);
  card.classList.add('is-dragging');
});
function kanbanDrop(event){
  const column=event.target.closest('[data-kanban-status]');
  if(!column||kanbanDrag.projectId!==projectId)return null;
  const status=column.dataset.kanbanStatus;
  if(status!==kanbanDrag.status)return kanbanDrag.card.dataset.kanbanMove?{column,status}:null;
  const cards=[...column.querySelectorAll('.kanban-card')].filter(card=>card!==kanbanDrag.card);
  const next=cards.find(card=>{
    const {top,height}=card.getBoundingClientRect();
    return event.clientY<top+height/2;
  });
  const target=next||cards.at(-1);
  return target?{column,status,target,placement:next?'before':'after'}:null;
}
document.addEventListener('dragover',event=>{
  if(!kanbanDrag)return;
  const drop=kanbanDrop(event);
  app.querySelector('.kanban-drop-target')?.classList.remove('kanban-drop-target');
  app.querySelector('[data-kanban-placement]')?.removeAttribute('data-kanban-placement');
  if(!drop)return;
  event.preventDefault();
  event.dataTransfer.dropEffect='move';
  if(drop.target)drop.target.dataset.kanbanPlacement=drop.placement;
  else drop.column.classList.add('kanban-drop-target');
});
document.addEventListener('drop',event=>{
  if(!kanbanDrag)return;
  const drop=kanbanDrop(event);
  const {id,revision}=kanbanDrag;
  clearKanbanDrag();
  if(!drop)return;
  event.preventDefault();
  const order=drop.target?{targetId:drop.target.dataset.id,placement:drop.placement}:null;
  moveKanbanItem(id,drop.status,revision,false,order);
});
document.addEventListener('dragend',clearKanbanDrag);
document.addEventListener('keydown',event=>{
  if(!event.altKey||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  const card=event.target.closest('.kanban-card[draggable="true"]');
  if(!card?.dataset.kanbanMove)return;
  event.preventDefault();
  const status=card.closest('[data-kanban-status]').dataset.kanbanStatus;
  const target=kanbanStatuses[kanbanStatuses.indexOf(status)+(event.key==='ArrowLeft'?-1:1)];
  if(target)moveKanbanItem(card.dataset.id,target,current.revision,true);
});
let scheduleBaselineVersion=null;
const scheduleDateFormatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'});
const scheduleToday=()=>scheduleDateFormatter.format(new Date());
const formatScheduleDay=day=>formatDate(scheduleDate(day));
function previewScheduleEnd(project){
  const {end}=projectSchedule(project,scheduleToday());
  return Number.isFinite(end)?formatScheduleDay(end):'Offen';
}
function scheduleDelta(days){
  return days===0?'Termingerecht':Math.abs(days)+' '+(Math.abs(days)===1?'Tag':'Tage')+(days>0?' später':' früher');
}
function scheduleBaselineDialog(){
  const previous=project().scheduleBaselines?.at(-1);
  modal={kind:'schedule-baseline'};
  showModal(previous?'Neue Baseline':'Baseline festschreiben',
    '<form id="schedule-baseline-form" class="panel-body gantt-editor">'+
    '<div class="gantt-editor-context"><span class="muted">Projektziel</span><strong>'+e(formatDate(project().deadline))+'</strong></div>'+
    '<p class="muted">Die Baseline speichert die aktuellen Termine und Abhängigkeiten.'+
    (previous?' Version '+e(previous.version)+' bleibt im Gantt verfügbar.':'')+'</p>'+
    (previous?'<label>Grund für die neue Baseline<textarea name="reason" maxlength="500" rows="3" required></textarea></label>':'')+
    '<div class="gantt-editor-actions">'+b('Abbrechen','close','','button')+
    '<button class="button primary">Baseline festschreiben</button></div></form>');
}
let ganttDrag=null, ganttSaving=false, ganttSkipClick=null, ganttLinkMode=false, ganttLinkSource=null;
async function pickGanttLink(id){
  if(ganttSaving)return;
  if(!ganttLinkSource||ganttLinkSource===id){
    ganttLinkSource=ganttLinkSource===id?null:id;
    paintGanttLinkMode();
    return;
  }
  ganttSaving=true;
  const saved=await update({action:'dependency_add',itemId:id,sourceId:ganttLinkSource},current.revision,false);
  ganttSaving=false;
  if(saved){
    ganttLinkSource=null;
    render();
  }
}
function paintGanttLinkMode(){
  const toolbar=app.querySelector('.gantt-toolbar');
  if(!toolbar)return;
  toolbar.querySelector('[data-action="gantt-select-mode"]').setAttribute('aria-pressed',String(!ganttLinkMode));
  toolbar.querySelector('[data-action="gantt-link-mode"]').setAttribute('aria-pressed',String(ganttLinkMode));
  const hint=toolbar.querySelector('.gantt-hint');
  hint.hidden=!ganttLinkMode;
  hint.textContent=ganttLinkMode?(ganttLinkSource?'Nachfolger auswählen':'Vorgänger auswählen'):'';
  const chart=app.querySelector('.gantt');
  chart.classList.toggle('is-linking',ganttLinkMode);
  chart.querySelectorAll('[data-action="item"]').forEach(button=>{
    button.classList.toggle('gantt-link-source',ganttLinkMode&&button.dataset.id===ganttLinkSource);
  });
}

function canMoveGantt(item){
  if(item.type==='charter')return false;
  const parent=project().links.find(link=>link.target===item.id&&link.type==='contains'&&
    items().some(candidate=>candidate.id===link.source&&candidate.type==='work_package'));
  return [charterItem()?.projectLead,'lea',item.assignee,item.responsible,item.projectLead,
    items().find(candidate=>candidate.id===parent?.source)?.responsible].includes(actor);
}
function ganttDependencyDialog(link){
  modal={kind:'gantt-dependency',link};
  const options=value=>'<option value="">Item auswählen</option>'+items().map(item=>
    '<option value="'+e(item.id)+'" '+(item.id===value?'selected':'')+'>'+e(item.title)+'</option>').join('');
  const target=items().find(item=>item.id===link?.target);
  const controlled=target?.requiredApprovalIds?.includes(link?.source)||
    target?.type==='milestone'&&target.deliverableIds?.includes(link?.source);
  showModal(link?'Abhängigkeit bearbeiten':'Abhängigkeit hinzufügen',
    '<form id="gantt-dependency-form" class="panel-body gantt-editor">'+
    '<div class="gantt-link-fields"><label>Vorgänger<select name="source" required '+(controlled?'disabled':'')+'>'+options(link?.source)+'</select></label>'+
    '<span aria-hidden="true">'+bootstrapIcon('arrow-right')+'</span>'+
    '<label>Nachfolger<select name="target" required '+(controlled?'disabled':'')+'>'+options(link?.target)+'</select></label></div>'+
    (controlled?'<p class="muted">Diese Verbindung wird am Meilenstein oder über die Pflichtfreigaben verwaltet.</p>':
      '<div class="gantt-editor-actions">'+(link?b('Entfernen','gantt-remove-link','','text-button gantt-remove-link'):'')+
      b('Abbrechen','close','','button')+'<button class="button primary">'+(link?'Speichern':'Verknüpfen')+'</button></div>')+'</form>');
}
function ganttLinksDialog(){
  modal={kind:'gantt-links'};
  const {links}=projectSchedule(project(),scheduleToday()).plan;
  const titles=new Map(items().map(item=>[item.id,item.title]));
  const rows=links.filter(link=>titles.has(link.source)&&titles.has(link.target)).map(link=>[
    e(titles.get(link.source)),'<span class="muted" aria-hidden="true">'+bootstrapIcon('arrow-right')+'</span>',e(titles.get(link.target)),
    b('Details','gantt-edit-link','data-source="'+e(link.source)+'" data-target="'+e(link.target)+'"','text-button')]);
  showModal('Abhängigkeiten','<div class="panel-body gantt-editor"><div class="gantt-editor-actions">'+b(bootstrapIcon('plus-lg')+' Abhängigkeit','gantt-add-link','','button primary')+'</div>'+(rows.length?table(['Vorgänger','','Nachfolger',''],rows):'<p>Für dieses Projekt sind noch keine Abhängigkeiten hinterlegt.</p>')+'</div>',true);
}
async function saveGanttDependency(command){
  const form=dialog.querySelector('#gantt-dependency-form');
  const buttons=[...form.querySelectorAll('button')];
  buttons.forEach(button=>button.disabled=true);
  if(await update(command,Number(form.dataset.revision||current.revision),false)){
    closeModal();
    render();
  }else if(form.isConnected)buttons.forEach(button=>button.disabled=false);
}
document.addEventListener('pointerdown',event=>{
  const bar=event.target.closest('.gantt-mark[data-schedule-item]');
  if(!bar||event.button!==0||ganttDrag||ganttRowDrag||ganttSaving||ganttLinkMode)return;
  ganttSkipClick=null;
  const scroll=bar.closest('.gantt-scroll');
  ganttDrag={bar,scroll,projectId,revision:current.revision,pointer:event.pointerId,
    x:event.clientX,scrollX:scroll.scrollLeft,perDay:Number(bar.closest('.gantt').dataset.pxPerDay),
    start:scheduleDay(bar.dataset.startsOn),end:scheduleDay(bar.dataset.endsOn),
    handle:event.target.dataset.handle||'move',move:0,left:parseFloat(bar.style.left),width:parseFloat(bar.style.width)};
  bar.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove',event=>{
  const drag=ganttDrag;
  if(!drag||drag.pointer!==event.pointerId)return;
  if(Math.abs(event.clientX-drag.x)<4&&drag.move===0)return;
  const {left,right}=drag.scroll.getBoundingClientRect();
  if(event.clientX>right-28)drag.scroll.scrollLeft+=16;
  else if(event.clientX<left+28)drag.scroll.scrollLeft-=16;
  const raw=Math.round((event.clientX-drag.x+drag.scroll.scrollLeft-drag.scrollX)/drag.perDay);
  const startMove=drag.handle==='end'?0:drag.handle==='start'?Math.min(raw,drag.end-drag.start):raw;
  const endMove=drag.handle==='start'?0:drag.handle==='end'?Math.max(raw,drag.start-drag.end):raw;
  drag.move=drag.handle==='end'?endMove:startMove;
  drag.nextStart=drag.start+startMove;
  drag.nextEnd=drag.end+endMove;
  drag.bar.style.left=drag.left+(Number.isFinite(drag.width)||!Number.isFinite(drag.end)?startMove:endMove)*drag.perDay+'px';
  if(Number.isFinite(drag.width))drag.bar.style.width=Math.max(5,drag.width+(endMove-startMove)*drag.perDay)+'px';
  drag.bar.classList.add('is-dragging');
  drag.bar.dataset.dragLabel=[drag.nextStart,drag.nextEnd].filter(Number.isFinite).map(formatScheduleDay).join(' – ');
});
async function endGanttDrag(event){
  const drag=ganttDrag;
  if(!drag||drag.pointer!==event.pointerId)return;
  ganttDrag=null;
  if(drag.bar.classList.contains('is-dragging'))ganttSkipClick=drag.bar;
  drag.bar.classList.remove('is-dragging');
  if(event.type==='pointerup'&&drag.move&&drag.projectId===projectId){
    ganttSaving=true;
    const command={action:'gantt_schedule',itemId:drag.bar.dataset.scheduleItem};
    if(Number.isFinite(drag.nextStart)&&drag.nextStart!==drag.start)command.startsOn=scheduleDate(drag.nextStart);
    if(Number.isFinite(drag.nextEnd)&&drag.nextEnd!==drag.end)command.dueOn=scheduleDate(drag.nextEnd);
    const saved=await update(command,drag.revision,false);
    ganttSaving=false;
    if(saved&&drag.projectId===projectId){render();return;}
  }
  drag.bar.style.left=drag.left+'px';
  drag.bar.style.width=Number.isFinite(drag.width)?drag.width+'px':'';
}
document.addEventListener('pointerup',endGanttDrag);
document.addEventListener('pointercancel',endGanttDrag);
document.addEventListener('click',event=>{
  if(ganttSkipClick&&ganttSkipClick.contains(event.target)){
    ganttSkipClick=null;
    event.stopImmediatePropagation();
    event.preventDefault();
  }
},true);
let ganttRowDrag=null;
function clearGanttDrop(){
  app.querySelector('[data-gantt-drop]')?.removeAttribute('data-gantt-drop');
}
async function reorderGanttRow(id,targetId,placement,revision,restoreFocus=false){
  if(ganttSaving||id===targetId)return;
  ganttSaving=true;
  const before=projectId;
  const saved=await update({action:'gantt_reorder',itemId:id,targetId,placement},revision,false);
  ganttSaving=false;
  if(!saved||projectId!==before)return;
  render();
  if(restoreFocus)app.querySelector('[data-gantt-row="'+CSS.escape(id)+'"] .gantt-row-grip')?.focus();
}
document.addEventListener('dragstart',event=>{
  const grip=event.target.closest('.gantt-row-grip');
  if(!grip||ganttSaving)return;
  const id=grip.closest('[data-gantt-row]').dataset.ganttRow;
  ganttRowDrag={id,revision:current.revision,projectId};
  event.dataTransfer.setData('text/plain',id);
  event.dataTransfer.effectAllowed='move';
});
document.addEventListener('dragover',event=>{
  if(!ganttRowDrag||ganttRowDrag.projectId!==projectId)return;
  const row=event.target.closest('[data-gantt-row]');
  clearGanttDrop();
  if(!row||row.dataset.ganttRow===ganttRowDrag.id)return;
  event.preventDefault();
  event.dataTransfer.dropEffect='move';
  const bounds=row.getBoundingClientRect();
  row.dataset.ganttDrop=event.clientY<bounds.top+bounds.height/2?'before':'after';
});
document.addEventListener('drop',event=>{
  if(!ganttRowDrag)return;
  const row=event.target.closest('[data-gantt-row][data-gantt-drop]');
  if(!row||ganttRowDrag.projectId!==projectId)return;
  event.preventDefault();
  const {id,revision}=ganttRowDrag;
  const {ganttRow,ganttDrop}=row.dataset;
  ganttRowDrag=null;
  clearGanttDrop();
  reorderGanttRow(id,ganttRow,ganttDrop,revision);
});
document.addEventListener('dragend',()=>{
  if(!ganttRowDrag)return;
  ganttRowDrag=null;
  clearGanttDrop();
});
document.addEventListener('keydown',event=>{
  if(!['ArrowUp','ArrowDown'].includes(event.key))return;
  const grip=event.target.closest('.gantt-row-grip');
  if(!grip)return;
  event.preventDefault();
  const row=grip.closest('[data-gantt-row]');
  const up=event.key==='ArrowUp';
  const target=up?row.previousElementSibling:row.nextElementSibling;
  if(target?.dataset.ganttRow)reorderGanttRow(row.dataset.ganttRow,target.dataset.ganttRow,up?'before':'after',current.revision,true);
});
function gantt() {
  const active=project();
  const day=scheduleDay;
  const {plan,forecast,unknown,latestKnown,end:projectEnd}=projectSchedule(active,scheduleToday());
  const versions=active.scheduleBaselines||[];
  const baseline=versions.find(version=>version.version===scheduleBaselineVersion)||versions.at(-1);
  const oldItems=new Map((baseline?.plan.items||[]).map(item=>[item.id,item]));
  const comparable=item=>active.method!=='agile'||['milestone','increment'].includes(item.type);
  const currentItems=new Map(items().map(item=>[item.id,item]));
  const planItems=new Map(plan.items.map(entry=>[entry.id,entry]));
  const rows=ganttItemOrder(active).filter(id=>planItems.has(id)&&stMatch(currentItems.get(id))).map(id=>{
    const entry=planItems.get(id);
    const item=currentItems.get(id);
    return {item,old:comparable(item)?oldItems.get(id):null,start:day(entry.startsOn),end:day(entry.endsOn)};
  });
  const canReorder=canCreateProjectItem(current.data,active,actor)||charterItem()?.projectLead===actor;
  const currentIds=new Set(rows.map(({item})=>item.id));
  for(const old of oldItems.values()){
    if(!currentItems.has(old.id)&&!currentIds.has(old.id)&&stMatch(old)&&comparable(old)&&(old.startsOn||old.endsOn)){
      rows.push({item:{...old,status:null},old,archive:true,start:NaN,end:NaN});
    }
  }
  const deadline=day(active.deadline);
  const baselineDeadline=day(baseline?.plan.deadline);
  const calendar=[day(active.startsOn),deadline,baselineDeadline,...rows.flatMap(({item,start,end,old})=>
    [start,end,day(old?.startsOn),day(old?.endsOn),forecast.get(item.id)?.end])].filter(Number.isFinite);
  const reference=Number.isFinite(deadline)?deadline:day(scheduleToday());
  const first=(calendar.length?Math.min(...calendar):reference)-2;
  const last=(calendar.length?Math.max(...calendar):reference)+3;
  const span=Math.max(14,last-first);
  const step=Math.max(7,7*Math.ceil(span/126));
  const width=Math.max(900,Math.ceil(span/step)*110);
  const rowHeight=76;
  const px=date=>Math.round((date-first)*width/span);
  const ticks=Array.from({length:Math.ceil(span/step)},(_,i)=>first+i*step);
  const axis=ticks.map(date=>'<span style="left:'+px(date)+'px">'+e(formatScheduleDay(date))+'</span>').join('');
  const grid=ticks.map(date=>'<line x1="'+px(date)+'" x2="'+px(date)+'" y1="0" y2="'+(rows.length*rowHeight)+'"/>').join('');
  const positions=new Map();
  function mark(item,start,end,variant,label){
    const startKnown=Number.isFinite(start), endKnown=Number.isFinite(end);
    if(!startKnown&&!endKnown)return '';
    const range=startKnown&&endKnown&&end>=start&&item.type!=='milestone';
    const from=px(range?start:endKnown?end:start);
    const to=range?Math.max(from+5,px(end+1)):from;
    const classes=['gantt-mark',range?'duration':item.type==='milestone'?'milestone':'point',variant||item.status,
      !variant&&item.criticalPath?'critical':'',
      !variant&&item.type==='work_package'&&packageAssignee(item)==='Nicht zugewiesen'?'unassigned':'',
      !variant&&itemOverdue(item)?'is-overdue':''].filter(Boolean).join(' ');
    const attrs=' class="'+classes+'" style="left:'+from+'px;'+(range?'width:'+(to-from)+'px;':'')+'" title="'+e(label)+'"';
    if(variant)return '<span'+attrs+' aria-hidden="true"></span>';
    const initial=item.type==='milestone'?'':item.startsOn||'';
    const due=item.dueOn||item.endsOn||'';
    const editable=(initial||due)&&!(range&&!due)&&canMoveGantt(item);
    const editAttrs=editable?' data-schedule-item="'+e(item.id)+'" data-starts-on="'+e(initial)+'" data-ends-on="'+e(due)+'"':'';
    const handles=editable&&range&&due?'<span class="gantt-handle start" data-handle="start" aria-hidden="true"></span><span class="gantt-handle end" data-handle="end" aria-hidden="true"></span>':'';
    return '<button type="button" data-action="item" data-id="'+e(item.id)+'"'+attrs+editAttrs+' aria-label="'+e(item.title+' – '+label+', '+(statusNames[item.status]||'Offen')+(itemOverdue(item)?', Überfällig':''))+'">'+
      (range?'<span class="gantt-mark-title">'+e(item.title)+'</span>':'')+handles+'</button>';
  }
  const content=rows.map(({item,start,end,old,archive},index)=>{
    const startKnown=Number.isFinite(start),endKnown=Number.isFinite(end);
    const dated=startKnown||endKnown;
    const range=startKnown&&endKnown&&item.type!=='milestone';
    const from=dated?px(range?start:endKnown?end:start):null;
    const to=range?Math.max(from+5,px(end+1)):from;
    if(dated)positions.set(item.id,{from,to,y:index*rowHeight+rowHeight/2});
    const dateText=range?formatScheduleDay(start)+' – '+formatScheduleDay(end):dated?formatScheduleDay(endKnown?end:start):'Ohne Termin';
    const estimate=forecast.get(item.id);
    const shifted=Number.isFinite(estimate?.end)&&estimate.end!==end;
    const compareEnd=day(old?.endsOn);
    const difference=Number.isFinite(estimate?.end)&&Number.isFinite(compareEnd)?scheduleDelta(estimate.end-compareEnd):'';
    const inferred=shifted?(estimate.done?'Abgeschlossen am ':'Prognose ')+formatScheduleDay(estimate.end):'';
    const showUnknown=estimate?.unknown.length&&(endKnown||comparable(item)&&old);
    const result=[inferred,showUnknown?'Termin offen':'',difference].filter(Boolean).join(' / ');
    const grip=canReorder&&!archive?b('<span aria-hidden="true">'+bootstrapIcon('grip-vertical')+'</span>','gantt-row-grip',
      'draggable="true" aria-label="'+e(item.title+' umsortieren')+'" title="Zeile ziehen oder mit ↑ und ↓ verschieben"','tool gantt-row-grip'):'';
    return '<div class="gantt-row"'+(!archive?' data-gantt-row="'+e(item.id)+'"':'')+'><div class="gantt-item'+(grip?' has-grip':'')+'">'+grip+'<div class="gantt-item-heading">'+(archive?'<strong>'+e(item.title)+'</strong>':
      b(e(item.title),'item','data-id="'+e(item.id)+'" title="'+e(item.title)+'"','text-button'))+
      (!archive?'<span class="item-state-tags">'+status(item)+overdueTag(item)+riskIndicator(item)+'</span>':'')+'</div>'+
      '<small title="'+e(result)+'">'+e(archive?'Nur in der Baseline':typeNames[item.type]+' / '+dateText)+'</small>'+
      (result?'<small class="gantt-result">'+e(result)+'</small>':'')+'</div><div class="gantt-cell">'+
      (old?mark(item,day(old.startsOn),compareEnd,'baseline','Baseline '+formatScheduleDay(compareEnd)):'')+
      mark(item,start,end,null,dateText)+(shifted?mark(item,estimate.start,estimate.end,'forecast',inferred):'')+'</div></div>';
  }).join('');
  const links=plan.links.filter(link=>positions.has(link.source)&&positions.has(link.target)).map(link=>{
    const from=positions.get(link.source), to=positions.get(link.target);
    const elbow=from.to+Math.max(9,(to.from-from.to)/2);
    const path='M'+from.to+' '+from.y+' H'+elbow+' V'+to.y+' H'+to.from;
    return '<path d="'+path+'" marker-end="url(#gantt-arrow)"/>'+
      '<path d="'+path+'" class="gantt-link-target" data-action="gantt-edit-link" data-source="'+e(link.source)+'" data-target="'+e(link.target)+'"/>';
  }).join('');
  const referenceEnd=baseline?baselineDeadline:deadline;
  const estimateText=Number.isFinite(projectEnd)?formatScheduleDay(projectEnd):'Offen';
  const difference=Number.isFinite(projectEnd)&&Number.isFinite(referenceEnd)?scheduleDelta(projectEnd-referenceEnd):'—';
  const causes=new Set(unknown);
  for(const {item} of rows){
    const result=forecast.get(item.id);
    for(const id of result?.delaySources||[])causes.add(id);
    const old=oldItems.get(item.id);
    if(comparable(item)&&old?.endsOn&&result?.end>day(old.endsOn)&&!result.delaySources?.length)causes.add(item.id);
  }
  const dateLine=(date,cls)=>Number.isFinite(date)?'<line class="'+cls+'" x1="'+px(date)+'" x2="'+px(date)+'" y1="0" y2="'+rows.length*rowHeight+'"/>':'';
  return '<section class="gantt-steering" aria-label="Projektsteuerung"><div class="gantt-steering-controls"><h2>Terminstand</h2><div class="gantt-baseline-controls">'+
    (baseline?'<label><span class="sr-only">Baseline wählen</span><select id="schedule-baseline">'+versions.slice().reverse().map(version=>
      '<option value="'+version.version+'" '+(version===baseline?'selected':'')+'>Baseline '+version.version+' / '+e(formatDate(version.createdAt.slice(0,10)))+'</option>').join('')+'</select></label>':'')+
    (active.items.find(item=>item.type==='charter'&&!item.archivedAt)?.projectLead===actor?
      b(baseline?'Neue Baseline':'Baseline festschreiben','schedule-baseline','','button'):'')+'</div></div>'+
    '<dl class="gantt-metrics"><div><dt>'+(baseline?'Baseline-Ziel':'Projekt-Ziel')+'</dt><dd>'+e(formatScheduleDay(referenceEnd))+
    '</dd></div><div><dt>Aktuelle Prognose</dt><dd>'+e(estimateText)+'</dd></div><div><dt>Abweichung</dt><dd>'+e(difference)+'</dd></div></dl>'+
    (baseline?'<details class="gantt-baseline-note"><summary>Zum Planstand</summary><p class="muted">'+personLink(baseline.createdBy)+
      (baseline.reason?' / '+e(baseline.reason):'')+'</p></details>':'')+
    (causes.size?'<details><summary>Einfluss auf die Prognose ('+causes.size+')</summary><ul>'+[...causes].map(id=>{
      const item=items().find(item=>item.id===id);
      return '<li>'+(item?b(e(item.title),'item','data-id="'+e(id)+'"','text-button'):'Vorgänger fehlt oder ist archiviert')+'<small> / '+(unknown.includes(id)?'Termin oder Freigabe offen':'Termin verschoben')+'</small></li>';
    }).join('')+'</ul></details>':'')+
    (unknown.length&&Number.isFinite(latestKnown)?'<p class="muted">Letzter berechenbarer Termin: '+e(formatScheduleDay(latestKnown))+'.</p>':'')+
    (active.method==='agile'?'<p class="muted">Der Vergleich gilt für Meilensteine und terminierte Increments.</p>':'')+'</section>'+
    '<div class="gantt-scroll" tabindex="0" role="region" aria-label="Projektzeitachse"><div class="gantt" data-px-per-day="'+(width/span)+'" style="--gantt-width:'+width+'px;--gantt-row:'+rowHeight+'px">'+
    '<div class="gantt-row gantt-head"><div class="gantt-item">Item und Termin</div><div class="gantt-axis">'+axis+'</div></div>'+
    '<div class="gantt-body"><svg class="gantt-lines" width="'+width+'" height="'+rows.length*rowHeight+'" aria-hidden="true"><defs><marker id="gantt-arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z"/></marker></defs>'+
    '<g class="gantt-grid">'+grid+'</g>'+dateLine(deadline,'gantt-deadline')+dateLine(baselineDeadline,'gantt-baseline-deadline')+
    '<g class="gantt-links">'+links+'</g></svg>'+content+'</div></div></div>'+
    '<p class="gantt-summary">Terminplan / Gestrichelt: Prognose oder Ist-Ende / Untere Spur: Baseline / <span class="gantt-key-critical">Kritischer Weg</span> / → Abhängigkeit</p>';
}
function ganttTools(){
  return '<div class="canvas-bottom gantt-toolbar" role="group" aria-label="Gantt-Werkzeuge"><div class="tool-group">'+
    b(icon('cursor'),'gantt-select-mode','aria-label="Auswählen und Termine bearbeiten" title="Auswählen und Termine bearbeiten" aria-pressed="true"','tool')+
    b(icon('connect'),'gantt-link-mode','aria-label="Items verbinden" title="Items verbinden" aria-pressed="false"','tool')+'</div>'+
    '<div class="tool-group">'+b(icon('dependencies'),'gantt-list-links','aria-label="Abhängigkeiten verwalten" title="Abhängigkeiten verwalten" aria-haspopup="dialog"','tool')+'</div>'+
    (canCreateProjectItem(current.data,project(),actor)?'<div class="tool-group">'+
      b(bootstrapIcon('plus-lg'),'gantt-item-picker','aria-label="Item hinzufügen" title="Item hinzufügen" aria-haspopup="true"','tool')+'</div>':'')+
    '<span class="gantt-hint" role="status" hidden></span></div>';
}
let scrumSprint=null, scrumDrag=null, scrumSaving=false;
const pendingCanvasSprints=new Map();
const scrumExpandedSprints=new Set();
function sprintCloseDialog(id){
  const sprint=items().find(item=>item.id===id&&item.type==='sprint'&&item.status==='in_progress');
  if(!sprint)return;
  const p=project();
  const open=scrumBacklog(p).filter(item=>item.status!=='done'&&scrumSprintId(p,item)===id);
  const next=items().filter(item=>item.type==='sprint'&&item.id!==id&&['todo','in_progress'].includes(item.status))
    .sort((a,b)=>(a.startsOn||'9999').localeCompare(b.startsOn||'9999'));
  modal={kind:'sprint-close',id};
  showModal('Sprint abschließen','<form id="sprint-close-form" class="panel-body"><p><strong>'+e(sprint.title)+'</strong></p>'+
    '<p class="muted">Der Status der zugeordneten Items wird zum Abschluss festgehalten.</p>'+
    (open.length?'<h3>Offene Einträge ('+open.length+')</h3><ul>'+open.map(item=>'<li>'+itemLink(item)+'</li>').join('')+
      '</ul><label>Offene Einträge verschieben nach<select name="nextSprintId"><option value="">Product Backlog</option>'+
      next.map(entry=>'<option value="'+e(entry.id)+'">'+e(entry.title)+'</option>').join('')+'</select></label>':'')+
    '<div class="detail-actions">'+b('Abbrechen','close','','button')+'<button class="button primary">Sprint abschließen</button></div></form>');
}
function sprintClosureMarkup(sprint){
  const closure=sprint.sprintClosure;
  if(!closure)return '';
  const count=closure.entries.filter(item=>item.status==='done').length;
  return '<p class="muted">Stand beim Abschluss am '+e(formatDate(closure.at))+' / '+count+' von '+closure.entries.length+' erledigt</p>'+
    (closure.entries.length?'<ul class="sprint-closure-items">'+closure.entries.map(item=>'<li><span>'+itemLink(item)+
      (item.carried?'<small>Verschoben in '+linkedText(closure.nextSprintTitle||'Product Backlog')+'</small>':'')+'</span>'+status(item)+'</li>').join('')+'</ul>':'');
}
function sprintClosureHistory(sprint){
  return (sprint.sprintClosureHistory||[]).slice().reverse().map(closure=>'<details class="sprint-closure-history"><summary>Früherer Abschluss am '+
    e(formatDate(closure.at))+'</summary>'+sprintClosureMarkup({sprintClosure:closure})+'</details>').join('');
}
function classicBacklog(){
 const p=project(),rows=classicEntries(p).filter(stMatch),edit=stEdit();
 const move=(item,to,symbol,label)=>to?stBtn('prioritize',icon(symbol),item.id+'|'+to.id,'',label):'<span></span>';
 return '<section class="classic-backlog"><header><span>Offene Aufgaben und Arbeitspakete ('+rows.length+')</span>'+
 (edit?b(icon('plus-lg')+' Aufgabe','new-item','data-type="task"','st-btn')+b(icon('plus-lg')+' Arbeitspaket','new-item','data-type="work_package"','st-btn'):'')+'</header>'+
 (rows.map((item,i)=>'<div class="priority-row"><small>'+(i+1)+'</small>'+
 b(icon(typeIcons[item.type])+'<span>'+e(item.title)+'</span>','item','data-id="'+e(item.id)+'"','st-btn')+
 '<small>'+e(itemDueDate(item)?formatDate(itemDueDate(item)):'')+'</small>'+
 '<span>'+(item.assignee||item.responsible?avatar(item.assignee||item.responsible):'')+'</span>'+
 (edit?move(item,rows[i-1],'arrow-up','Höher priorisieren')+move(item,rows[i+1],'arrow-down','Niedriger priorisieren'):'')+'</div>').join('')||
 '<p class="muted">Keine offenen Aufgaben oder Arbeitspakete in dieser Auswahl.</p>')+'</section>';
}

function scrumBacklogView(){
  const p=project(), active=items(), entries=scrumBacklog(p).filter(stMatch);
  const goal=active.find(item=>item.type==='product_goal');
  const backlog=active.find(item=>item.type==='product_backlog');
  const sprints=active.filter(item=>item.type==='sprint');
  const sprint=sprints.find(item=>item.id===scrumSprint)||sprints.find(item=>item.status==='in_progress')||
    sprints.find(item=>item.status!=='done');
  const sprintGoal=sprint&&active.find(item=>item.id===sprint.sprintGoalId||item.type==='sprint_goal'&&item.sprintId===sprint.id);
  const lead=charterItem()?.projectLead;
  const canRunSprint=actor===lead||companyRoleId(current.data,actor)==='admin';
  const rank=[lead,goal?.productOwnerId,backlog?.responsible,'lea'].includes(actor);
  const create=canCreateProjectItem(current.data,p,actor);
  const canPlan=create||actor===lead;
  const open=item=>b(e(item.title),'item','data-id="'+e(item.id)+'"','text-button');
  const range=entry=>[entry.startsOn,entry.dueOn||entry.endsOn].filter(Boolean).map(formatDate).join(' – ');
  const epics=active.filter(item=>item.type==='epic');
  const epicSummary='<details class="scrum-epic-directory"><summary>Epics <small>'+epics.length+'</small></summary>'+
    '<div class="scrum-epic-directory-content">'+epics.map(open).join('')+
    (create?b(bootstrapIcon('plus-lg')+' Epic','new-item','data-type="epic"','button'):'')+'</div></details>';
  const membership=new Map(entries.map(item=>[item.id,scrumSprintId(p,item)]));
  const unplanned=entries.filter(item=>!membership.get(item.id)&&item.status!=='done');
  const planned=entry=>entries.filter(item=>membership.get(item.id)===entry.id);
  const selected=sprint?planned(sprint):[];
  const card=(item,assignment,index)=>{
    const fromSprint=!!assignment;
    const editable=(fromSprint?canPlan&&sprint.status!=='done':rank||canPlan);
    const move=fromSprint?canPlan&&sprint.status!=='done':canPlan&&sprint&&sprint.status!=='done';
    const rankButton=(direction,neighbor)=>b(direction==='before'?icon('arrow-up'):icon('arrow-down'),'scrum-rank-adjacent',
      'data-id="'+e(item.id)+'" data-target="'+e(neighbor.id)+'" data-placement="'+direction+
      '" aria-label="'+(direction==='before'?'Höher priorisieren':'Niedriger priorisieren')+'"','tool');
    return '<article class="scrum-backlog-card" data-scrum-card="'+e(item.id)+'" '+(editable?'draggable="true"':'')+'>'+
      projectWorkCard(item)+
      ((move||rank&&!fromSprint)?'<div class="scrum-card-actions">'+
        (!fromSprint&&rank&&unplanned[index-1]?rankButton('before',unplanned[index-1]):'')+
        (!fromSprint&&rank&&unplanned[index+1]?rankButton('after',unplanned[index+1]):'')+
        (move?b(fromSprint?'Zurück in den Backlog':'In Sprint','scrum-card-plan','data-id="'+e(item.id)+
          '" data-sprint="'+e(fromSprint?'':sprint.id)+'"','text-button'):'')+'</div>':'')+'</article>';
  };
  const sprintList=list=>list.map(entry=>{
    const assigned=planned(entry);
    return '<details class="scrum-sprint-row" data-scrum-details="'+e(entry.id)+'" '+(scrumExpandedSprints.has(entry.id)?'open':'')+
      '><summary><span><strong>'+itemLink(entry)+'</strong><small>'+e(range(entry))+'</small></span>'+
      (entry.status==='in_progress'?sprintRunningMark(entry):'<small>'+e(entry.status==='done'?'Abgeschlossen':'Geplant')+'</small>')+
      '</summary><div class="scrum-sprint-detail">'+(entry.sprintClosure?sprintClosureMarkup(entry):
        (entry.status==='done'?'<p class="muted">Für diesen früheren Sprint wurde kein Abschlussstand gespeichert.</p>':'')+
        (assigned.length?'<div class="scrum-sprint-items">'+assigned.map(item=>projectWorkCard(item)).join('')+
        '</div>':'<p class="muted">Keine Items zugeordnet.</p>'))+
      sprintClosureHistory(entry)+b(entry===sprint?'Ausgewählt':'Sprint auswählen','scrum-sprint-select','data-id="'+e(entry.id)+'" '+(entry===sprint?'disabled':''),'button')+
      '</div></details>';
  }).join('');
  const upcoming=sprints.filter(entry=>entry.status!=='done');
  const past=sprints.filter(entry=>entry.status==='done').sort((a,b)=>(b.dueOn||b.endsOn||'').localeCompare(a.dueOn||a.endsOn||''));
  return '<div class="scrum-product-goal scrum-backlog-context">'+
    (goal?'<div><small>Produktziel</small>'+open(goal)+'</div>':'')+epicSummary+'</div>'+
    '<div class="scrum-board" data-scrum-rank="'+!!rank+'" data-scrum-plan="'+!!canPlan+'">'+
    '<section class="scrum-column" data-scrum-drop="backlog"><header><h2>Product Backlog <small>'+unplanned.length+'</small></h2>'+
      (create?b(bootstrapIcon('plus-lg')+' User Story','new-item','data-type="user_story"','button'):'')+'</header>'+
      (unplanned.length?unplanned.map((item,index)=>card(item,null,index)).join(''):'<p class="scrum-empty">Keine ungeplanten Items.</p>')+'</section>'+
    '<section class="scrum-column" '+(sprint&&sprint.status!=='done'?'data-scrum-drop="sprint" data-sprint="'+e(sprint.id)+'"':'')+
      '><header><h2>Sprintplanung</h2><div class="scrum-sprint-actions">'+
      (canRunSprint&&sprint?.status==='todo'?b('Sprint starten','scrum-start','data-id="'+e(sprint.id)+'"','button primary'):'')+
      (canRunSprint&&sprint?.status==='done'?b('Sprint wieder öffnen','scrum-reopen','data-id="'+e(sprint.id)+'"','button'):'')+
      (canRunSprint&&sprint?.status==='in_progress'?b('Sprint abschließen','scrum-close','data-id="'+e(sprint.id)+'"','button'):'')+
      (create?b('Scrum-Struktur','scrum-structure','aria-haspopup="true"','text-button')+b(bootstrapIcon('plus-lg')+' Sprint planen','new-item','data-type="sprint"',sprint?'button':'button primary'):'')+'</div></header>'+
      '<details class="scrum-planning-help"><summary>Wie plane ich einen Sprint?</summary><p>Lege Ziel und Zeitraum fest. Ziehe Stories aus dem Product Backlog in die Sprintplanung. Beim Abschluss kannst du offene Stories verschieben.</p></details>'+
      (sprint?'<div class="scrum-selected"><div>'+open(sprint)+sprintRunningMark(sprint)+'</div>'+
        (range(sprint)?'<small>'+e(range(sprint))+'</small>':'')+
        (sprintGoal?'<p>'+open(sprintGoal)+'</p>':'<p class="muted">Noch kein Sprint-Ziel</p>')+'</div>'+
        (sprint.sprintClosure?sprintClosureMarkup(sprint):selected.length?selected.map(item=>card(item,sprint.id)).join(''):'<p class="scrum-empty">'+
        (sprint.status==='done'?'Keine Items zugeordnet.':'Zieh Items aus dem Backlog hierher.')+'</p>'):
        '<p class="scrum-empty">Plane einen Sprint, um Items zuzuordnen.</p>')+'</section>'+
    '<aside class="scrum-column"><header><h2>Sprints</h2></header>'+
      (upcoming.length?'<h3>Aktuell und geplant</h3>'+sprintList(upcoming):'')+
      (past.length?'<h3>Abgeschlossen</h3>'+sprintList(past):'')+
      (!sprints.length?'<p class="scrum-empty">Noch keine Sprints.</p>':'')+'</aside></div>';
}
async function saveScrumBoard(command,revision=current.revision){
  if(scrumSaving)return;
  scrumSaving=true;
  try { await update(command,revision); } finally { scrumSaving=false; }
}
document.addEventListener('toggle',event=>{
  const id=event.target.dataset?.scrumDetails;
  if(id)event.target.open?scrumExpandedSprints.add(id):scrumExpandedSprints.delete(id);
},true);
document.addEventListener('dragstart',event=>{
  const card=event.target.closest('.scrum-backlog-card[draggable="true"]');
  if(!card)return;
  if(scrumSaving){event.preventDefault();return;}
  scrumDrag={id:card.dataset.scrumCard,side:card.closest('.scrum-column').dataset.scrumDrop,projectId,revision:current.revision};
  event.dataTransfer.effectAllowed='move';
  event.dataTransfer.setData('text/plain',scrumDrag.id);
});
function scrumDrop(event){
  const column=event.target.closest('[data-scrum-drop]');
  if(!scrumDrag||!column||scrumDrag.projectId!==projectId)return null;
  const board=column.closest('.scrum-board');
  const side=column.dataset.scrumDrop;
  if(side!==scrumDrag.side&&board.dataset.scrumPlan==='true'){
    return {element:column,command:{action:'scrum_plan',itemId:scrumDrag.id,sprintId:column.dataset.sprint||null}};
  }
  if(side!=='backlog'||board.dataset.scrumRank!=='true')return null;
  const cards=[...column.querySelectorAll('[data-scrum-card]')].filter(card=>card.dataset.scrumCard!==scrumDrag.id);
  const next=cards.find(card=>{
    const box=card.getBoundingClientRect();
    return event.clientY<box.top+box.height/2;
  });
  const target=next||cards.at(-1);
  const placement=next?'before':'after';
  return target?{element:target,placement,command:{action:'scrum_rank',itemId:scrumDrag.id,targetId:target.dataset.scrumCard,placement}}:null;
}
function clearScrumDrop(){
  app.querySelector('[data-scrum-hover]')?.removeAttribute('data-scrum-hover');
}
document.addEventListener('dragover',event=>{
  if(!scrumDrag)return;
  clearScrumDrop();
  const drop=scrumDrop(event);
  if(!drop)return;
  event.preventDefault();
  drop.element.dataset.scrumHover=drop.placement||'column';
  event.dataTransfer.dropEffect='move';
});
document.addEventListener('drop',event=>{
  if(!scrumDrag)return;
  const drop=scrumDrop(event), revision=scrumDrag.revision;
  scrumDrag=null;
  clearScrumDrop();
  if(drop){
    event.preventDefault();
    saveScrumBoard(drop.command,revision);
  }
});
document.addEventListener('dragend',()=>{
  if(!scrumDrag)return;
  scrumDrag=null;
  clearScrumDrop();
});
const dashboardLabels={today:'Heute',period:'Zeitraum',calendar:'Anstehende Termine',blockers:'Blockaden',
  broadcast:'Aktuelles aus dem Team',charter:'Projektauftrag',goal:'Projektziel',items:'Fortschritt',team:'Projektteam',method:'Projektfortschritt'};
const dashboardIcons={mine:'check',today:'calendarDay',period:'clock',calendar:'calendar',blockers:'alert',
  broadcast:'broadcast',charter:'document',goal:'target',items:'items',team:'people'};
let dashboardEditing=false, dashboardDrag=null, dashboardType='', dashboardStatus='';

function dashboardLayout(){
  const saved=project().sharedDashboard;
  return Array.isArray(saved)?saved.filter(k=>Object.hasOwn(dashboardLabels,k)):['items','calendar','blockers','team','broadcast','goal','method','period','charter'];
}
function changeDashboardLayout(ids){
  if(!stEdit())return notify('Keine Berechtigung zur Bearbeitung.');
  return stSend('dashboard',{widgets:ids},true);
}
function dashboardItem(item){
  return b(e(item.title),'item','data-id="'+e(item.id)+'"','text-button');
}
function dashboardEmpty(label){
  return '<p class="dashboard-empty">'+e(label)+'</p>';
}
const dashboardDayFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'});
const dashboardClockFormat=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
const dashboardDateLabel=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',weekday:'long',day:'numeric',month:'long'});
function dashboardCalendarEvents(p){
  const first=scheduleDay(scheduleToday());
  const days=Array.from({length:31},(_,index)=>scheduleDate(first+index));
  return (current.data.calendar||[]).filter(event=>event.projectId===p.id&&event.startsAt).flatMap(event=>{
    const base=dashboardDayFormat.format(new Date(event.startsAt));
    const occurrences=days.filter(day=>day!==base&&occurs(event,day)).flatMap(day=>{
      const startsAt=localToIso(day+berlinDateTime(event.startsAt).slice(10));
      if(!startsAt)return [];
      const start=new Date(startsAt);
      const duration=event.endsAt?Date.parse(event.endsAt)-Date.parse(event.startsAt):0;
      return [{...event,day,startsAt:start.toISOString(),endsAt:duration?new Date(start.getTime()+duration).toISOString():null}];
    });
    return [{...event,day:base,startsAt:new Date(event.startsAt).toISOString()},...occurrences];
  }).sort((a,b)=>a.startsAt.localeCompare(b.startsAt));
}
function dashboardAgenda(entries,showDate){
  return '<ul class="dashboard-agenda">'+entries.map(event=>'<li><time datetime="'+e(event.startsAt)+'" class="dashboard-date-tile">'+
    (showDate?'<small>'+e(formatDate(event.day))+'</small>':'')+'<strong>'+e(dashboardClockFormat.format(new Date(event.startsAt)))+'</strong></time>'+
    '<div>'+actionCard(linkedText(event.title),'dashboard-calendar-day','data-id="'+e(event.day)+'"','text-button')+
    (event.endsAt?'<small>bis '+e(dashboardClockFormat.format(new Date(event.endsAt)))+'</small>':'')+'</div></li>').join('')+'</ul>';
}
function dashboardToday(p,active,events){
  const now=new Date(), today=dashboardDayFormat.format(now);
  const meetings=events.filter(event=>event.day===today);
  const due=active.filter(item=>!projectAnchor(item)&&(item.dueOn||item.endsOn)===today);
  const running=active.filter(item=>item.status==='in_progress'&&
    (p.method==='classic'?['work_package','task'].includes(item.type):['user_story','task','spike','increment'].includes(item.type)));
  const workRow=item=>{
    const owner=item.responsible||item.assignee;
    return '<li>'+dashboardItem(item)+'<span class="dashboard-work-owner">'+(owner?personAvatar(owner,current.data.presence.online.includes(owner)):'')+
      '<small>'+(owner?personLink(owner):'Nicht zugewiesen')+'</small></span></li>';
  };
  return '<div class="dashboard-today-clock"><strong data-dashboard-clock>'+e(dashboardClockFormat.format(now))+'</strong>'+
    '<span>'+e(dashboardDateLabel.format(now))+'</span></div><h3>Heute im Kalender</h3>'+
    (meetings.length?dashboardAgenda(meetings,false):dashboardEmpty('Keine Termine heute.'))+
    (due.length?'<h3>Heute fällig</h3><ul class="dashboard-list">'+due.map(workRow).join('')+'</ul>':'')+
    '<h3>In Bearbeitung <small>'+running.length+'</small></h3>'+
    (running.length?'<ul class="dashboard-list">'+running.map(workRow).join('')+'</ul>':dashboardEmpty('Keine Items in Bearbeitung.'));
}
function dashboardTimeline(p,end){
  const start=scheduleDay(p.startsOn), deadline=scheduleDay(p.deadline), today=scheduleDay(scheduleToday());
  if(!Number.isFinite(start)||!Number.isFinite(deadline)||deadline<=start)return '';
  const span=Math.max(deadline,Number.isFinite(end)?end:deadline)-start;
  const percent=day=>Math.max(0,Math.min(100,(day-start)*100/span)).toFixed(2);
  return '<div class="dashboard-timeline" aria-label="Projektzeitraum">'+
    '<div class="dashboard-timeline-track"><div class="dashboard-timeline-elapsed" style="width:'+percent(Math.min(today,deadline))+'%"></div>'+
    '<span class="dashboard-timeline-target" style="left:'+percent(deadline)+'%" title="Zieldatum"></span>'+
    (Number.isFinite(end)?'<span class="dashboard-timeline-forecast" style="left:'+percent(end)+'%" title="Prognose"></span>':'')+
    '</div><div><span>Start</span><span>Strich: Zieldatum'+(Number.isFinite(end)?', Punkt: Prognose':'')+'</span></div></div>';
}
function dashboardPeriod(p){
  const prediction=projectSchedule(p,scheduleToday());
  const end=prediction.end, deadline=scheduleDay(p.deadline);
  const original=p.scheduleBaselines?.[0]?.plan.deadline;
  const extension=deadline-scheduleDay(original);
  const forecastKnown=Number.isFinite(end)&&Number.isFinite(deadline);
  const overdue=Number.isFinite(deadline)&&deadline<scheduleDay(scheduleToday())&&
    p.items.some(item=>!item.archivedAt&&item.status!=='done'&&['milestone','deliverable','project_goal','increment'].includes(item.type));
  const label=forecastKnown?scheduleDelta(end-deadline):overdue?'Zielfrist verstrichen':'Prognose offen';
  return '<div class="dashboard-period"><div><small>Projektstart</small><strong>'+e(formatDate(p.startsOn))+'</strong></div>'+
    '<div><small>Aktuelles Zieldatum</small><strong>'+e(formatDate(p.deadline))+'</strong></div>'+
    '<div><small>Prognose</small><strong>'+e(Number.isFinite(end)?formatScheduleDay(end):'Offen')+'</strong></div>'+
    '<div><small>Terminlage</small><strong class="'+(overdue||forecastKnown&&end>deadline?'dashboard-alert':'')+'">'+e(label)+'</strong></div></div>'+
    dashboardTimeline(p,end)+
    '<p class="dashboard-note">'+(original?'Erste Baseline: '+e(formatDate(original))+
      (extension>0?', Zielfrist um '+extension+(extension===1?' Tag':' Tage')+' verlängert':extension<0?', '+e(scheduleDelta(extension))+' angesetzt':', Zielfrist unverändert'):
      'Eine gespeicherte Baseline macht Änderungen am Zieldatum vergleichbar.')+'</p>'+
    (prediction.unknown.length?'<p class="dashboard-note">'+prediction.unknown.length+' offene Terminursachen</p>':'');
}
function dashboardChart(active){
  const statuses=['todo','in_progress','blocked','review','done'];
  const work=active.filter(item=>!projectAnchor(item)&&!['stakeholders','budget','product_backlog','sprint_backlog','sprint_goal','sprint'].includes(item.type));
  const types=[...new Set(work.map(item=>item.type))];
  const selected=work.filter(item=>!dashboardType||item.type===dashboardType);
  const counts=statuses.map(id=>[id,selected.filter(item=>item.status===id).length]);
  const filtered=dashboardStatus?selected.filter(item=>item.status===dashboardStatus):[];
  return '<div class="dashboard-chart-head"><strong>'+(selected.length?Math.round(counts.at(-1)[1]*100/selected.length)+' %':'—')+'</strong><span>erledigt / '+counts.at(-1)[1]+' von '+selected.length+'</span><label><span class="sr-only">Item-Typ</span>'+
    '<select id="dashboard-type"><option value="">Alle Typen</option>'+types.map(type=>'<option value="'+e(type)+'" '+
    (type===dashboardType?'selected':'')+'>'+e(typeNames[type]||type)+'</option>').join('')+'</select></label></div>'+
    (selected.length?'<div class="dashboard-chart" aria-hidden="true">'+counts.filter(([,count])=>count).map(([id,count])=>
      '<span class="dashboard-segment '+id+'" style="flex-grow:'+count+'"></span>').join('')+'</div>':'')+
    '<div class="dashboard-chart-legend" role="group" aria-label="Status filtern">'+counts.map(([id,count])=>
      b(status({status:id})+' <strong>'+count+'</strong>',
        'dashboard-status','data-id="'+id+'" aria-pressed="'+(dashboardStatus===id)+'"','dashboard-legend-button')).join('')+'</div>'+
    (dashboardStatus?(filtered.length?'<ul class="dashboard-list">'+filtered.map(item=>'<li>'+dashboardItem(item)+'<small>'+e(typeNames[item.type])+'</small></li>').join('')+
      '</ul>':dashboardEmpty('Keine Items mit diesem Status.')):'');
}
function dashboardTeam(p){
  const people=projectPeople(current.data,p);
  const ids=new Set(people.map(person=>person.id));
  const today=scheduleToday();
  const absences=(current.data.absences||[]).filter(entry=>ids.has(entry.personId));
  const now=absences.filter(entry=>entry.from<=today&&entry.through>=today);
  const upcoming=absences.filter(entry=>entry.from>today).sort((a,b)=>a.from.localeCompare(b.from));
  const online=new Set(current.data.presence.online);
  return people.length?'<div class="dashboard-team-summary">'+people.length+' im Projekt, '+
    people.filter(person=>online.has(person.id)).length+' online, '+new Set(now.map(entry=>entry.personId)).size+' abwesend</div>'+
    '<ul class="dashboard-team">'+people.map(person=>{
      const away=now.find(entry=>entry.personId===person.id);
      return '<li>'+personAvatar(person.id,online.has(person.id))+'<span><strong>'+personLink(person.id)+'</strong><small>'+
        e(away?'Abwesend bis '+formatDate(away.through):online.has(person.id)?'Online':'Offline')+'</small></span></li>';
    }).join('')+'</ul><h3>Kommende Abwesenheiten</h3>'+
    (upcoming.length?'<ul class="dashboard-list">'+upcoming.map(entry=>'<li><span>'+personLink(entry.personId)+'</span><small>'+
      e(formatDate(entry.from))+' – '+e(formatDate(entry.through))+'</small></li>').join('')+'</ul>':dashboardEmpty('Keine geplanten Abwesenheiten.')):
    dashboardEmpty('Noch keine Projektmitglieder.');
}
function projectDashboard(){
  const p=project(), active=items(), charter=charterItem();
  const goal=active.find(item=>item.id===charter?.goalId)||active.find(item=>item.type==='product_goal'||item.type==='project_goal');
  const sprint=active.find(item=>item.type==='sprint'&&item.status==='in_progress');
  const sprintGoal=sprint&&active.find(item=>item.id===sprint.sprintGoalId||item.type==='sprint_goal'&&item.sprintId===sprint.id);
  const milestones=active.filter(item=>item.type==='milestone').sort((a,b)=>(a.dueOn||'9999').localeCompare(b.dueOn||'9999'));
  const blockers=active.filter(item=>item.status==='blocked');
  const layout=dashboardLayout(), hidden=Object.keys(dashboardLabels).filter(id=>!layout.includes(id));
  const methodTitle=p.method==='agile'?'Aktiver Sprint':'Meilensteine';
  const list=entries=>'<ul class="dashboard-list">'+entries.map(item=>'<li>'+dashboardItem(item)+'<span class="item-state-tags">'+status(item)+overdueTag(item)+'</span></li>').join('')+'</ul>';
  const events=dashboardCalendarEvents(p);
  const upcoming=events.filter(event=>event.startsAt>=new Date().toISOString());
  const unassigned=active.filter(item=>['task','work_package','deliverable','milestone','user_story','spike'].includes(item.type)&&
    item.status!=='done'&&!item.assignee&&!item.responsible);
  const leadership=charter?.projectLead===actor||companyRoleId(current.data,actor)==='admin';
  const assigned=active.filter(item=>!projectAnchor(item)&&item.status!=='done'&&[item.assignee,item.responsible].includes(actor));
  const content={
    mine:()=> (assigned.length?list(assigned.slice(0,6)):dashboardEmpty('Dir sind aktuell keine offenen Items zugewiesen.'))+
      b('Meine Items öffnen','my-items','','button'),
    today:()=>dashboardToday(p,active,events),
    calendar:()=>upcoming.length?dashboardAgenda(upcoming.slice(0,8),true):dashboardEmpty('Keine anstehenden Projekttermine.'),
    period:()=>dashboardPeriod(p),
    blockers:()=> (blockers.length?list(blockers):dashboardEmpty('Keine Items als blockiert markiert.'))+
      (leadership&&unassigned.length?b(unassigned.length+' ohne Zuständigkeit','unassigned-items','','button'):''),

    broadcast:()=> (charter?.projectLead===actor?b(bootstrapIcon('plus-lg')+' Nachricht','dashboard-broadcast','','button'):'')+
      (p.broadcasts?.length?'<div class="dashboard-broadcast-feed" tabindex="0" role="region" aria-label="Projektbeiträge">'+p.broadcasts.slice().reverse().map(post=>broadcastPost(post)).join('')+'</div>':
        dashboardEmpty('Noch keine Nachricht der Projektleitung.')),
    charter:()=>charter?dashboardItem(charter)+'<p class="dashboard-note">Projektleitung: '+personLink(charter.projectLead)+'</p>'+
      (charter.description?'<p class="dashboard-excerpt">'+linkedText(charter.description)+'</p>':''):dashboardEmpty('Kein Projektauftrag hinterlegt.'),
    goal:()=>goal?dashboardItem(goal)+(goal.successCriteria?.length?'<ul class="dashboard-list">'+goal.successCriteria.map(criterion=>
      '<li>'+e(criterionLabel(criterion))+'</li>').join('')+'</ul>':''):dashboardEmpty('Kein Projektziel hinterlegt.'),
    items:()=>dashboardChart(active),
    team:()=>dashboardTeam(p),
    method:()=>p.method==='agile'?(sprint?dashboardItem(sprint)+sprintRunningMark(sprint)+
      (sprintGoal?'<p class="dashboard-note">'+dashboardItem(sprintGoal)+'</p>':'')+
      list(active.filter(item=>['user_story','spike','increment'].includes(item.type)&&scrumSprintId(p,item)===sprint.id)):
      dashboardEmpty('Aktuell läuft kein Sprint.')):(milestones.length?'<ul class="dashboard-list">'+milestones.map(item=>
      '<li>'+dashboardItem(item)+'<small>'+e(formatDate(item.dueOn))+'</small>'+status(item)+'</li>').join('')+'</ul>':
      dashboardEmpty('Noch keine Meilensteine.'))
  };
  const lifecycle=charter?.projectLead===actor||companyRoleId(current.data,actor)==='admin';
  const projectActions=lifecycle?b(p.closedAt?'Projekt wieder öffnen':'Projekt abschließen','project-lifecycle','','button'):'';
  return '<div class="dashboard-toolbar"><span class="dashboard-project">'+e(p.projectNumber)+' / '+projectLink(p.id)+(p.closedAt?' <small>Abgeschlossen</small>':'')+'</span>'+
    '<div>'+projectActions+b(p.activeWalkthrough?'Walkthrough beitreten':'Walkthrough','walkthrough','','button')+(stEdit()?b(dashboardEditing?'Fertig':'Für alle anpassen','dashboard-edit','aria-pressed="'+dashboardEditing+'"','button'):'')+
    (dashboardEditing?'<label><span class="sr-only">Widget hinzufügen</span><select id="dashboard-add" '+(!hidden.length?'disabled':'')+'><option value="">Widget hinzufügen</option>'+
      hidden.map(id=>'<option value="'+id+'">'+e(id==='method'?methodTitle:dashboardLabels[id])+'</option>').join('')+'</select></label>'+
      b('Standard wiederherstellen','dashboard-reset','','text-button'):'')+'</div></div>'+
    (dashboardEditing?'':nbNote(blockers.length+' '+(blockers.length===1?'Item blockiert':'Items blockiert')+' / '+unassigned.length+' ohne Zuweisung / '+upcoming.length+' '+(upcoming.length===1?'anstehender Termin':'anstehende Termine')))+
    '<div class="dashboard-grid'+(dashboardEditing?' dashboard-grid-editing':'')+'">'+layout.map((id,index)=>'<section class="dashboard-widget dashboard-widget-'+id+'" data-dashboard-widget="'+id+'">'+
      '<header><h2>'+icon(id==='method'?(p.method==='agile'?'agile':'classic'):id==='goal'&&goal?typeIcons[goal.type]:dashboardIcons[id])+e(id==='method'?methodTitle:dashboardLabels[id])+'</h2>'+
      (dashboardEditing?'<div>'+b(bootstrapIcon('grip-vertical'),'dashboard-grip','aria-label="Widget ziehen" title="Widget ziehen"','tool dashboard-grip')+
        b(bootstrapIcon('arrow-left'),'dashboard-order','data-id="'+id+'" data-direction="-1" aria-label="Widget nach vorn" '+(index===0?'disabled':''),'tool')+
        b(bootstrapIcon('arrow-right'),'dashboard-order','data-id="'+id+'" data-direction="1" aria-label="Widget nach hinten" '+(index===layout.length-1?'disabled':''),'tool')+
        b(icon('closeX'),'dashboard-remove','data-id="'+id+'" aria-label="Widget ausblenden"','tool')+'</div>':'')+'</header>'+
      content[id]()+'</section>').join('')+'</div>'+
    (!layout.length?dashboardEmpty('Füge über „Widgets anpassen“ ein Widget hinzu.'):'');
}
const broadcastThreads=new Set(), broadcastDrafts=new Map();
function broadcastBody(post){
  const refs=new Map((post.references||[]).map(ref=>[ref.token,ref]));
  return post.text.split(/(#[^\S\r\n]*\[[^\]\r\n]+\])/g).map(part=>{
    const ref=refs.get(part);
    if(!ref)return linkedText(part);
    const target=ref.kind==='item'?items().find(item=>item.id===ref.id):
      current.data.assets.find(asset=>asset.projectId===projectId&&asset.id===ref.id);
    if(!target)return e(part.slice(2,-1));
    return b('#'+e(target.baseTitle||target.title),ref.kind==='item'?'item':'broadcast-file',
      'data-id="'+e(ref.id)+'"','text-button broadcast-reference');
  }).join('');
}
function broadcastPost(post,forceOpen=false){
  const liked=(post.likes||[]).includes(actor);
  const comments=post.comments||[];
  const canInteract=canReadProjectBroadcast(current.data,project(),actor);
  const thread=forceOpen||broadcastThreads.has(post.id);
  return '<article class="dashboard-broadcast" data-broadcast="'+e(post.id)+'"><header>'+
    personAvatar(post.authorId)+'<div><strong>'+personLink(post.authorId)+'</strong><time datetime="'+e(post.at)+'">'+e(formatDate(post.at))+' / '+e(time(post.at))+'</time></div>'+
    '<div class="broadcast-reactions">'+
    (canInteract?b('<span aria-hidden="true">'+(icon(liked?'heart-fill':'heart'))+'</span> '+(post.likes?.length||0)+' Likes','broadcast-like',
      'data-id="'+e(post.id)+'" aria-pressed="'+liked+'"','broadcast-reaction'):'')+
    (!forceOpen?b(comments.length+(comments.length===1?' Kommentar':' Kommentare'),'broadcast-thread',
      'data-id="'+e(post.id)+'" aria-expanded="'+thread+'"','broadcast-reaction'):'')+'</div></header>'+
    '<h3>'+linkedText(post.title)+'</h3><p class="broadcast-body">'+broadcastBody(post)+'</p>'+
    (thread?'<div class="broadcast-thread">'+comments.map(comment=>'<div class="broadcast-comment">'+personAvatar(comment.authorId)+
      '<div><strong>'+personLink(comment.authorId)+'</strong> <time datetime="'+e(comment.at)+'">'+e(formatDate(comment.at))+' / '+e(time(comment.at))+'</time>'+
      '<p>'+linkedText(comment.text)+'</p></div></div>').join('')+
      (canInteract?'<form class="dashboard-broadcast-comment" data-id="'+e(post.id)+'"><label class="sr-only" for="comment-'+(forceOpen?'dialog-':'')+e(post.id)+'">Kommentar</label>'+
        '<textarea id="comment-'+(forceOpen?'dialog-':'')+e(post.id)+'" name="text" rows="2" maxlength="1500" placeholder="Kommentar schreiben" required>'+
        e(broadcastDrafts.get(post.id)||'')+'</textarea><button class="button primary">Kommentieren</button></form>':'')+'</div>':'')+'</article>';
}
function showBroadcastPost(id){
  const post=project()?.broadcasts?.find(entry=>entry.id===id);
  if(!post)return;
  modal={kind:'broadcast-post',id};
  showModal('Nachricht an das Projektteam','<div class="panel-body broadcast-dialog">'+broadcastPost(post,true)+'</div>',true);
}
let recentViews=[],sideNotices=[],noticeActor=null,lastUnread=null;
function recentLabel(v){
  if(v.actor!==actor)return;
  const p=current.data.projects.find(entry=>entry.id===v.projectId);
  if(v.projectId&&!canSeeProject(p))return;
  const area=p?v.section:v.page;
  const nav=(p?projectNav:companyNav).find(([key])=>key===area);
  let title=nav?.[2]||({account:'Nutzereinstellungen',notifications:'Posteingang','item-archive':'Archiv'})[area];
  let symbol=nav?.[1]||'list';
  if(area==='project'){
    title=projectViewLabel(v.view);
    symbol=({Dashboard:'dashboard',Canvas:'canvas',Gantt:'bars',Backlog:'stack',Kanban:'kanban',Liste:'list'})[v.view]||symbol;
  }
  const entry=p?.modules?.find(m=>m.id===v.studioId);
  if(entry&&entry.type===(area==='project'?v.view:area)){
    title=entry.title;symbol=studioTypes[entry.type]?.[1]||symbol;
  }
  if(area==='bot'){
    if(!companyCan(current.data,actor,'gridbot'))return;
    if(v.bot.history)title='Agenten / Historie';
    else if(v.bot.thread?.id||v.bot.resumeThread)title=bot.list?.find(t=>t.id===(v.bot.thread?.id||v.bot.resumeThread))?.title||'Agenten / Chat';
  }
  if(area==='artifacts')title=({all:'Alle Items',artifact:'Artefakte',work:'Arbeit & Steuerung'})[v.filters.category]||title;
  if(area==='resources'&&p&&v.subTab){
    const group=[...current.data.teams,...current.data.organizationCharts].find(t=>v.subTab==='team-'+t.id||v.subTab==='org-'+t.id);
    if(group)title=group.name||group.title;
  }
  if(area==='finances')title+=' / '+(({calculation:'Kalkulation',versions:'Versionen',plan:'Plan',target:'Soll',actual:'Ist',bookings:'Buchungen',types:'Kostenarten',rates:'Stundensätze'})[v.subTab]||'Übersicht');
  if(area==='files')title+=' / '+(({global:'Global',project:'Projekt',templates:'Vorlagen'})[v.assetTab]||v.assetTab);
  if(area==='org-builder'||area==='organizations')title=current.data.organizationCharts.find(c=>c.id===v.activeOrgChart)?.title||title;
  if(area==='workflows')title=v.flowMode==='new'?'Neuer Workflow':v.flowMode==='library'?'Vorlagen':current.data.workflows.find(w=>w.id===(p?v.selectedFlow:v.companyWorkflowId))?.title||title;
  if(area==='chat'){
    const c=current.data.channels.find(c=>c.id===(p?v.channel:v.companyChatChannel));
    title=v.directPeer?name(v.directPeer):c?'# '+c.name:title;
  }
  if(v.modal?.kind==='broadcast-post')title=p?.broadcasts?.find(post=>post.id===v.modal.id)?.title||'Projektbeitrag';
  if(v.modal?.kind==='resource-profile')title=name(v.modal.id);
  if(v.modal?.kind==='item'){
    const item=p?.items.find(i=>i.id===v.modal.id&&!i.archivedAt);
    if(!item)return;
    title=item.title;symbol=typeIcons[item.type]||'items';
  }
  return title&&[symbol,title,p?.modules?.find(m=>m.id===entry?.folder)?.title||p?.title];
}
function rememberRecent(v){
  if(!v||v.actor!==actor||!recentLabel(v))return;
  recentViews=[v,...recentViews.filter(old=>old.key!==v.key)].slice(0,9);
}
function historyControl(){
  return '<button type="button" class="icon-button visit-toggle" popovertarget="visit-list" aria-label="Verlauf" title="Verlauf">'+
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4v6h6M3.3 10a9 9 0 1 1 2.2 8.3M12 7v5l3 2"/></svg></button>'+
    '<section id="visit-list" popover="auto" aria-label="Zuletzt besucht"><h3>Zuletzt besucht</h3><div></div></section>';
}
function placeHistory(menu){
  const pos=app.querySelector('.visit-toggle').getBoundingClientRect();
  menu.style.top=(pos.bottom+6)+'px';
  menu.style.left=Math.max(8,Math.min(innerWidth-288,pos.right-280))+'px';
}
window.addEventListener('resize',()=>{
  const menu=app.querySelector('#visit-list:popover-open');
  if(menu)placeHistory(menu);
});
function paintRecents(){
  const menu=app.querySelector('#visit-list');
  if(!menu)return;
  menu.onbeforetoggle=event=>{if(event.newState==='open')placeHistory(menu)};
  menu.onclick=event=>{if(event.target.closest('button'))menu.hidePopover()};
  const target=menu.querySelector('div');
  const empty='<p>Noch keine weiteren Seiten besucht.</p>';
  if(project()){
    target.innerHTML=recentPages(stModules(),stActive())||empty;
    return;
  }
  const key=routeKey();
  const links=recentViews.flatMap((v,i)=>{
    const label=recentLabel(v);
    if(!label||v.key===key)return [];
    const [symbol,title,context]=label;
    const caption=title+(context?' / '+context:'');
    return [b(icon(symbol)+'<span>'+e(caption)+'</span>',
      'recent-view','data-id="'+i+'" title="'+e(caption)+'"','recent-link')];
  }).slice(0,3);
  target.innerHTML=links.join('')||empty;
}
async function revisit(index){
  const saved=recentViews[index];
  if(!saved||!recentLabel(saved))return;
  const source=pendingVisit;
  if(app.querySelector('.workflow-builder')?.hasChanges?.()&&!confirm('Ungespeicherte Workflow-Änderungen verwerfen?'))return;
  if((noteDraft||canvasItemDraft||app.querySelector('.chat-composer textarea')?.value.trim())&&!confirm('Ungespeicherte Eingaben verwerfen?'))return;
  const target={...saved,sideCollapsed:saved.projectId?false:saved.sideCollapsed,draft:null,bot:{...saved.bot}};
  if((target.projectId?target.section:target.page)==='bot'){
    try{
      const id=target.bot.thread?.id||target.bot.resumeThread;
      target.bot={actor,scope:target.bot.scope,history:target.bot.history,list:(await botApi('list')).threads,
        thread:id?(await botApi('get',{id})).thread:null};
    }catch{return notify('Der Chat ist nicht mehr verfügbar.');}
    if(source!==pendingVisit)return;
  }
  restoreVisit(target);
}
function noticeMarkup(){
  return sideNotices.map((r,i)=>'<article class="side-card">'+
    b('<small>'+e(r.type)+' / '+e(r.project)+'</small><strong>'+e(r.title)+'</strong><span>'+
      e([r.authorName,r.detail].filter(Boolean).join(' / ').slice(0,140))+'</span>',
      'side-open','data-id="'+i+'"','side-card-body')+
    b(icon('closeX'),'side-dismiss','data-id="'+i+'" aria-label="Meldung ausblenden"','side-card-close')+'</article>').join('');
}
function paintNotices(){
  const target=app.querySelector('.side-notices');
  if(target){
    const html=noticeMarkup();
    if(target.innerHTML!==html)target.innerHTML=html;
  }
  app.querySelector('.rail-toggle')?.classList.toggle('has-notices',sideNotices.length>0);
}
function receiveSideNotices(previous,next){
  if(!previous||noticeActor!==actor){
    noticeActor=actor;sideNotices=[];lastUnread=null;
    return;
  }
  const old=new Set(projectEvents(previous,actor).map(r=>r.id));
  const eligible=projectEvents(next,actor).filter(r=>!r.done&&!r.muted&&!r.read&&r.author!==actor);
  const added=eligible.filter(r=>!old.has(r.id)).sort((a,b)=>(a.at||'').localeCompare(b.at||''));
  const fresh=new Map(eligible.map(n=>[n.id,n]));
  sideNotices=sideNotices.map(r=>r.peer?r:fresh.get(r.id)).filter(Boolean);
  appendNotices(added);
}
function receiveDirectCounts(counts,activePeer){
  if(noticeActor!==actor)return;
  const previous=lastUnread;
  lastUnread=counts;
  if(!previous)return;
  const added=[];
  for(const [peer,count] of Object.entries(counts)){
    if(peer===activePeer||!current.data.people.some(p=>p.id===peer))continue;
    const delta=Math.min(3,count-(previous[peer]||0));
    for(let i=0;i<delta;i++)added.push({peer,type:'Chat',project:'Direktnachricht',title:name(peer),detail:'Neue Nachricht'});
  }
  const remaining=sideNotices.filter(r=>!r.peer||counts[r.peer]);
  if(remaining.length===sideNotices.length&&!added.length)return;
  sideNotices=remaining;
  appendNotices(added);
}
function appendNotices(added){
  sideNotices=sideNotices.concat(added).slice(-3);
  paintNotices();
  if(added.length)requestAnimationFrame(()=>{
    const cards=[...app.querySelectorAll('.side-card')];
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const count=Math.min(3,added.length);
    cards.forEach((card,i)=>card.animate([
      {transform:'translateY('+(i<cards.length-count?count*76:12)+'px)',opacity:i<cards.length-count?1:0},
      {transform:'translateY(0)',opacity:1}
    ],{duration:240,easing:'ease-out'}));
  });
}
async function submitBroadcastInteraction(command){
  if(!await update(command,current.revision,false))return false;
  if(command.action==='project_broadcast_comment')broadcastDrafts.delete(command.broadcastId);
  render();
  if(modal?.kind==='broadcast-post')showBroadcastPost(modal.id);
  return true;
}
function dashboardBroadcastDialog(){
  modal={kind:'dashboard-broadcast'};
  showModal('Nachricht an das Projektteam','<form id="dashboard-broadcast-form" class="panel-body"><p class="muted">Die Nachricht erscheint für das Projektteam im Dashboard.</p>'+
    '<label>Titel<input name="title" maxlength="120" required autofocus></label>'+
    '<label>Nachricht<textarea name="text" rows="5" maxlength="3000" placeholder="# für Projektitems und Dateien" required></textarea></label>'+
    '<div class="broadcast-suggestions" aria-label="Projektitems und Dateien" hidden></div>'+
    '<button class="button primary">Veröffentlichen</button></form>');
}
const broadcastReferences=new WeakMap();
function suggestBroadcastReferences(input){
  const list=input.form.querySelector('.broadcast-suggestions');
  const before=input.value.slice(0,input.selectionStart);
  const match=before.match(/(?:^|\s)#([\p{L}\p{M}\p{N}_.’-]*)$/u);
  list.hidden=!match;
  list.replaceChildren();
  if(!match)return;
  const query=match[1].toLocaleLowerCase('de');
  const entries=[
    ...items().map(item=>({id:item.id,label:item.title,kind:'item',detail:typeNames[item.type]})),
    ...current.data.assets.filter(asset=>asset.projectId===projectId).map(asset=>({
      id:asset.id,label:asset.baseTitle||asset.title,kind:'file',detail:['Datei',asset.version].filter(Boolean).join(' / ')
    }))
  ].filter(entry=>entry.label.toLocaleLowerCase('de').includes(query));
  if(!entries.length){list.textContent='Keine passenden Items oder Dateien.';return;}
  for(const entry of entries){
    const button=document.createElement('button');
    button.type='button';
    button.className='chat-option';
    button.innerHTML='<strong>'+e(entry.label)+'</strong><small>'+e(entry.detail)+'</small>';
    button.addEventListener('click',()=>{
      const refs=broadcastReferences.get(input)||new Map();
      const label=entry.label.replaceAll(']','）').replace(/\s+/g,' ');
      let token='#['+label+']';
      for(let n=2;refs.has(token)&&refs.get(token).id!==entry.id;n++)token='#['+label+' ('+n+')]';
      refs.set(token,{kind:entry.kind,id:entry.id,token});
      broadcastReferences.set(input,refs);
      input.setRangeText(token+' ',before.length-match[1].length-1,input.selectionEnd,'end');
      list.hidden=true;
      input.focus();
    });
    list.append(button);
  }
}
function clearDashboardTarget(){
  app.querySelector('[data-dashboard-insert]')?.removeAttribute('data-dashboard-insert');
}
function dashboardDropTarget(event,gesture){
  const widget=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dashboard-widget]');
  if(!widget||widget===gesture.widget)return null;
  const rect=widget.getBoundingClientRect();
  const axis=getComputedStyle(widget.parentElement).gridTemplateColumns.split(' ').length>1?'x':'y';
  const after=axis==='x'?event.clientX>rect.left+rect.width/2:event.clientY>rect.top+rect.height/2;
  return {widget,after,axis};
}
document.addEventListener('pointerdown',event=>{
  const grip=event.target.closest('.dashboard-grip');
  if(!grip||event.button!==0||dashboardDrag)return;
  const widget=grip.closest('[data-dashboard-widget]');
  dashboardDrag={widget,pointer:event.pointerId,x:event.clientX,y:event.clientY,projectId,actor};
  grip.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove',event=>{
  const gesture=dashboardDrag;
  if(!gesture||gesture.pointer!==event.pointerId)return;
  if(!gesture.preview){
    if(Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<5)return;
    const preview=gesture.widget.cloneNode(true);
    preview.classList.add('dashboard-drag-preview');
    preview.setAttribute('aria-hidden','true');
    preview.inert=true;
    for(const element of preview.querySelectorAll('[id]'))element.removeAttribute('id');
    document.body.append(preview);
    gesture.preview=preview;
    gesture.widget.classList.add('dashboard-drag-source');
  }
  gesture.preview.style.transform='translate3d('+(event.clientX+12)+'px,'+(event.clientY+12)+'px,0)';
  const scroll=gesture.widget.closest('.dashboard-view');
  const bounds=scroll.getBoundingClientRect();
  if(event.clientY>bounds.bottom-48)scroll.scrollTop+=18;
  else if(event.clientY<bounds.top+48)scroll.scrollTop-=18;
  clearDashboardTarget();
  const target=dashboardDropTarget(event,gesture);
  if(target)target.widget.dataset.dashboardInsert=target.axis+(target.after?'-after':'-before');
});
function finishDashboardDrag(event){
  const gesture=dashboardDrag;
  if(!gesture||gesture.pointer!==event.pointerId)return;
  dashboardDrag=null;
  if(!gesture.preview)return;
  gesture.preview.remove();
  gesture.widget.classList.remove('dashboard-drag-source');
  clearDashboardTarget();
  if(event.type==='pointercancel'||projectId!==gesture.projectId||actor!==gesture.actor)return;
  const target=dashboardDropTarget(event,gesture);
  if(!target)return;
  const sourceId=gesture.widget.dataset.dashboardWidget, targetId=target.widget.dataset.dashboardWidget;
  const layout=dashboardLayout().filter(id=>id!==sourceId);
  layout.splice(layout.indexOf(targetId)+(target.after?1:0),0,sourceId);
  changeDashboardLayout(layout);
  app.querySelector('[data-dashboard-widget="'+CSS.escape(sourceId)+'"] .dashboard-grip')?.focus({preventScroll:true});
}
document.addEventListener('pointerup',finishDashboardDrag);
document.addEventListener('pointercancel',finishDashboardDrag);

// gridPM project navigation
const studioTypes={
 charter:['Projektauftrag','document'],Dashboard:['Projektübersicht','dashboard'],summary:['Management Summary','chart'],
 Canvas:['Grid','canvas'],Kanban:['Kanban','kanban'],Liste:['Item-Liste','list'],Backlog:['Backlog','stack'],Gantt:['Gantt','bars'],
 finances:['Budget','wallet'],time:['Zeiterfassung','clock'],calendar:['Kalender','calendar'],resources:['Ressourcen','people'],
 'org-builder':['Organisation','org'],workflows:['Workflows','workflow'],notes:['Notizen','document'],files:['Dateien','assets'],chat:['Chat','chat'],
 requirements:['Anforderungen','task'],stakeholders:['Stakeholder','stakeholders'],risks:['Risiken','alert'],group:['Gruppe','directory'],artifacts:['Item-Verwaltung','items'],settings:['Einstellungen','gear']
};
const studioViews=['Canvas','Kanban','Liste','Backlog','Gantt'];
let stAuto;
let studioId='',studioPanel='',studioPick='',studioTab='',studioFilter={},studioActor='',studioDocPending=null;
const uid=()=>crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-');
const stKey=k=>'gridpm-'+(demoSession?'demo-':'')+actor+'-'+(projectId||'company')+'-'+k;
const stPref=(k,fallback=[])=>{try{return JSON.parse(preferences.getItem(stKey(k)))??fallback}catch{return fallback}};
const stStore=(k,v)=>preferences.setItem(stKey(k),JSON.stringify(v));
const stBtn=(op,html,id='',cls='',tip='')=>'<button type="button" class="st-btn '+cls+'" data-st="'+e(op)+'" data-key="'+e(id)+'" '+(tip?'title="'+e(tip)+'" aria-label="'+e(tip)+'"':'')+'>'+html+'</button>';
const stOptions=(rows,k)=>rows.map(([v,t])=>'<option value="'+e(v)+'" '+(k===v?'selected':'')+'>'+e(t)+'</option>').join('');
const stField=(title,body)=>'<label class="st-field">'+e(title)+body+'</label>';
const stSelect=(title,k,rows,v)=>stField(title,'<select name="'+k+'">'+stOptions(rows,v)+'</select>');
const stText=(title,k,v='',extra='')=>stField(title,'<input maxlength="120" name="'+k+'" value="'+e(v)+'" '+extra+'>');
const stArea=(title,k,v='')=>stField(title,'<textarea rows="3" maxlength="2000" name="'+k+'">'+e(v)+'</textarea>');
const stSave=(label='Speichern')=>'<button class="st-btn st-solid">'+e(label)+'</button>';
const stForm=(op,body,label,id='')=>'<form class="st-form" data-stform="'+op+'" data-key="'+e(id)+'">'+body+stSave(label)+'</form>';
const stType=()=>section==='project'?view:section;
const stFirst={id:'charter',type:'charter',title:'Projektauftrag'};
const stParts=()=>project()?.parts||[];
const stPartOptions=()=>[['','Gesamtprojekt'],...stParts().map(t=>[t.id,t.title])];
const stPartName=id=>stParts().find(t=>t.id===id)?.title||'Gesamtprojekt';
// Only explicitly chosen modules belong to the rail. The read-only demo has its own sample layout.
function stModules(){
 return project()?.modules??(demoPreview&&project()?previousProjectMenu(project()):[]);
}
function previousProjectMenu(p){
 const views=projectViews(p);
 const entry=(type,folder='')=>({type,id:type,title:studioTypes[type][0],scope:'',folder,views:p?.notebookViews?.[type]});
 const group=(id,title,keys)=>[{type:'group',id,title,folder:'',scope:''},...keys.map(k=>entry(k,id))];
 return [...group('control','Projektsteuerung',['Dashboard',...views.filter(k=>k==='Gantt'),'finances']),
   ...views.filter(k=>!['Dashboard','Gantt'].includes(k)).map(k=>entry(k)),
   ...group('team','Projektteam',['resources','org-builder','time','calendar']),
   ...group('tools','Weitere Werkzeuge',['workflows','artifacts']),entry('files')];
}
const stClosed=()=>stPref('closed',['team','tools']);
const stAllowed=type=>!['Dashboard',...studioViews].includes(type)||projectViews(project()).includes(type);
const stActive=()=>stType()==='charter'?stFirst:stModules().find(m=>m.id===studioId&&m.type===stType())||stModules().find(m=>m.type===stType());
const scopeTypes=[...studioViews,'risks','requirements','finances','notes','summary'];
function moduleScope(m){
 return m&&scopeTypes.includes(m.type)?m.scope||stModules().find(g=>g.id===m.folder)?.scope||'':'';
}
function scopeBudget(){
 const part=stParts().find(t=>t.id===stScope());
 if(!part)return projectBudget(project());
 return project().items.filter(i=>i.subprojectId===part.id).reduce((sum,i)=>{
  const costs=itemBudget(i);
  sum.actual+=Math.round(costs.actual*100)/100;
  sum.target+=Math.round(costs.target*100)/100;
  return sum;
 },{planned:part.planned,target:0,actual:(part.bookedCents||0)/100});
}
let previewModule='';
function stScope(){
 if(!project())return '';
 const m=stActive();
 return m?.id===stUnscope?'':moduleScope(m);
}
const stEdit=()=>!demoPreview&&!!project()&&!project().closedAt&&(actor==='lea'||charterItem()?.projectLead===actor||canCreateProjectItem(current.data,project(),actor));
const stSend=(op,fields={},paint=false)=>update({action:'studio',op,...fields},current.revision,paint);
const stReq=()=>project().requirements||[];
const stRisk=()=>items().flatMap(item=>(item.risks||[]).map(r=>({...r,item})));
const stLinks=r=>items().filter(i=>i.requirementIds?.includes(r.id));
let activeBlock='';
const openBranches=()=>stPref('branches',[]);
function branchSet(id,open){
 const ids=new Set(openBranches());
 if(open)ids.add(id);else ids.delete(id);
 stStore('branches',[...ids]);
}
function moduleChildren(m){
 if(!m||!paperTypes.has(m.type))return [];
 const pages=pageViews(m).filter(key=>key!=='native').flatMap(key=>{
  const label=key==='native'?studioTypes[m.type]:paperChoices[key];
  return label?[{key,title:label[0],symbol:label[1]}]:[];
 });
 if(pages.length&&pageViews(m).includes('native'))pages.push({key:'native',title:studioTypes[m.type][0],symbol:studioTypes[m.type][1]});
 if(m.type==='finances'&&!moduleScope(m)){
  for(const v of [...(project().calculations||[])].reverse()){
   pages.push({key:'v'+v.number,title:'Version '+v.number,symbol:'clock',status:calcStates[v.status]});
  }
 }
 return pages;
}
function blockSelection(){
 const m=stActive();
 if(!m)return '';
 if(m.type==='finances'&&subTab==='versions'&&calcView?.project===projectId&&calcView.number)return 'v'+calcView.number;
 return activeBlock.startsWith(m.id+'|')?activeBlock.split('|')[1]:'';
}
function recordModuleVisit(key){
 stStore('visits',[key,...stPref('visits').filter(k=>k!==key)].slice(0,16));
}
function goBlock(id,key){
 const m=id==='charter'?stFirst:stModules().find(row=>row.id===id);
 if(!m||!moduleChildren(m).some(row=>row.key===key))return;
 branchSet(id,true);
 stGo(id,key);
}
function focusBlock(key){
 const el=app.querySelector('[data-paper-block="'+CSS.escape(key)+'"]');
 if(!el)return;
 el.tabIndex=-1;
 el.focus({preventScroll:true});
 el.scrollIntoView({block:'start',inline:'nearest'});
}
function recentPages(mods,cur){
 const currentKey=cur?.id+(blockSelection()?'|'+blockSelection():'');
 return stPref('visits').flatMap(value=>{
  const [id,part]=value.split('|');
  const m=id==='charter'?stFirst:mods.find(x=>x.id===id);
  if(!m||value===currentKey||m.type==='group')return [];
  const child=part&&moduleChildren(m).find(t=>t.key===part);
  if(part&&!child)return [];
  const folder=mods.find(f=>f.id===m.folder);
  const title=[m.title,child?.title,folder?.title].filter(Boolean).join(' / ');
  return [stBtn(part?'block':'go',icon(child?.symbol||studioTypes[m.type]?.[1]||'list')+'<span>'+e(title)+'</span>',value,'recent-link',title)];
 }).slice(0,3).join('');
}

function stGo(id,block=''){
  const m=id==='charter'?stFirst:stModules().find(x=>x.id===id);
  if(!m||!stAllowed(m.type))return;
  if(innerWidth<850)sideCollapsed=true;
  if(m.folder&&stClosed().includes(m.folder))stStore('closed',stClosed().filter(k=>k!==m.folder));
  if(m.type==='Liste'){
    Object.assign(itemListFilters,{category:'all',person:'',status:'',due:'',attention:false});
    for(const k of Object.keys(itemListMultiLabels))itemListFilters[k].clear();
  }
  if(m.type==='Kanban'){kanbanMine=false;kanbanDue=''}
  previewModule=studioPanel=studioPick=studioTab='';studioId=id;
  activeBlock=block?id+'|'+block:'';
  stUnscope='';recordModuleVisit(activeBlock||id);
  if(m.type==='time')preferences.setItem('gridpm-time-'+actor+'-'+projectId,'on');
  if(m.type==='files')resetAssets('project');
  if(m.type==='finances'){subTab='';calcView=null}
  if(['Dashboard',...studioViews].includes(m.type)){
    section='project';view=m.type;subTab='';render();
  }else openSection(m.type,null,true);
  if(/^v[0-9]+$/.test(block)){
   if(!pageViews(m).includes('native'))previewModule=m.id;
   calcView={project:projectId,edit:false,number:Number(block.slice(1))};
   subTab='versions';render();
   app.querySelector('.calc-version[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  }else if(block)focusBlock(block);
}
function stPickGroup(){
 const rail=app.querySelector('.st-rail');
 if(sideCollapsed){sideCollapsed=false;render();return stPickGroup()}
 rail.classList.add('choosing');
 const candidates=stModules().filter(m=>m.type!=='group'&&!m.folder);
 for(const row of rail.querySelectorAll('.rail-links>.st-row:not(.child)')){
  const btn=row.querySelector('[data-st=go]');
  if(!btn||!candidates.some(m=>m.id===btn.dataset.key))continue;
  const pick=document.createElement('input');
  pick.type='checkbox';pick.value=btn.dataset.key;pick.setAttribute('aria-label',btn.title+' auswählen');
  row.prepend(pick);
 }
 rail.querySelector('.st-switch').innerHTML=stBtn('cancelPick','Abbrechen')+stBtn('finishPick','Weiter →','','active');
 rail.querySelector('.rail-links').insertAdjacentHTML('afterbegin','<div class="nb-instruction">Module für die Gruppe wählen</div>'+stBtn('library','Aus Vorlage erstellen','templates'));
 rail.querySelector('.rail-links').scrollTop=0;
}
function orderOptions(rows,id,folder){
 const peers=rows.filter(m=>m.id!==id&&(m.folder||'')===folder);
 const index=rows.findIndex(m=>m.id===id);
 const next=rows.slice(index+1).find(m=>m.id!==id&&(m.folder||'')===folder);
 return stOptions([...peers.map(m=>[m.id,'Vor '+m.title]),['','Am Ende']],index>=0&&(rows[index].folder||'')===folder?next?.id||'':'');
}
let railDrag=null,railSaving=false;
function clearRailMark(){
 app.querySelectorAll('[data-rail-drop]').forEach(node=>delete node.dataset.railDrop);
}
function railTarget(ev){
 if(!railDrag||railDrag.project!==projectId)return;
 const node=ev.target.closest('.rail-links>[data-rail-id]');
 if(!node||railDrag.id===node.dataset.railId)return;
 const rows=stModules(),target=rows.find(m=>m.id===node.dataset.railId);
 if(!target||target.folder&&railDrag.group)return;
 const box=node.getBoundingClientRect(),ratio=(ev.clientY-box.top)/box.height;
 const inside=target.type==='group'&&!railDrag.group&&ratio>.23&&ratio<.77;
 const folder=inside?target.id:target.folder||'';
 const next=rows.slice(rows.indexOf(target)+1).find(m=>m.id!==railDrag.id&&(m.folder||'')===folder);
 const mode=inside?'inside':ratio>.5?'after':'before';
 return {node,mode,folder,before:inside?'':mode==='before'?target.id:next?.id||''};
}
app.addEventListener('dragstart',ev=>{
 const node=ev.target.closest('.st-rail:not(.choosing) .rail-links>[data-rail-id]');
 if(!node)return;
 if(railSaving||!stEdit()){ev.preventDefault();return}
 const id=node.dataset.railId;
 railDrag={id,project:projectId,group:stModules().find(m=>m.id===id)?.type==='group'};
 ev.dataTransfer.setData('application/x-gridpm-module',id);
 ev.dataTransfer.effectAllowed='move';
},true);
app.addEventListener('dragover',ev=>{
 if(!railDrag)return;
 clearRailMark();
 const target=railTarget(ev);if(!target)return;
 ev.preventDefault();ev.stopPropagation();
 ev.dataTransfer.dropEffect='move';
 target.node.dataset.railDrop=target.mode;
},true);
app.addEventListener('dragend',()=>{railDrag=null;clearRailMark()},true);
app.addEventListener('drop',async ev=>{
 if(!railDrag)return;
 ev.preventDefault();ev.stopPropagation();
 const target=railTarget(ev),{id,project:pid}=railDrag;
 railDrag=null;clearRailMark();
 if(!target||!stEdit()||!stSafeNav())return;
 const rows=stModules(),modules=moveMenuEntry(rows,id,target.folder,target.before);
 if(rows===modules)return;
 railSaving=true;
 try{
  await stFlush();
  if(pid!==projectId||JSON.stringify(rows)!==JSON.stringify(stModules()))return notify('Projektmenü hat sich geändert. Bitte erneut verschieben.');
  if(await stSend('layout',{modules})&&pid===projectId){
   if(target.folder)stStore('closed',stClosed().filter(k=>k!==target.folder));
   if(studioId===id){
    stUnscope='';
    if(stType()==='finances'&&stScope()){subTab='';calcView=null;activeBlock=''}
   }
   render();
   app.querySelector('[data-rail-id="'+CSS.escape(id)+'"] .st-link')?.focus({preventScroll:true});
  }
 }finally{railSaving=false}
},true);

function stRail(){
 const mods=stModules().filter(m=>stAllowed(m.type)&&(m.type!=='time'||timeVisible()));
 const fav=stPref('stars'),closed=stClosed(),cur=stActive();
 const branches=openBranches(),selected=blockSelection();
 const row=(m,child=false,shortcut=false)=>{
  const children=shortcut?[]:moduleChildren(m);
  const expanded=branches.includes(m.id)&&!sideCollapsed;
  const group=m.type==='group',star=fav.includes(m.id),on=cur?.id===m.id;
  const title=(group?'<span class="st-caret">'+(icon(closed.includes(m.id)?'right':'down'))+'</span>':'')+icon(studioTypes[m.type][1])+'<span>'+e(m.title)+'</span>'+(m.scope?'<small title="'+e(stPartName(m.scope))+'">'+icon('funnel')+'</small>':'');
  const drag=!shortcut&&!sideCollapsed&&m.id!=='charter'&&stEdit()?' data-rail-id="'+e(m.id)+'" draggable="true"':'';
  return '<div class="st-row '+(on&&!(expanded&&selected&&children.some(c=>c.key===selected))?'active ':'')+(child?'child':'')+'"'+drag+'>'+
  (children.length?'<button type="button" class="st-btn st-version-toggle" data-st="versions" data-key="'+e(m.id)+'" aria-label="Blöcke von '+e(m.title)+'" aria-expanded="'+expanded+'">'+(icon(expanded?'down':'right'))+'</button>':'')+stBtn(group?'fold':'go',title,m.id,'st-link',m.title)+
   (m.id==='charter'?'<small class="project-pin" title="Angeheftet" aria-label="Angeheftet">'+icon('pin')+'</small>':(!group?stBtn('star',icon(star?'star-fill':'star'),m.id,'st-hover '+(star?'starred':''),star?'Favorit entfernen':'Favorisieren'):'')+
   (stEdit()?stBtn('edit',icon('more'),m.id,'st-hover','Bearbeiten') :''))+'</div>'+
  (children.length&&expanded?'<div class="st-versions'+(child?' nested':'')+'">'+children.map(v=>stBtn('block',icon(v.symbol)+'<span>'+e(v.title)+'</span>'+(v.status?'<small>'+e(v.status)+'</small>':''),m.id+'|'+v.key,on&&selected===v.key?'active':'',v.title)).join('')+'</div>':'');
 };
 const favorites=mods.filter(m=>fav.includes(m.id));
 return '<nav class="sidebar project-rail st-rail '+(sideCollapsed?'compact':'')+'" aria-label="Projekt">'+
 '<div class="st-switch">'+projectSwitcher(project())+'</div>'+row(stFirst)+'<div class="rail-links">'+
 (favorites.length?'<div class="st-caption">Favoriten</div>'+'<div class="nb-stars">'+favorites.map(m=>row(m,false,true)).join('')+'</div>':'')+'<div class="st-gap"></div>'+
 mods.filter(m=>!m.folder).map(m=>row(m)+(m.type==='group'&&!closed.includes(m.id)?mods.filter(a=>a.folder===m.id).map(a=>row(a,true)).join(''):'')).join('')+
 '</div>'+(stEdit()?'<div class="st-add">'+stBtn('library',icon('plus-lg')+' <span>Modul</span>','','','Modul hinzufügen')+stBtn('group',icon('plus-lg')+' <span>Gruppe</span>','','','Gruppe hinzufügen')+'</div>':'')+
 stDock()+'</nav>';
}
function stDock(){
 const count=unreadCount(projectEvents(current,actor));
 const jump=(k,s,t)=>stBtn(k,icon(s)+'<span>'+e(t)+'</span>','','st-link'+(agentPageOpen()?' active':''),t);
 return '<div class="st-dock">'+
 stBtn('inbox',icon('mail')+'<span>Posteingang</span>'+(count?'<small>'+count+'</small>':''),'','st-link'+((project()?section:page)==='notifications'?' active':''),'Posteingang')+
 (companyCan(current.data,actor,'gridbot')?jump('agents','spark','Agenten'):'')+
 stBtn('desk',avatar(actor)+'<span>'+e(name(actor))+'</span>'+icon('down'),'','st-link '+((project()?section:page)==='desk'?'active':''),'Mein Arbeitsplatz')+'</div>';
}
function stHead(){
 const m=stActive(),parent=stModules().find(x=>x.id===m?.folder);
 return '<div class="st-crumb">'+(mayRename()?'<button type="button" class="jp-name" data-rename title="Projekt umbenennen">'+e(project().title)+icon('pencil')+'</button>':'<span>'+e(project().title)+'</span>')+' / '+(parent?e(parent.title)+' / ':'')+'<strong>'+icon(({notifications:'mail',bot:'spark'})[section]||studioTypes[stType()]?.[1]||'document')+e(section==='notifications'?'Posteingang':section==='bot'?'Agenten':section==='desk'?'Mein Arbeitsplatz':m?.title||studioTypes[stType()]?.[0]||projectNav.find(r=>r[0]===section)?.[2]||'Projekt')+'</strong></div>'+
 (!m&&stEdit()&&studioTypes[stType()]&&stAllowed(stType())?stBtn('installModule',icon('plus-lg')+' Ins Menü',stType(),'nb-add-current','Als Modul hinzufügen'):'')+
 (studioViews.includes(stType())?stFilterMenu():stUnscope&&stUnscope===m?.id?stBtn('restore','Teilprojekt wiederherstellen'):stScope()?stBtn('unscope',icon('directory')+e(stPartName(stScope()))+icon('closeX'),'','st-scope','Gesamtprojekt anzeigen'):'')+
 (m&&companyCan(current.data,actor,'gridbot')?stBtn('contextAgent',icon('spark'),'','context-agent'+(studioPanel==='agents'?' active':''),'Agenten für '+m.title):'')+
 ['files','chat'].filter(t=>stModules().some(m=>m.type===t)&&stType()!==t).map(t=>stBtn('panel',icon(studioTypes[t][1]),t,'st-tool',studioTypes[t][0])).join('');
}
document.addEventListener('keydown',ev=>{
 if(ev.key!=='Escape')return;
 const filter=app.querySelector('.st-filter[open]');
 if(filter){filter.open=false;filter.querySelector('summary').focus()}
 else if(app.querySelector('.choosing'))render();
});
function stFilterMenu(){
 const f=studioFilter,active=Object.values(f).some(Boolean);
 const tags=k=>companyTags(current.data).filter(t=>t.kind===k).map(t=>[t.id,t.title||t.name]);
 const sel=(k,t,rows)=>!rows.length&&!f[k]?'':'<label><span>'+t+'</span><small>'+e(rows.find(([id])=>id===f[k])?.[1]||'')+'</small>'+icon('right')+'<select aria-label="'+t+'" data-stfilter="'+k+'">'+stOptions([['','Alle'],...rows],f[k])+'</select></label>';
 return (stUnscope&&stUnscope===stActive()?.id?stBtn('restore','Teilprojekt wiederherstellen'):'')+(stScope()?stBtn('unscope',icon('directory')+e(stPartName(stScope()))+icon('closeX'),'','st-scope','Gesamtprojekt anzeigen'):'')+
 '<details class="st-filter"><summary class="'+(active||stScope()?'active':'')+'" title="Filter" aria-label="Filter">'+icon('funnel')+' Filter'+(active?' / '+Object.values(f).filter(Boolean).length:'')+'</summary><div>'+
 stBtn('mine',icon('people')+' Nur meine'+(f.user==='me'?icon('check'):''),'','ux-mine'+(f.user==='me'?' active':''))+
 sel('user','Zugewiesen an',[['me','Mich'],['team','Mein Team'],['unassigned','Nicht zugewiesen'],...projectPeople(current.data,project()).filter(a=>a.id!==actor).map(a=>[a.id,a.name])])+
 '<label><span>Fällig bis</span><small>'+e(f.date?formatDate(f.date):'')+'</small>'+icon('right')+'<input aria-label="Fällig bis" type="date" data-stfilter="date" value="'+e(f.date)+'"></label>'+
 sel('type','Kategorie',Object.entries(typeNames))+sel('status','Status',Object.entries(statusNames))+sel('skill','Kompetenz',tags('competency'))+sel('role','Verantwortung',tags('responsibility'))+
 (f.attention?stBtn('dismissAttention','Handlungsbedarf '+icon('closeX')):'')+
 (active?stBtn('clear','Filter löschen'):'')+(stScope()?stBtn('unscope','Gesamtprojekt anzeigen'):'')+'</div></details>';
}
let stUnscope='';
function stMatch(i){
 if(!i)return false;
 const f=studioFilter,team=current.data.people.find(t=>t.id===actor)?.teamId;
 const who=[i.assignee,i.responsible,i.projectLead].filter(Boolean);
 const tags=entityTagIds(current.data,i);
 return (!stScope()||i.subprojectId===stScope())&&(!f.type||f.type===i.type)&&(!f.status||i.status===f.status)&&
 (!f.attention||projectAttention(i))&&(!f.user||(f.user==='unassigned'?!who.length:f.user==='team'?current.data.people.some(t=>who.includes(t.id)&&(team?t.teamId===team:t.id===actor)):who.includes(f.user==='me'?actor:f.user)))&&
 (!f.date||itemDueDate(i)&&itemDueDate(i)<=f.date)&&(!f.skill||tags.includes(f.skill))&&(!f.role||tags.includes(f.role));
}

function stPop(title,html,wide=false){
 closePaperMenu();
 let d=document.getElementById('st-popup');
 if(!d){d=document.createElement('dialog');d.id='st-popup';document.body.append(d);d.addEventListener('close',()=>{if(!d.open)d.remove()})}
 d.className=wide?'st-wide':'';
 d.innerHTML='<header>'+e(title)+stBtn('close',icon('closeX'),'','','Schließen')+'</header><div class="st-body">'+html+'</div>';
 offerDrafts(d);
 if(!d.open)d.showModal();
}
function stClose(){document.getElementById('st-popup')?.close()}
const stSections=[['Planung',['Canvas','Kanban','Liste','Backlog','Gantt','finances','time','calendar']],['Zusammenarbeit',['notes','files','chat','resources','org-builder','workflows']],['Steuerung',['requirements','stakeholders','risks','artifacts']],['Insights',['Dashboard','summary']]];
const stBuild=type=>({id:uid(),title:studioTypes[type][0],type,scope:'',folder:''});
function stTemplates(){
 return [['Filiale','Canvas','Kanban','finances','notes','files'],['Projektsteuerung','Dashboard','summary','requirements','stakeholders','risks'],['Sprint','Backlog','Kanban','notes'],['Besprechungsprotokoll','notes']].map(([title,...types])=>({title,modules:types.map(type=>({...stBuild(type),id:type})),texts:title==='Besprechungsprotokoll'?[{page:'notes',body:'<h3>Teilnehmende</h3><p><br></p><h3>Entscheidungen</h3><p><br></p><h3>Nächste Schritte</h3><p><br></p>'}]:[]})).concat(current.data.moduleTemplates||[]);
}
function stLibrary(tab='modules'){
 const tabs=[['modules','Modulbibliothek'],['templates','Template-Bibliothek'],['agents','Agenten']];
 const templates=tab==='templates'?stTemplates():[];
 const workflows=current.data.workflows.filter(w=>w.method===project().method);
 const body=tab==='templates'?'<div class="nb-library nb-templates"><section><div class="st-caption">Projektvorlagen</div>'+
 templates.map((t,j)=>stBtn('templatePreview',icon('templates')+e(t.title),j)).join('')+
 (project().modules==null?stBtn('oldMenu',icon('templates')+' Bisheriges Projektmenü'):'')+
 (workflows.length?'<div class="st-caption">Workflow-Vorlagen</div>'+workflows.map(w=>stBtn('wf',icon('workflow')+e(w.title),w.id)).join(''):'')+
 (actor==='lea'?'<div class="st-caption">Vorlagen verwalten</div>'+stBtn('export',icon('plus-lg')+' Aktuelles Menü speichern')+stBtn('budgetTpl',icon('plus-lg')+' Budgetvorlage erstellen'):'')+'</section><aside></aside></div>':
 tab==='agents'?(companyCan(current.data,actor,'gridbot')?'<div class="nb-library nb-agents"><section><div class="st-caption">Projektagenten</div>'+
 stBtn('agents',icon('bot')+' Agenten öffnen')+stBtn('job',icon('wallet')+' Budgetcontroller','','active')+
 '</section><aside><div><small>Finanzen</small><h3>'+icon('wallet')+'Budgetcontroller</h3><p>Prüft die Kosten im Projekt und weist auf Abweichungen hin.</p><p class="nb-hint">Lege Schwellenwert und Zeitplan fest. Prüfe den Auftrag vor der Aktivierung.</p></div>'+
 stBtn('job','Budgetcontroller einrichten','','st-solid')+'</aside></div>':'Keine Berechtigung.'):
 '<div class="nb-library"><section><input type="search" aria-label="Modul suchen" placeholder="Modul suchen …"><div class="nb-choices">'+stSections.map(([title,keys])=>'<section><div class="st-caption">'+title+'</div>'+keys.filter(stAllowed).map(k=>stBtn('add',icon(studioTypes[k][1])+e(studioTypes[k][0]),k)).join('')+'</section>').join('')+'</div></section><aside></aside></div>';
 const removed=(project().documents||[]).filter(d=>!d.notebook&&d.page!=='charter'&&!stModules().some(m=>m.id===d.page));
 const recover=removed.length&&tab==='modules'?'<details><summary>Entfernte Notizseiten</summary>'+removed.map(d=>stBtn('recover',e(d.title||'Notizen'),d.page)).join('')+'</details>':'';
 stPop('Zum Projekt hinzufügen','<div class="st-tabs">'+tabs.map(([k,t])=>stBtn('library',t,k,k===tab?'active':'')).join('')+'</div>'+body+recover,true);
 const library=document.querySelector('#st-popup .nb-library');
 if(!library)return;
 const input=library.querySelector('input'),preview=library.querySelector('aside');
 if(tab==='agents')return;
 if(tab==='templates'){
  const choices=[...library.querySelectorAll('[data-st=templatePreview]')];
  function select(btn){
   const j=btn.dataset.key,t=templates[j];
   for(const choice of choices)choice.classList.toggle('active',choice===btn);
   preview.innerHTML='<div><small>Vorlage</small><h3>'+e(t.title)+'</h3><div class="nb-hint">'+
    t.modules.map(m=>'<div>'+icon(studioTypes[m.type]?.[1]||'document')+e(m.title)+(stAllowed(m.type)?'':' (nicht verfügbar)')+'</div>').join('')+
    '</div>'+(t.planned!=null?'<p>Planwert '+money(t.planned)+'</p>':'')+'</div>'+stBtn('apply','Vorlage verwenden',j,'st-solid');
  }
  for(const btn of choices)btn.onclick=()=>select(btn);
  if(choices.length)select(choices[0]);
  return;
 }
 const choices=[...library.querySelectorAll('[data-st=add]')];
 function show(btn){
  for(const item of choices)item.classList.toggle('active',item===btn);
  if(!btn){preview.innerHTML='<p class="muted">Keine passenden Module.</p>';return}
  const k=btn.dataset.key;
  const [label,symbol]=studioTypes[k];
  const installed=stModules().filter(m=>m.type===k);
  preview.innerHTML='<div><small>Modul</small><h3>'+icon(symbol)+e(label)+'</h3><p>'+e(moduleHints[k])+'</p>'+
    (paperTypes.has(k)?'<p class="nb-hint">Beginne auf einem leeren Blatt. Über „Blöcke“ im Plus-Menü kannst du '+e(label)+' und weitere Projektdaten einblenden.</p>':'')+
    (installed.length?'<small>Bereits im Projekt</small>'+installed.map(m=>stBtn('openModule',icon(symbol)+e(m.title),m.id)).join(''):'')+'</div>'+
    (installed.length||stParts().length||stModules().some(m=>m.type==='group')?
      stBtn('installModule','Einrichten',k,'st-solid'):
      '<div class="ux-install">'+stBtn('installModule','Anpassen',k)+stBtn('directModule',icon('plus-lg')+' Hinzufügen',k,'st-solid')+'</div>');
 }
 for(const btn of choices){
  btn.onpointerenter=()=>show(btn);
  btn.onfocus=()=>show(btn);
 }
 input.oninput=()=>{
  const text=input.value.trim().toLowerCase();
  for(const btn of choices)btn.hidden=!btn.textContent.toLowerCase().includes(text);
  for(const part of library.querySelectorAll('.nb-choices section'))part.hidden=!part.querySelector('button:not([hidden])');
  show(choices.find(b=>!b.hidden));
 };
 input.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();choices.find(b=>!b.hidden)?.click()}};
 show(choices[0]);
 if(innerWidth>720)input.focus();

}
function stEditModule(id,type){
 const mods=stModules(),m=mods.find(m=>m.id===id)||stBuild(type);
 const group=m.type==='group',parent=mods.find(m=>m.id===stActive()?.folder);
 const choices=mods.filter(a=>a.type!=='group'&&(!a.folder||a.folder===id));
 const folder=stSelect('Gruppe in der Seitenleiste','folder',[['','Ohne Gruppe'],...mods.filter(x=>x.type==='group').map(x=>[x.id,x.title])],id?m.folder:parent?.id);
 stPop(studioTypes[m.type][0]+(id?' bearbeiten':' hinzufügen'),stForm('module',
 '<input type="hidden" name="type" value="'+m.type+'">'+stText('Name','title',m.title,'required')+(!group&&mods.some(x=>x.type==='group')?folder:'')+
 (id?stField('Position im Menü','<select name="before">'+orderOptions(mods,id,m.folder||'')+'</select>'):'')+
 (group||scopeTypes.includes(m.type)?stSelect('Teilprojekt','scope',[...stPartOptions().map(([k,t])=>[k,!k&&!group&&(id?m.folder:parent)?'Von Gruppe übernehmen':t]),['+','Teilprojekt anlegen']],id?m.scope:'')+
 '<div hidden id="st-newpart">'+stText('Neues Teilprojekt','part')+'</div>':'')+
 (group?'<div class="st-picks">'+choices.map(a=>'<label><input type="checkbox" name="member" value="'+e(a.id)+'" '+(id&&a.folder===id?'checked':'')+'>'+icon(studioTypes[a.type][1])+e(a.title)+'</label>').join('')+'</div>'+(!id?stBtn('library','Gruppe aus Vorlage','templates'):''):''),
 id?'Speichern':'Hinzufügen',id));
 const form=document.querySelector('#st-popup form');
 form.closest('dialog').querySelector('header').insertAdjacentHTML('afterbegin','<span class="module-mark">'+icon(studioTypes[m.type][1])+'</span>');
 const save=form.querySelector('.st-solid');
 save.insertAdjacentHTML('beforebegin','<footer class="module-actions">'+(id?stBtn('remove',group?'Gruppe auflösen':'Aus Menü entfernen',id,'st-remove'):'')+stBtn('close','Abbrechen')+'</footer>');
 form.querySelector('footer').append(save);
 form.elements.title.select();

}
function stTemplateDialog(j){
 const t=stTemplates()[j];
 const pages=t.modules.filter(m=>m.type!=='group'&&stAllowed(m.type));
 if(!pages.length)return notify('Keine passenden Module für diese Projektmethode.');
 const groups=t.modules.filter(m=>m.type==='group'&&pages.some(page=>page.folder===m.id));
 const title=groups.length>1?'<input type="hidden" name="title" value="'+e(t.title)+'">':stText(groups.length||pages.length>1?'Gruppenname':'Seitenname','title',groups[0]?.title||t.title,'required');
 stPop('Vorlage hinzufügen',stForm('apply',title+stSelect('Teilprojekt','scope',[...stPartOptions(),['+','Teilprojekt anlegen']])+
 '<div hidden id="st-newpart">'+stText('Neues Teilprojekt','part')+'</div><div class="nb-restore">'+pages.map(m=>'<div>'+icon(studioTypes[m.type][1])+e((m.folder?groups.find(g=>g.id===m.folder)?.title+' / ':'')+m.title)+'</div>').join('')+'</div>'+(t.planned!=null?'<p>Ersetzt den Planwert im gewählten Bereich durch '+money(t.planned)+'.</p>':''),'Hinzufügen',j));
}
// The text and the selected views are independent parts of the same project page.
const paperChoices={
 properties:['Projektdaten','document'],progress:['Fortschritt','chart'],open:['Offene Aufgaben','task'],
 mine:['Mir zugewiesen','people'],milestones:['Meilensteine','target'],dates:['Termine','calendar'],
 people:['Projektteam','people'],costs:['Budgetübersicht','wallet'],issues:['Offene Risiken','alert'],
 needs:['Anforderungen','list'],decisions:['Freigaben','check']
};
function paperTools(id){
 const edit=stEdit();
 const agent=companyCan(current.data,actor,'gridbot')&&!project().closedAt;
 if(!edit&&!agent)return '';
 const button=(op,symbol,title)=>{
  const markup=stBtn(op,icon(symbol),id,'',title);
  return op==='blockAgent'?markup:markup.replace('<button ','<button aria-expanded="false" ');
 };
 return '<div class="paper-tools" role="group" aria-label="Blockaktionen">'+
 (edit?button('moveBlock','grip-vertical','Block verschieben'):'')+
 (agent?button('blockAgent','spark','Agent für diesen Block einrichten'):'')+
 (edit?button('removeBlock','trash','Block entfernen'):'')+
 button('moreBlock','more','Weitere Aktionen')+'</div>';
}
const paperNodes=()=>[...app.querySelectorAll('[data-paper-id]')].filter(n=>{
 const editor=n.querySelector('.paper-text');
 return !editor||editor.textContent.trim()||editor.querySelector('table,hr');
});
const newTextId=()=> 'text:b'+uid().replace(/-/g,'').slice(0,20);
function blockId(node){return node.dataset.paperId}
function closeBlockTools(restore=false){
 const menu=document.getElementById('paper-actions');
 if(!menu)return;
 const trigger=menu.trigger;
 menu.remove();
 trigger.setAttribute('aria-expanded','false');
 if(restore)trigger.focus({preventScroll:true});
}
function blockOptions(btn,mode){
 const move=mode===true;
 const open=btn.getAttribute('aria-expanded')==='true';
 closeBlockTools();
 if(open)return;
 const node=btn.closest('[data-paper-id]'),id=blockId(node),nodes=paperNodes(),index=nodes.indexOf(node);
 const menu=document.createElement('div');
 menu.id='paper-actions';menu.trigger=btn;
 menu.setAttribute('role','group');menu.setAttribute('aria-label',move?'Block verschieben':'Weitere Aktionen');
 function action(label,symbol,run,disabled=false){
  const button=document.createElement('button');button.type='button';button.disabled=disabled;
  button.innerHTML=icon(symbol)+e(label);
  button.onclick=()=>{closeBlockTools();if(node.isConnected)run()};
  menu.append(button);
 }
 if(mode==='remove'){
  const note=document.createElement('small');
  note.textContent=id.startsWith('text:')?'Textblock samt Inhalt löschen?':'Block entfernen? Die Projektdaten bleiben erhalten.';
  menu.append(note);
  action('Abbrechen','closeX',()=>btn.focus({preventScroll:true}));
  action('Entfernen','trash',()=>changePaperBlock(id,'remove'));
  menu.lastChild.className='block-danger';
 }else if(move){
  action('Nach oben','arrow-up',()=>changePaperBlock(id,'move',index-1),index<=0);
  action('Nach unten','arrow-down',()=>changePaperBlock(id,'move',index+1),index===nodes.length-1);
  if(nodes.length>2){
   action('An den Anfang','chevron-up',()=>changePaperBlock(id,'move',0),index<=0);
   action('Ans Ende','chevron-down',()=>changePaperBlock(id,'move',nodes.length-1),index===nodes.length-1);
  }
  if(nodes.length===1){const note=document.createElement('small');note.textContent='Einziger Block auf dieser Seite';menu.append(note)}
 }else{
  action('Inhalt kopieren','files',async()=>{
   const copy=node.cloneNode(true);
   copy.querySelectorAll('.paper-tools,.paper-plus,.st-format,details:not([open])').forEach(n=>n.remove());
   const fields=node.querySelectorAll('textarea,input,select');
   copy.querySelectorAll('textarea,input,select').forEach((el,i)=>el.replaceWith(fields[i].value));
   copy.querySelectorAll('div,p,li,h2,h3,tr,header,br').forEach(n=>n.after('\n'));
   copy.querySelectorAll('td,th').forEach(n=>n.after('\t'));
   const text=copy.textContent.trim();
   try{await navigator.clipboard.writeText(text);notify('Inhalt kopiert.','success')}catch{prompt('Inhalt kopieren',text)}
  });
  if(stEdit()){
   if(id.startsWith('text:'))action('Duplizieren','file-earmark-plus',()=>changePaperBlock(id,'duplicate'));
   action('Text darunter einfügen','plus-lg',()=>changePaperBlock(id,'insert'));
  }
 }
 document.body.append(menu);btn.setAttribute('aria-expanded','true');
 const rect=btn.getBoundingClientRect();
 menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,rect.right-menu.offsetWidth))+'px';
 menu.style.top=Math.max(6,Math.min(innerHeight-menu.offsetHeight-6,rect.bottom+5+menu.offsetHeight<=innerHeight?rect.bottom+5:rect.top-menu.offsetHeight-5))+'px';
 menu.tabIndex=-1;
 const buttons=[...menu.querySelectorAll('button:enabled')];
 (buttons[0]||menu).focus({preventScroll:true});
 menu.onkeydown=ev=>{
  if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();closeBlockTools(true)}
  if(['ArrowDown','ArrowUp'].includes(ev.key)&&buttons.length){
   ev.preventDefault();buttons[(buttons.indexOf(document.activeElement)+(ev.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();
  }
 };
 menu.onfocusout=ev=>{if(ev.relatedTarget&&!menu.contains(ev.relatedTarget)&&ev.relatedTarget!==btn)closeBlockTools()};
}
document.addEventListener('pointerdown',ev=>{
 const menu=document.getElementById('paper-actions');
 if(menu&&!menu.contains(ev.target)&&!menu.trigger.contains(ev.target))closeBlockTools();
},true);
window.addEventListener('resize',()=>closeBlockTools());
document.addEventListener('scroll',ev=>{if(!ev.target.closest?.('#paper-actions'))closeBlockTools()},true);
let paperChanging=false;
async function changePaperBlock(id,action,position){
 const m=stActive()||stFirst,pid=projectId,page=paperId(m);
 if(!stEdit()||paperChanging)return;
 const nodes=paperNodes(),order=nodes.map(blockId),idx=order.indexOf(id);
 if(idx<0&&action!=='add')return;
 const areas=[...app.querySelectorAll('.paper-text')];
 const html=new Map(areas.map(d=>['text:'+d.dataset.after,stClean(d.innerHTML).trim()]));
 let target=id;
 if(action==='move'){
  if(position<0||position>=order.length||idx===position)return;
  order.splice(idx,1);order.splice(position,0,id);
 }else if(action==='remove'){
  order.splice(idx,1);target=order[idx]||order[idx-1];
 }else if(action==='duplicate'||action==='insert'){
  target=newTextId();order.splice(idx+1,0,target);
  html.set(target,action==='duplicate'?html.get(id):'');
 }else if(action==='add'&&idx===-1)order.push(id);
 else return;
 if(!order.at(-1)?.startsWith('text:'))order.push(newTextId());
 const views=order.filter(k=>!k.startsWith('text:'));
 const body=paperBody(order.filter(k=>k.startsWith('text:')).map(k=>[k.slice(5),html.get(k)||'']));
 if(body.length>45000)return notify('Für diese Aktion ist auf der Seite nicht genug Platz.');
 const inputs=[...app.querySelectorAll('.paper-run,.brief-source,.nb-block')];
 paperChanging=true;
 inputs.forEach(n=>n.inert=true);
 try{
  await briefQueue;await stFlush();
  if(pid!==projectId||paperId(stActive()||stFirst)!==page||!nodes.every(n=>n.isConnected))return;
  if(stDrafts.has(stKey(page))||readLocal('gridpm:paper:'+stKey(page))?.blocked)return notify('Bitte zuerst die Änderungen speichern.');
  const previous=project().documents?.find(d=>d.page===page)?.body||'';
  const ok=await stSend('views',{page,views,blockOrder:order,body,previous});
  if(!ok||projectId!==pid||paperId(stActive()||stFirst)!==page)return;
  previewModule='';
  if(action==='add')branchSet(m.id,true);
  if(action==='remove'&&activeBlock===m.id+'|'+id)activeBlock='';
  if(action==='remove'&&id==='native'&&m.type==='finances'){calcView=null;subTab=''}
  render();
  const next=app.querySelector('[data-paper-id="'+CSS.escape(target||order[0])+'"]');
  next?.scrollIntoView({block:'nearest'});
  if(action==='insert'||action==='duplicate')next?.querySelector('.paper-text')?.focus();
 }finally{paperChanging=false;inputs.forEach(n=>n.inert=false)}
}

let paperDrag=null,ignoreGripClick=null;
document.addEventListener('pointerdown',ev=>{
 const grip=ev.target.closest('[data-st=moveBlock]');
 if(!grip||ev.button!==0||!ev.isPrimary||paperChanging)return;
 ignoreGripClick=null;
 const node=grip.closest('[data-paper-id]');
 paperDrag={grip,node,pointer:ev.pointerId,start:ev.clientY};
 if(ev.isTrusted)grip.setPointerCapture(ev.pointerId);
});
document.addEventListener('pointermove',ev=>{
 const drag=paperDrag;
 if(!drag||ev.pointerId!==drag.pointer)return;
 if(!drag.moved&&Math.abs(ev.clientY-drag.start)<5)return;
 drag.moved=true;closeBlockTools();
 drag.node.classList.add('paper-moving');
 const rest=paperNodes().filter(n=>n!==drag.node);
 drag.marker?.classList.remove('paper-before','paper-after');
 const at=rest.findIndex(n=>{const box=n.getBoundingClientRect();return ev.clientY<box.top+box.height/2});
 drag.position=at<0?rest.length:at;
 drag.marker=at<0?rest.at(-1):rest[at];
 drag.marker?.classList.add(at<0?'paper-after':'paper-before');
});
function finishPaperDrag(ev){
 const drag=paperDrag;
 if(!drag||drag.pointer!==ev.pointerId)return;
 paperDrag=null;
 drag.node.classList.remove('paper-moving');
 drag.marker?.classList.remove('paper-before','paper-after');
 if(!drag.moved)return;
 ignoreGripClick=drag.grip;
 if(ev.type==='pointerup'&&drag.node.isConnected)changePaperBlock(blockId(drag.node),'move',drag.position);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,finishPaperDrag);
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&paperDrag){
  ev.preventDefault();
  finishPaperDrag({pointerId:paperDrag.pointer,type:'pointercancel'});
 }
});

function paperBlock(key,m){
 const data=paperChoices[key];if(!data)return '';
 const scope=stScope(),rows=items().filter(i=>!scope||i.subprojectId===scope);
 const work=rows.filter(i=>!projectAnchor(i)&&!['stakeholders','budget'].includes(i.type));
 let body='';
 if(key==='progress'){
  const done=work.filter(i=>i.status==='done').length;
  body='<progress max="'+(work.length||1)+'" value="'+done+'"></progress> '+done+' von '+work.length+' erledigt';
 }else if(key==='dates'){
  const next=dashboardCalendarEvents(project()).filter(a=>a.day>=dashboardDayFormat.format(new Date())).slice(0,8);
  if(next.length)body=dashboardAgenda(next,true);
 }else if(key==='people'){
  body=projectPeople(current.data,project()).map(a=>'<div class="nb-data-row">'+avatar(a.id)+personLink(a.id)+'</div>').join('');
 }else if(key==='costs'){
  const budget=scopeBudget();
  body=field('Soll',money(budget.target))+field('Plan',budget.planned==null?'—':money(budget.planned))+field('Ist',money(budget.actual));
 }else if(key==='issues'){
  body=stRisk().filter(r=>!r.resolved&&(!scope||r.item.subprojectId===scope)).map(r=>'<div class="nb-data-row">'+stBtn('viewrisk',e(r.text),r.id)+itemLink(r.item)+'</div>').join('');
 }else if(key==='needs'){
  body=stReq().filter(r=>!scope||r.scope===scope).map(r=>'<div class="nb-data-row">'+stBtn('viewreq',e(r.title),r.id)+'<small>'+e(r.status)+'</small></div>').join('');
 }else{
  const selected=work.filter(i=>key==='mine'?[i.assignee,i.responsible].includes(actor)&&i.status!=='done':key==='decisions'?!!i.approval:key==='milestones'?i.type==='milestone':i.status!=='done');
  body=selected.map(i=>'<div class="nb-data-row">'+itemLink(i)+'<small>'+e(formatDate(itemDueDate(i)))+'</small>'+status(i)+'</div>').join('');
 }
 return '<section class="nb-block" data-paper-id="'+e(key)+'" data-paper-block="'+e(key)+'">'+paperTools(key)+'<header>'+icon(data[1])+e(data[0])+'</header>'+
 (body||'<p class="muted">Keine Einträge</p>')+'</section>';
}
let paperRange=null,paperEditor=null;
function closePaperMenu(restore=false){
 document.querySelector('#nb-menu')?.remove();
 if(restore&&paperRange?.startContainer.isConnected){
  paperEditor?.focus({preventScroll:true});
  const sel=getSelection();sel.removeAllRanges();sel.addRange(paperRange);
 }
 paperRange=null;
}
function togglePaperView(key){
 const m=stActive()||stFirst;
 if(pageViews(m).includes(key)&&!confirm('Block von der Seite entfernen? Die Projektdaten bleiben erhalten.'))return;
 return changePaperBlock(key,pageViews(m).includes(key)?'remove':'add');
}
function openPaperMenu(onlyViews,editor=app.querySelector('#st-doc'),trigger=null){
 paperEditor=editor;
 const m=stActive();
 if(!editor||!stEdit()||!m)return;
 closePaperMenu();
 const sel=getSelection();
 if(sel.rangeCount&&editor.contains(sel.anchorNode))paperRange=sel.getRangeAt(0).cloneRange();
 const caret=paperRange?.getBoundingClientRect();
 const box=trigger?.getBoundingClientRect()||(caret?.height?caret:editor.getBoundingClientRect());
 const menu=document.createElement('section');menu.id='nb-menu';menu.setAttribute('aria-label','Seitenbefehle');
 const views=pageViews(m);
 const options=[
 ['heading','Überschrift',icon('type-h2')],['paragraph','Text',icon('type')],['insertUnorderedList','Aufzählung',icon('list-ul')],['insertOrderedList','Nummerierte Liste',icon('list-ol')],
 ['quote','Zitat',icon('quote')],['line','Trennlinie',icon('dash-lg')],['table','Tabelle',icon('table')],['bold','Fett',icon('type-bold')],['italic','Kursiv',icon('type-italic')],['underline','Unterstreichen',icon('type-underline')]
 ];
 if(sel.anchorNode?.parentElement?.closest('table'))options.push(['row','Zeile hinzufügen',icon('plus-lg')],['col','Spalte hinzufügen',icon('plus-lg')]);
 const viewList=Object.entries(paperChoices).filter(([k])=>k!=='properties'||m.id==='charter');
 if(!['charter','notes'].includes(m.type))viewList.unshift(['native',studioTypes[m.type]]);
 menu.innerHTML='<input aria-label="Befehl suchen" placeholder="'+(onlyViews?'Block suchen …':'Befehl oder Block suchen …')+'" type="search"><div role="listbox"></div>';
 document.body.append(menu);
 const search=menu.firstElementChild,list=menu.lastElementChild;
 if(!onlyViews){
  const tabs=document.createElement('nav');
  tabs.innerHTML='<button type="button" aria-pressed="true">Inhalt</button><button type="button" aria-pressed="false">Blöcke</button>';
  search.after(tabs);
  tabs.onclick=ev=>{
   if(!ev.target.matches('button'))return;
   onlyViews=ev.target===tabs.lastElementChild;
   for(const button of tabs.children)button.setAttribute('aria-pressed',String(button===ev.target));
   search.value='';paint();search.focus();
  };
 }
 let index=0,commands=[];
 function paint(){
  const q=search.value.toLowerCase().trim().replace(/^sicht(en)?$/, 'blöcke');
  commands=[];
  list.innerHTML=[['Format',onlyViews&&!q?[]:options],['Blöcke',(!onlyViews&&!q?[]:viewList).map(([k,[title,symbol]])=>[k,title,icon(symbol),true])]].map(([group,rows])=>{
   const filtered=rows.filter(([k,t])=>(t+' '+group+' '+k).toLowerCase().includes(q));
   if(!filtered.length)return '';
   return (q?'<small>'+group+'</small>':'')+filtered.map(([key,title,symbol,view])=>{
    const j=commands.push({key,view})-1;
    return '<button type="button" role="option" data-index="'+j+'"><span>'+symbol+'</span>'+e(title)+(view?'<small>'+(icon(views.includes(key)?'check':'plus-lg'))+'</small>':'')+'</button>';
   }).join('');
  }).join('')||'<p>Keine Treffer</p>';
  index=0;highlight();
 }
 function highlight(){
  for(const btn of list.querySelectorAll('button'))btn.setAttribute('aria-selected',String(Number(btn.dataset.index)===index));
  list.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});
 }
 function run(j){
  const cmd=commands[j];if(!cmd)return;
  closePaperMenu(true);
  if(cmd.view)togglePaperView(cmd.key);else stFormat(cmd.key);
 }
 menu.style.left=Math.max(8,Math.min(innerWidth-300,box.left))+'px';
 menu.style.top=Math.max(8,Math.min(innerHeight-380,box.top+24))+'px';
 search.oninput=paint;
 menu.onkeydown=ev=>{
  if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();closePaperMenu(true)}
  if(ev.key==='Enter'&&ev.target===search){ev.preventDefault();run(index)}
  if(['ArrowDown','ArrowUp'].includes(ev.key)&&commands.length){
   ev.preventDefault();index=(index+(ev.key==='ArrowDown'?1:-1)+commands.length)%commands.length;highlight();
  }
 };
 list.onclick=ev=>{const btn=ev.target.closest('button');if(btn)run(Number(btn.dataset.index))};
 paint();search.focus({preventScroll:true});
}
document.addEventListener('pointerdown',ev=>{if(ev.target.closest('.paper-run .st-format button'))ev.preventDefault();if(!ev.target.closest('#nb-menu'))closePaperMenu()});
document.addEventListener('beforeinput',ev=>{
 if(!ev.target.matches('.paper-text')||ev.data!=='/'||ev.isComposing||!ev.cancelable)return;
 const s=getSelection();
 if(!s.isCollapsed||s.anchorNode?.nodeType===3&&s.anchorOffset&&!/\s/.test(s.anchorNode.data[s.anchorOffset-1]))return;
 ev.preventDefault();openPaperMenu(false,ev.target);
});


const paperTypes=new Set(['charter','notes','Dashboard','summary','requirements','risks','stakeholders','resources','finances','calendar','time','files','artifacts']);
function paperId(m){
 if(m.type!=='notes')return m.id;
 const selected=stPref('note-page:'+m.id,'');
 return project().documents?.some(d=>d.notebook===m.id&&d.page===selected)?selected:m.id;
}
function notePages(m){
 const docs=project().documents||[],root=docs.find(d=>d.page===m.id);
 return [{page:m.id,noteTitle:root?.noteTitle||'Erste Seite'},...docs.filter(d=>d.notebook===m.id).reverse()];
}
function noteBook(m,content){
 const pages=notePages(m),id=paperId(m),active=pages.find(d=>d.page===id);
 const closed=stPref('note-closed:'+m.id,innerWidth<900);
 const wide=stPref('note-wide:'+m.id,true);
 const tools='<div class="book-tools">'+stBtn('noteToggle',icon(closed?'sidebarExpand':'sidebarCollapse'),'','',closed?'Seiten einblenden':'Seiten ausblenden')+
 (stEdit()?stBtn('noteRename','<span>'+e(active.noteTitle)+'</span>'+icon('pencil'),id,'ux-note-title','Seite umbenennen')+stBtn('noteNew',icon('plus-lg'),'','ux-note-add','Neue Seite'):'<span>'+e(active.noteTitle)+'</span>')+
 stBtn('noteWidth',wide?'Lesebreite':'Volle Breite','','book-width','Schreibbreite ändern')+'</div>';
 const rail='<aside class="book-list" aria-label="Notizseiten"><header>Seiten'+stBtn('noteToggle',icon('closeX'),'','book-hide','Seiten ausblenden')+'</header>'+
 (stEdit()?stBtn('noteNew',icon('plus-lg')+' Neue Seite','','book-add'):'')+
 (pages.length>6?'<input type="search" class="ux-note-search" aria-label="Seiten suchen" placeholder="Seiten suchen" data-stsearch>':'')+
 '<div>'+pages.map(d=>stBtn('noteOpen',icon('document')+'<span>'+e(d.noteTitle)+'</span>',d.page,d.page===id?'active':'',d.noteTitle)).join('')+'</div></aside>';
 return '<div class="book-shell'+(wide?' book-wide':'')+(closed?' book-closed':'')+'">'+rail+'<section class="book-sheet">'+tools+content+'</section></div>';
}
function noteDialog(id){
 const m=stActive();if(!stEdit()||m?.type!=='notes')return;
 const title=notePages(m).find(d=>d.page===id)?.noteTitle||'';
 const tools=app.querySelector('.book-tools'),list=app.querySelector('.book-list');
 const host=!list.offsetWidth?tools:id&&innerWidth>=900?tools:list;
 const old=app.querySelector('.ux-note-form');
 if(old)return old.elements.title.focus();
 const form=document.createElement('form');
 form.className='ux-note-form';form.dataset.stform='notePage';form.dataset.key=id||'';form.dataset.book=m.id;
 form.innerHTML='<input name="title" aria-label="Seitenname" required maxlength="120" placeholder="Neue Seite" value="'+e(title)+'"><button class="st-solid" aria-label="Speichern">'+icon('check')+'</button><button type="button" aria-label="Abbrechen">'+icon('closeX')+'</button>';
 if(host===tools)tools.append(form);else list.querySelector('.book-add').after(form);
 const cancel=()=>{
  if(form.querySelector('.st-solid').disabled)return;
  dropLocal(recoveryKey(form));form.remove();host.querySelector(id&&host===tools?'.ux-note-title':'[data-st=noteNew]')?.focus();
 };
 form.lastElementChild.onclick=cancel;
 form.onkeydown=ev=>{if(ev.key==='Escape'){ev.stopPropagation();cancel()}};
 form.elements.title.focus();form.elements.title.select();
}

function pageViews(m){
 const pid=paperId(m);
 if(pid!==m.id)return project().documents.find(d=>d.page===pid)?.views||[];
 if(m.id==='charter'){
  const c=charterItem(),goal=items().find(i=>i.id===c?.goalId);
  const hasGoal=goal&&!['Projektziel festlegen','Produktziel festlegen'].includes(goal.title);
  return project().charterViews??(c&&(hasGoal||c.description||[...charterTextFields,...charterListFields].some(([k])=>c[k]?.length))?['properties']:[]);
 }
 return m.views??(m.type==='notes'?[]:['native']);
}
const briefTimers=new Map();
let briefQueue=Promise.resolve();
function briefValue(item,key){
 return Array.isArray(item[key])?item[key].join('\n'):String(item[key]??'');
}
function briefField(item,key,label){
 const saved=briefValue(item,key),list=charterListFields.some(([k])=>k===key);
 const canEdit=!demoPreview&&!project().closedAt&&(actor==='lea'||[item.assignee,item.responsible,item.projectLead].includes(actor));
 if(!canEdit)return saved?'<h3>'+e(label)+'</h3>'+(list?'<ul>'+item[key].map(t=>'<li>'+e(t)+'</li>').join('')+'</ul>':'<p>'+e(saved)+'</p>'):'';
 const local=readLocal(stKey('brief:'+item.id+':'+key));
 const val=local?.value??saved;
 const hint=list?'Ein Eintrag pro Zeile':'Text ergänzen';
 return '<div class="brief-field"><label><strong>'+e(label)+'</strong><textarea rows="1" data-brief="'+key+'" data-item="'+e(item.id)+'" maxlength="'+(key==='title'?180:list?72120:4000)+'" placeholder="'+hint+'">'+e(val)+'</textarea></label>'+
 '<div class="brief-state" role="status">'+(local&&local.value!==saved?'Lokaler Entwurf':'' )+'</div></div>';
}
function charterMeta(item){
 const editable=!demoPreview&&!project().closedAt&&(actor==='lea'||[item.assignee,item.responsible,item.projectLead].includes(actor));
 const field=(symbol,title,html,key,allowed=editable)=>'<div>'+icon(symbol)+e(title)+'</div><div>'+
  (allowed?stBtn('briefMeta',html,key,'brief-meta',title+' bearbeiten'):html)+'</div>';
 return '<div class="nb-meta" data-paper-block="properties">'+
 field('people','Projektleitung',avatar(item.projectLead)+e(name(item.projectLead)),'projectLead',editable&&actor==='lea')+
 field('calendar','Zieldatum',project().deadline?e(formatDate(project().deadline)):'Festlegen','deadline')+
 (item.approvedBudget!=null||stModules().some(a=>a.type==='finances')?field('wallet','Budgetrahmen',item.approvedBudget==null?'Nicht festgelegt':money(item.approvedBudget),'approvedBudget'):'')+'</div>';
}
function initBrief(){
 for(const field of app.querySelectorAll('[data-brief]')){
  const item=items().find(i=>i.id===field.dataset.item);
  const key=field.dataset.brief,store=stKey('brief:'+item.id+':'+key);
  const pid=projectId,who=actor,local=readLocal(store);
  const label=field.parentElement.nextElementSibling;
  let previous=local?.previous??briefValue(item,key);
  const resize=()=>{field.style.height='auto';field.style.height=field.scrollHeight+2+'px'};
  resize();
  field.closest('details')?.addEventListener('toggle',resize);
  const list=charterListFields.some(([k])=>k===key);
  const review=['scope','outOfScope','requirements'].includes(key);
  function save(confirmScope=false){
   clearTimeout(briefTimers.get(store));briefTimers.delete(store);
   const raw=field.value,value=raw.trim();
   const lines=value.split('\n').map(s=>s.trim()).filter(Boolean);
   if(key==='title'&&!value){label.textContent='Ein Ziel eingeben';return}
   if(list&&(lines.length>120||lines.some(s=>s.length>600))){label.textContent='Bis zu 120 Einträge mit je 600 Zeichen';return}
   briefQueue=briefQueue.then(async()=>{
    if(actor!==who||readLocal(store)?.value!==raw)return;
    const target=current.data.projects.find(p=>p.id===pid)?.items.find(i=>i.id===item.id);
    if(!target||briefValue(target,key)!==previous){label.textContent='Parallel geändert. Dein Entwurf bleibt in diesem Tab.';return}
    const next=list?lines.join('\n'):value;
    if(next!==previous){
     label.textContent='Speichert …';
     const ok=await update({action:'edit',projectId:pid,itemId:item.id,title:key==='title'?value:target.title,
      description:target.description||'',charter:key==='title'?undefined:{[key]:list?lines:value},confirmScope},current.revision,false);
     if(!ok){label.textContent='Nicht gespeichert. Entwurf im Tab erhalten.';return}
     previous=next;
    }
    const latest=readLocal(store);
    if(latest?.value===raw){dropLocal(store);label.textContent='Gespeichert'}
    else if(latest)writeLocal(store,{...latest,previous});
   }).catch(()=>{label.textContent='Speichern fehlgeschlagen'});
  }
  function changed(){
   resize();
   clearTimeout(briefTimers.get(store));briefTimers.delete(store);
   if(!writeLocal(store,{value:field.value,previous})){label.textContent='Lokale Sicherung fehlgeschlagen.';return}
   if(review){
    label.innerHTML=stBtn('briefApply','Änderung übernehmen','','active')+'<small>Erfordert eine erneute Prüfung</small>';
    label.querySelector('button').onclick=()=>{
     if(confirm('Die Änderung schickt den Projektauftrag erneut zur Freigabe und setzt die weiteren Items auf Überprüfung. Übernehmen?'))save(true);
    };
   }else{
    label.textContent='Speichert …';
    briefTimers.set(store,setTimeout(save,480));
   }
  }
  field.addEventListener('input',changed);
  field.addEventListener('blur',()=>{if(briefTimers.has(store))save()});
  if(local&&local.value!==briefValue(item,key)){
   if(local.previous===briefValue(item,key))changed();
   else label.textContent='Entwurf weicht vom aktuellen Stand ab.';
  }
 }
}

function stDocument(native=''){
 const m=stActive()||stFirst;
 const docId=paperId(m);
 const doc=project().documents?.find(d=>d.page===docId);
 const paperKey=stKey(docId),local=readLocal('gridpm:paper:'+paperKey);
 if(local?.actor===actor&&local.projectId===projectId&&local.page===docId&&!stDrafts.has(paperKey)&&stEdit()){
  if(local.body===(doc?.body||''))dropLocal('gridpm:paper:'+paperKey);
  else if(local.previous===(doc?.body||'')){stDrafts.set(paperKey,local);setTimeout(stFlush,250)}
  else if(!local.blocked){local.blocked=true;writeLocal('gridpm:paper:'+paperKey,local)}
 }
 const charter=docId==='charter',c=charterItem(),views=pageViews(m);
 const tools=[['bold',icon('type-bold'),'Fett'],['italic',icon('type-italic'),'Kursiv'],['underline',icon('type-underline'),'Unterstrichen'],['heading',icon('type-h2'),'Zwischenüberschrift'],['insertUnorderedList',icon('list-ul'),'Liste'],['insertOrderedList',icon('list-ol'),'Nummerierung'],['table',icon('table'),'Tabelle einfügen'],['row',icon('plus-lg')+' Zeile','Zeile hinzufügen'],['col',icon('plus-lg')+' Spalte','Spalte hinzufügen'],['removeFormat',icon('eraser'),'Format entfernen']];
 const goal=charter&&c&&charterGoal(c);
 const fields=charter&&c?[...charterTextFields,...charterListFields]:[];
 const extra=fields.filter(([k])=>!c[k]?.length).map(([k,label])=>briefField(c,k,label)).join('');
 const brief=(goal?briefField(goal,'title','Ziel'):'')+fields.filter(([k])=>c[k]?.length).map(([k,label])=>briefField(c,k,label)).join('')+
 (extra?'<details><summary>Weitere Angaben</summary>'+extra+'</details>':'');
 const meta=charter&&c?charterMeta(c):'';
 const populated=charter&&views.includes('properties');
 const editable=stEdit();
 const body=stDrafts.get(paperKey)?.body??doc?.body??(charter&&c?.description?e(c.description):'');
 const order=paperOrder(views,doc?.blockOrder);
 const keys=order.filter(v=>v.startsWith('text:')).map(v=>v.slice(5));
 const runs=paperRuns(body,keys);
 const toolbar=editable?'<div class="st-format">'+tools.map(([cmd,txt,label])=>stBtn('format',txt,cmd,'',label)).join('')+'</div>':'';
 const editor=key=>{
  const last=key===(keys.at(-1)||'');
  const html=stClean(runs.get(key)||'');
  const placeholder=last&&editable?(innerWidth<600?'Schreiben oder / tippen …':key?'Weiterschreiben oder / für Befehle …':'Schreib etwas oder tippe / für Befehle …'):'';
  return '<div class="paper-run" data-paper-id="text:'+e(key)+'">'+paperTools('text:'+key)+toolbar+'<div '+(key===keys[0]?'id="st-doc" ':'')+'class="paper-text" role="textbox" aria-multiline="true" aria-label="'+e(m.title)+'" data-doc="'+e(docId)+'" data-after="'+e(key)+'" data-placeholder="'+placeholder+'" contenteditable="'+editable+'">'+html+'</div>'+
   (last&&editable?stBtn('slash',icon('plus-lg'),'','paper-plus','Inhalt oder Block hinzufügen'):'')+'</div>';
 };
 const actions='<div class="paper-info">'+(charter&&c?b('Auftragsdetails','item','data-id="'+e(c.id)+'"','text-button'):'')+'<small role="status" id="st-saving"></small></div>';
 const start='<div class="st-paper nb-paper '+(views.length?'with-views':'')+(charter?' nb-charter':m.type!=='notes'&&views.length&&!local?.blocked?' nb-compact':'')+'">';
 const content=start+actions+(charter?firstPlanAction():'')+
 (local?.blocked?'<details><summary>Lokaler Entwurf mit abweichendem Stand</summary>'+stClean(local.body)+'</details>':'')+
 order.map(key=>{
  if(key.startsWith('text:'))return editor(key.slice(5));
  if(key==='properties')return populated?'<div class="brief-source" data-paper-id="properties">'+paperTools(key)+meta+(brief?'<div class="nb-brief">'+brief+'</div>':'')+'</div>':'';
  if(key==='native')return native?'</div>'+native+start:'';
  return paperBlock(key,m);
 }).join('')+'</div>';
 return m.type==='notes'?noteBook(m,content):content;
}
function stClean(html){
 const t=document.createElement('template');t.innerHTML=html;
 function clean(n){
  if(n.nodeType===3)return e(n.data);
  if(n.nodeType!==1)return '';
  const k=n.localName,inner=[...n.childNodes].map(clean).join('');
  if(k==='span'&&n.dataset.quickRef)return referenceMarkup(n.dataset.quickRef,n.textContent);
  return k==='br'?'<br>':k==='hr'?'<hr>':'p div h2 h3 b i u em strong ul ol li table tbody thead tr td th blockquote'.split(' ').includes(k)?'<'+k+'>'+inner+'</'+k+'>':inner;
 }
 return [...t.content.childNodes].map(clean).join('');
}
function stFormat(cmd){
 const d=paperEditor?.isConnected?paperEditor:document.getElementById('st-doc');if(!d)return;
 d.focus();
 if(cmd==='quote')document.execCommand('formatBlock',false,'blockquote');
 else if(cmd==='paragraph')document.execCommand('formatBlock',false,'p');
 else if(cmd==='line')document.execCommand('insertHTML',false,'<hr><p><br></p>');
 else if(cmd==='table')document.execCommand('insertHTML',false,'<table><tbody>'+('<tr>'+'<td><br></td>'.repeat(3)+'</tr>').repeat(3)+'</tbody></table><p><br></p>');
 else if(cmd==='row'||cmd==='col'){
  const n=getSelection()?.anchorNode;const t=(n?.nodeType===1?n:n?.parentElement)?.closest('table');
  if(!t||!d.contains(t))return notify('Klicke zuerst in eine Tabelle.');
  if(cmd==='row'){const count=t.rows[0].cells.length,r=t.insertRow();for(let j=0;j<count;j++)r.insertCell().innerHTML='<br>'}
  else for(const row of t.rows)row.insertCell().innerHTML='<br>';
 }else if(cmd==='heading')document.execCommand('formatBlock',false,'h2');
 else document.execCommand(cmd);
 stQueue(d);
}
const stDrafts=new Map();
let stSaving=null;
function stQueue(d){
 const key=stKey(d.dataset.doc),page=d.dataset.doc;
 const entry=stDrafts.get(key)||{page,key,projectId,actor,previous:project().documents?.find(r=>r.page===page)?.body||''};
 entry.blocked=false;entry.body=paperBody([...app.querySelectorAll('.paper-text')].filter(el=>el.dataset.doc===page).map(el=>[el.dataset.after,stClean(el.innerHTML).trim()]));
 stDrafts.set(key,entry);writeLocal('gridpm:paper:'+key,entry);
 const label=document.querySelector('#st-saving');if(label)label.textContent='Speichert …';
 clearTimeout(studioDocPending);studioDocPending=setTimeout(stFlush,450);
}
async function stFlush(){
 if(stSaving)return stSaving;
 const q=[...stDrafts.values()].find(x=>x.actor===actor&&!x.blocked);if(!q)return;
 stSaving=Promise.resolve().then(async()=>{
 const {page,projectId:pid,previous,body}=q;
 const ok=body===previous||await stSend('doc',{projectId:pid,page,previous,body});
 if(ok){q.previous=body;if(q.body===body){stDrafts.delete(q.key);dropLocal('gridpm:paper:'+q.key)}else writeLocal('gridpm:paper:'+q.key,q)}
 else {q.blocked=true;writeLocal('gridpm:paper:'+q.key,q)}
 const label=document.getElementById('st-saving');
 if(label&&q.key===stKey(page)&&document.getElementById("st-doc")?.dataset.doc===page)label.textContent=!ok?'Nicht gespeichert':q.body===body?'Gespeichert':'Speichert …';
 stSaving=null;return stFlush();
 });return stSaving;
}
window.addEventListener('beforeunload',ev=>{if(stDrafts.size){ev.preventDefault();ev.returnValue=''}});
document.addEventListener('mousedown',ev=>{if(ev.target.closest('[data-st="format"]'))ev.preventDefault()});
document.addEventListener('input',ev=>{if(ev.target.matches('.paper-text'))stQueue(ev.target)});
document.addEventListener('click',ev=>{
 if(!ev.target.matches('.book-sheet,.nb-notebook,.nb-paper,.paper-run')||!getSelection().isCollapsed)return;
 const tail=app.querySelector('.paper-plus')?.parentElement.querySelector('.paper-text');
 if(!tail||ev.clientY<tail.getBoundingClientRect().top)return;
 tail.focus();
 const range=document.createRange();range.selectNodeContents(tail);range.collapse(false);
 const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
});
document.addEventListener('paste',ev=>{if(ev.target.closest('.paper-text')){ev.preventDefault();document.execCommand('insertText',false,ev.clipboardData.getData('text/plain'))}});
document.addEventListener('drop',ev=>{if(ev.target.closest('.paper-text'))ev.preventDefault()});

function stRegister(risk){
 const rows=risk?stRisk().filter(r=>!stScope()||r.item.subprojectId===stScope()):stReq().filter(r=>!stScope()||r.scope===stScope());
 const shown=rows.filter(r=>studioTab==='open'?(risk?!r.resolved:!stLinks(r).length):studioTab==='done'?(risk?r.resolved:r.status==='Erfüllt'):true);
 const selected=studioPick==='closed'?null:shown.find(r=>r.id===studioPick)||shown[0];
 const tabs=[['',risk?'Alle Risiken':'Alle Anforderungen'],['open',risk?'Offen':'Ohne Item'],['done',risk?'Geschlossen':'Erfüllt']];
 const heading='<div class="st-tabs">'+tabs.map(([k,t])=>stBtn('tab',t,k,k===studioTab?'active':'')).join('')+'<span></span>'+
 (!risk&&stEdit()?stBtn('req',icon('plus-lg')+' Anforderung'):risk?stBtn('risk',icon('plus-lg')+' Risiko melden'):'')+'</div>';
 const cols=risk?['Risiko','Item','Verzug','Status']:['ID','Anforderung','Priorität','Status','Items'];
 const count=rows.filter(r=>risk?!r.resolved:stLinks(r).length).length;
 const summary=rows.length?'<div class="nb-count">'+count+' von '+rows.length+(risk?' offen':' mit Items verknüpft')+'<progress max="'+rows.length+'" value="'+count+'"></progress></div>':'';
 const list='<div class="st-register '+(risk?'':'nb-needs')+'">'+heading+summary+'<div class="st-table">'+cols.map(t=>'<small>'+t+'</small>').join('')+'</div>'+
 shown.map(r=>{
  const values=risk?[r.text,r.item.title,r.adoption||r.confirmed?formatDate((r.adoption||r.confirmed).date):r.delay?r.delay+' Tage':'—',r.adoption?'Übernommen':r.confirmed?'Eingetreten':r.resolved?'Geschlossen':'Offen']:['A-'+String(stReq().indexOf(r)+1).padStart(3,'0'),r.title,r.priority,r.status,String(stLinks(r).length)];
  return stBtn('pick',values.map((t,j)=>j===3?'<span><small class="nb-state '+(['Erfüllt','Geschlossen','Übernommen'].includes(t)?'good':'')+'">'+e(t)+'</small></span>':'<span>'+e(t)+'</span>').join(''),r.id,'st-table '+(r===selected?'active':''));
 }).join('')+
 (!shown.length?'<p class="muted">'+(risk?'Keine Risiken in dieser Auswahl. Risiken kannst du direkt am Item melden.':'Keine Anforderungen in dieser Auswahl.')+'</p>':'')+'</div>';
 const r=selected;
 const detail=!r?'':risk?'<small>'+icon('alert')+' Risiko</small><p>'+e(r.text)+'</p>'+field('Gemeldet von',name(r.by))+(r.adoption||r.confirmed?field('Bestätigte Lieferung',formatDate((r.adoption||r.confirmed).date)):field('Potenzieller Verzug',r.delay+' Tage')+field('Früheste Lieferung',r.date?formatDate(r.date):'—'))+itemLink(r.item)+(!r.resolved&&(r.delay||r.date)?deliveryList(deliveryImpact(project(),r.item,r)):'')+deliveryAction(r)+(r.adoption?'':stBtn('resolve',r.resolved?'Wieder öffnen':'Risiko schließen',r.id)):
 '<small>Anforderung A-'+String(stReq().indexOf(r)+1).padStart(3,'0')+'</small><strong>'+e(r.title)+'</strong><p>'+e(r.text)+'</p>'+field('Priorität',r.priority)+field('Status',r.status)+field('Teilprojekt',stPartName(r.scope))+
 (r.person?stBtn('person','Angefordert von　'+e(name(r.person)),r.person):'')+'<strong>Abnahmekriterien</strong><p class="nb-criteria">'+e(r.accept||'Noch offen')+'</p><strong>Verknüpfte Items</strong>'+stLinks(r).map(i=>itemLink(i)).join('')+
 (stEdit()?stBtn('req','Bearbeiten und verknüpfen',r.id):'');
 return '<div class="st-split">'+list+(detail?'<aside class="st-detail">'+stBtn('hideDetail',icon('closeX'),'','','Details schließen')+detail+'</aside>':'')+'</div>';
}
function stReqDialog(id){
 const r=stReq().find(r=>r.id===id)||{scope:stScope()};
 const opts=a=>a.map(s=>[s,s]);
 stPop(id?'Anforderung bearbeiten':'Anforderung anlegen',stForm('requirement',stText('Titel','title',r.title,'required autofocus')+stArea('Beschreibung','text',r.text)+
 (stParts().length?stSelect('Teilprojekt','scope',stPartOptions(),r.scope):'')+
 '<div class="two-fields">'+stSelect('Priorität','priority',opts(['Muss','Soll','Kann']),r.priority)+stSelect('Status','status',opts(['Offen','In Arbeit','In Prüfung','Erfüllt']),r.status)+'</div><details'+(r.person||r.accept?' open':'')+'><summary>Auftraggeber und Abnahmekriterien</summary>'+
 stSelect('Angefordert von','person',[['','Keine Angabe'],...current.data.people.map(p=>[p.id,p.name])],r.person)+stArea('Abnahmekriterien','accept',r.accept)+'</details>'+
 '<details><summary>Items verknüpfen</summary>'+stChecks(items().map(i=>[i.id,i.title,i.requirementIds?.includes(id)||(!id&&modal?.kind==='item'&&modal.id===i.id)]))+'</details>','Speichern',id));
}
function stChecks(rows){
 return '<input type="search" placeholder="Suchen" data-stsearch><div class="st-picks">'+rows.map(([id,t,on])=>'<label><input type="checkbox" name="ids" value="'+e(id)+'" '+(on?'checked':'')+'>'+e(t)+'</label>').join('')+'</div>';
}
function stItem(i){
 const linked=stReq().filter(r=>i.requirementIds?.includes(r.id));
 const risks=(i.risks||[]).filter(r=>!r.resolved);
 return '<div class="st-item">'+(i.subprojectId?'<small>'+e(stPartName(i.subprojectId))+'</small>':'')+
 (stEdit()?stBtn('links',icon('plus-lg')+' Anforderungen / Teilprojekt',i.id):'')+(!project().closedAt?stBtn('risk',icon('alert')+' Risiko melden',i.id):'')+
 linked.map(r=>'<details><summary>'+e(r.title)+'</summary>'+e(r.accept||r.text)+stBtn('viewreq','Anforderung öffnen',r.id)+'</details>').join('')+risks.map(r=>'<p>'+stBtn('viewrisk',icon('alert')+e(r.text),r.id)+
 '<small>'+e([r.delay?r.delay+' Tage Verzug':'',r.date?'Frühestens '+formatDate(r.date):''].filter(Boolean).join(' / '))+'</small></p>').join('')+'</div>';
}
function stStake(){return items().find(i=>i.type==='stakeholders')||charterItem()}
let mapDrag=null;
function resetMapDrag(){
 mapDrag=null;
 document.querySelectorAll('.map-target,.map-moving').forEach(el=>el.classList.remove('map-target','map-moving'));
}
async function placeStakeholder(cell,personId,addContact=''){
 const host=cell.closest('.stakeholder-layout'),itemId=host.dataset.mapItem;
 const form=host.querySelector('#stakeholder-form');
 const {stance,influence}=cell.dataset;
 const pid=projectId;
 // Eine laufende Änderung der Detailfelder zuerst abschließen.
 for(let i=0;i<35&&(form.dataset.dirty||form.dataset.savingRecord);i++)await new Promise(resolve=>setTimeout(resolve,80));
 if(form.dataset.dirty||form.dataset.savingRecord){notify('Bitte zuerst die Änderungen im Detailbereich speichern.');return false}
 if(pid!==projectId||!host.isConnected)return false;
 const ok=await update({action:'stakeholder_save',itemId,personId,stance,influence,place:true,addContact},current.revision,false);
 if(ok&&pid===projectId){
  chosenStakeholder=personId;
  if(dialog.contains(host))showStakeholders(itemId,personId);else render();
 }
 return ok;
}
document.addEventListener('dragstart',ev=>{
 const chip=ev.target.closest('.map-person[draggable=true]');
 if(!chip)return;
 mapDrag=chip;chip.classList.add('map-moving');
 ev.dataTransfer.setData('text/plain',chip.innerText);ev.dataTransfer.effectAllowed='move';
});
function mapTarget(ev){
 const cell=ev.target.closest('.stakeholder-map section');
 return cell&&mapDrag&&cell.closest('.stakeholder-map')===mapDrag.closest('.stakeholder-map')?cell:null;
}
document.addEventListener('dragover',ev=>{
 const cell=mapTarget(ev);if(!cell)return;
 ev.preventDefault();ev.dataTransfer.dropEffect='move';
 document.querySelector('.map-target')?.classList.remove('map-target');cell.classList.add('map-target');
});
document.addEventListener('dragleave',ev=>{
 const cell=mapTarget(ev);if(cell&&!cell.contains(ev.relatedTarget))cell.classList.remove('map-target');
});
document.addEventListener('dragend',resetMapDrag);
document.addEventListener('drop',ev=>{
 const cell=mapTarget(ev);if(!cell)return;
 ev.preventDefault();
 if(!cell.contains(mapDrag))placeStakeholder(cell,mapDrag.dataset.person);
 resetMapDrag();
});
document.addEventListener('click',ev=>{
 const plus=ev.target.closest('.map-add');if(!plus)return;
 const cell=plus.closest('section'),host=cell.closest('.stakeholder-layout');
 const used=new Set([...host.querySelectorAll('.map-person')].map(b=>b.dataset.person));
 const options=current.data.people.filter(p=>!used.has(p.id)).map(p=>[p.id,p.name]);
 stPop('Stakeholder hinzufügen',stForm('mapAdd','<small>'+e(cell.getAttribute('aria-label'))+'</small>'+
 stSelect('Person','person',[['','Neuer Kontakt'],...options],'')+
 '<div class="map-contact">'+stText('Name','contact','','required placeholder="Vor- und Nachname"')+'<small>Nur im Projekt sichtbar. Es wird keine Einladung verschickt.</small></div>','Hinzufügen'));
 const form=document.querySelector('#st-popup form');
 form.mapCell=cell;
 form.elements.person.onchange=()=>{
  const existing=!!form.elements.person.value;
  form.querySelector('.map-contact').hidden=existing;
  form.elements.contact.required=!existing;
 };
 form.elements.person.onchange();form.elements.contact.focus();
});

function stPeople(){
 const item=stStake();if(!item)return 'Kein Projektauftrag vorhanden.';
 const personId=(item.stakeholderProfiles?.[chosenStakeholder]||current.data.people.some(p=>p.id===chosenStakeholder)?chosenStakeholder:'')||item.stakeholderIds?.[0]||current.data.people[0]?.id;
 return '<div class="st-map">'+stakeholderMarkup({...planningContext(),item,personId,editable:actor==='lea'||actor===item.projectLead}).replace('</form>','<strong>Anforderungen</strong>'+(stReq().filter(r=>r.person===personId).map(r=>stBtn('viewreq',e(r.title),r.id)).join('')||'<small class="muted">Keine Anforderungen verknüpft</small>')+'</form>')+'</div>';
}
function nbNote(text){
 return '<div class="nb-note">'+icon('document')+'<span>'+e(text)+'</span></div>';
}
function stSummary(){
 const p=project(),scope=stScope(),all=items().filter(i=>!scope||i.subprojectId===scope),budget=scopeBudget();
 const plan=openPlan(p);
 const reviews=all.map(i=>[i,pendingReview(current.data,i,plan)]).filter(([,r])=>r?.ready);
 const changes=recentWork(all,Date.now());
 const work=all.filter(i=>!projectAnchor(i)&&!['budget','stakeholders'].includes(i.type)),done=work.filter(i=>i.status==='done').length;
 const risks=stRisk().filter(r=>!r.resolved&&(!scope||r.item.subprojectId===scope));
 const deliveries=risks.filter(r=>r.delay||r.date).map(r=>deliveryImpact(p,r.item,r,plan));
 const milestoneStatus=i=>{
  const dates=deliveries.flatMap(d=>d.targets.filter(t=>t.item.id===i.id&&t.forecast).map(t=>t.forecast)).sort();
  return row(itemLink(i),dates.length?'Plan '+formatDate(itemDueDate(i))+' / frühestens '+formatDate(dates.at(-1)):formatDate(itemDueDate(i)));
 };
 const warnings=deliveries.map(d=>'<div class="delivery-note">'+
  stBtn('viewrisk',e(d.risk.text),d.risk.id)+'<small>'+e(deliveryLabel(d))+'</small>'+itemLink(d.source)+deliveryList(d)+deliveryAction(d.risk)+'</div>').join('');
 const attention=work.filter(i=>i.status!=='done'&&(i.status==='blocked'||itemOverdue(i)||plan.missing.has(i.id)));
 const impact=i=>{
  const count=plan.downstream(i.id).length;
  return count?' / '+count+(count===1?' Folgeaufgabe':' Folgeaufgaben'):'';
 };
 const reason=i=>{
  const cause=plan.before.get(i.id)?.values().next().value;
  if(plan.missing.has(i.id))return 'Freigabe fehlt';
  if(cause)return (itemOverdue(i)?'Überfällig / ':'')+'Wartet auf '+itemLink(cause);
  return itemOverdue(i)?'Überfällig seit '+e(formatDate(itemDueDate(i))):'Blockiert';
 };
 const milestones=work.filter(i=>i.type==='milestone'&&i.status!=='done').sort((a,b)=>(itemDueDate(a)||'z').localeCompare(itemDueDate(b)||'z'));
 const costs=all.map(i=>[i,itemBudget(i).actual]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const limit=budget.approved??budget.planned??budget.target;
 const metric=(title,value)=>'<div><small>'+title+'</small><strong>'+e(value)+'</strong></div>';
 const row=(label,value)=>'<div class="nb-stat"><span>'+label+'</span><span>'+value+'</span></div>';
 const bar=(n,max)=>max>0?'<progress aria-label="Anteil" value="'+Math.max(0,Math.min(n,max))+'" max="'+max+'"></progress>':'';
 const empty=text=>'<p class="muted">'+text+'</p>';
 const history=Array.from(Map.groupBy(changes,c=>c.item.id).values(),batch=>{
  const stamp=c=>e(formatDate(scheduleDateFormatter.format(c.at)))+' '+e(time(c.at));
  const [last,...earlier]=batch;
  return row(itemLink(last.item),e(last.action)+' / '+stamp(last))+
   (earlier.length?'<details class="flow-fold"><summary>Frühere Änderungen ('+earlier.length+')</summary>'+
    earlier.map(c=>row(e(c.action),stamp(c))).join('')+'</details>':'');
 });
 const sources=work.map(i=>row(itemLink(i),status(i))).join('');
 const pending=reviews.map(([i,r])=>row(itemLink(i),e(name(r.person))+impact(i))).join('');
 const showBudget=stModules().some(m=>m.type==='finances')||budget.actual>0||limit>0;
 return '<div class="nb-summary"><div class="nb-metrics">'+metric('Projektende',formatDate(p.deadline))+
 metric('Fortschritt',work.length?Math.round(done/work.length*100)+' %':'—')+(showBudget?metric('Ist-Kosten',money(budget.actual))+
 metric(budget.approved!=null?'Freigegeben':budget.planned!=null?'Geplant':'Soll',money(limit)):metric('Risiken',risks.length)+metric('Freigaben offen',reviews.length))+'</div>'+
 (work.length?'<details class="flow-fold"><summary>'+done+' von '+work.length+' erledigt</summary>'+sources+'</details>':'')+
 '<div class="nb-summary-grid"><section>'+
 (pending?'<h3>Zur Entscheidung</h3>'+pending:'')+
 '<h3>Handlungsbedarf</h3>'+(attention.map(i=>row(itemLink(i),reason(i)+impact(i))).join('')||empty('Keine Blockaden oder überfälligen Aufgaben.'))+
 '<h3>Letzte 7 Tage</h3>'+(history.length?history.slice(0,4).join('')+(history.length>4?'<details class="flow-fold"><summary>Weitere Änderungen</summary>'+history.slice(4).join('')+'</details>':''):empty('Keine Änderungen in diesem Zeitraum dokumentiert.'))+
 '</section><section>'+(showBudget?'<h3>Budget</h3>'+row('Ist-Kosten',money(budget.actual))+bar(budget.actual,limit)+
 (limit>0?row(budget.actual>limit?'Überschreitung':'Verbleibend',money(Math.abs(limit-budget.actual))):empty('Kein Budget festgelegt.'))+
 (costs.length?'<details class="flow-fold"><summary>Größte Kostenpositionen</summary>'+costs.map(([i,n])=>row(itemLink(i),money(n))).join('')+'</details>':''):'')+
 '<h3>Meilensteine</h3>'+(milestones.map(milestoneStatus).join('')||empty('Keine offenen Meilensteine.'))+
 '<h3>Offene Risiken</h3>'+((warnings+risks.filter(r=>!r.delay&&!r.date).map(r=>row(stBtn('viewrisk',e(r.text),r.id),itemLink(r.item))).join(''))||empty('Keine offenen Risiken.'))+'</section></div></div>';
}
function stDesktop(){
 const today=dashboardDayFormat.format(new Date());
 const week=new Date();week.setDate(week.getDate()+6);
 const end=dashboardDayFormat.format(week);
 const filter=stPref('deskFilter','focus');
 const projects=visibleProjects().filter(p=>!p.closedAt);
 const rows=myFocus(current.data,projects,actor,today);
 const shown=rows.filter(({rank,due,decision})=>filter==='focus'?rank<4:filter==='all'||(filter==='approval'?decision:due&&due<=(filter==='today'?today:end)));
 const link=(p,i)=>entityLink(i.title,{itemId:i.id,projectId:p.id});
 const signals=filter==='focus'?projects.flatMap(p=>deliveryAlerts(current.data,p,actor).filter(d=>!d.risk.resolved).map(d=>({...d,p}))):[];
 const cards=signals.sort((a,b)=>Date.parse(b.risk.changes?.at(-1)?.at||b.risk.at)-Date.parse(a.risk.changes?.at(-1)?.at||a.risk.at)).map(({p,item,risk,mine,lead})=>{
  const impact=deliveryImpact(p,item,risk);
  const affected=lead?impact.targets.find(t=>t.item.type==='milestone')?.item||mine:mine;
  return '<div class="delivery-note"><strong>'+icon('alert')+' '+e(risk.text)+'</strong><small>'+e(p.title)+' / '+e(deliveryLabel(impact,affected))+'</small>'+
    '<div>'+link(p,item)+(affected?' → '+link(p,affected):'')+'</div></div>';
 });
 const alerts=cards.slice(0,1).join('')+(cards.length>1?'<details class="flow-fold"><summary>Weitere Terminrisiken ('+(cards.length-1)+')</summary>'+cards.slice(1).join('')+'</details>':'');
 const task=({p,item,due,decision,waiting,blocked})=>{
  const label=decision?'Freigabe prüfen':item.status==='blocked'?'Blockiert':blocked?'Wartet':due===today?'Heute fällig':'';
  return '<div class="st-task flow-task"><div>'+link(p,item)+(label?'<strong>'+label+'</strong>':'')+'</div>'+
    '<small>'+e(p.title)+(due?' / '+(due<today?'Überfällig seit ':'')+e(formatDate(due)):'')+
    (waiting?' / Wartet auf '+link(p,waiting):'')+'</small></div>';
 };
 const events=projects.flatMap(p=>dashboardCalendarEvents(p).filter(a=>a.day===today&&(!a.attendeeIds?.length||a.attendeeIds.includes(actor)))).sort((a,b)=>a.startsAt.localeCompare(b.startsAt));
 return '<div class="st-desk nb-desk"><div class="st-byline">'+avatar(actor)+(demoSession&&!demoPreview?'<select id="actor" aria-label="Demo-Person wechseln" title="Demo-Person wechseln">'+stOptions(current.data.people.map(p=>[p.id,p.name]),actor)+'</select>':'<strong>'+e(name(actor))+'</strong>')+b('Profil und Einstellungen','account','','text-button')+'</div>'+
 (myTimer()?stBtn('timer',icon('clock')+' Timer　<span data-elapsed>'+elapsedTime(myTimer())+'</span>'):'')+
 '<div class="nb-columns-desk"><section><div class="st-tabs">'+[['focus','Im Fokus'],['today','Heute'],['week','7 Tage'],['approval','Freigaben'],['all','Alle']].map(([k,t])=>stBtn('deskFilter',t,k,k===filter?'active':'')).join('')+'</div>'+
 (filter==='focus'?'<small class="flow-context">Deine Freigaben, fällige Aufgaben und Blockaden</small>':'')+
 alerts+(shown.map(task).join('')||(alerts?'':'<p class="muted">'+(rows.length?'Keine Aufgaben in dieser Auswahl. '+stBtn('deskFilter','Alle anzeigen','all'):'Keine offenen Aufgaben.')+'</p>'))+
 '</section><aside><h3>Mein Tag am '+formatDate(today)+'</h3>'+(events.length?events.map(a=>'<p>'+dashboardClockFormat.format(new Date(a.startsAt))+'　'+e(a.title)+'</p>').join(''):'<p class="muted">Heute keine Termine.</p>')+
 dayTimes(today)+'<h3>Meine Projekte</h3>'+projects.filter(p=>p.memberIds?.includes(actor)||rows.some(r=>r.p.id===p.id)).map(p=>'<div class="nb-data-row">'+projectLink(p.id)+'</div>').join('')+'</aside></div></div>';
}
function companyProjectPicker(key,title){
 return stBtn('pickProject',(title?e(title):key.startsWith('template-')?'Anwenden':'Im Projekt öffnen')+'<span aria-hidden="true">'+icon('right')+'</span>',key,'nb-picker');
}
function pickCompanyProject(key,source){
 const projects=visibleProjects().filter(p=>!p.closedAt);
 const title=source.closest('.nb-entry')?.querySelector('strong')?.textContent;
 stPop(title?title+' im Projekt verwenden':'Projekt auswählen',
  '<div class="pick-company"><input type="search" aria-label="Projekt suchen" placeholder="Projekt suchen …">'+
  projects.map(p=>stBtn('useProject',icon('project')+'<span>'+e(p.title)+'</span><small>'+e(p.projectNumber||'')+'</small>',p.id)).join('')+
  '<small '+(projects.length?'hidden':'')+'>Kein passendes Projekt</small></div>');
 const box=document.querySelector('#st-popup .pick-company'),search=box.querySelector('input');
 box.dataset.useKey=key;
 search.oninput=()=>{
  const text=search.value.toLowerCase().trim();
  for(const row of box.querySelectorAll('button'))row.hidden=!row.textContent.toLowerCase().includes(text);
  box.lastElementChild.hidden=!!box.querySelector('button:not([hidden])');
 };
 search.onkeydown=ev=>{if(ev.key==='Enter')box.querySelector('button:not([hidden])')?.click()};
 search.focus();
}
function useCompanyProject(key,pid){
 stClose();
 if(!stSafeNav()||selectProject(pid)===false)return;
 if(key.startsWith('template-')){
  if(stEdit())stTemplateDialog(Number(key.slice(9)));else notify('Du kannst das Projektmenü nicht bearbeiten.');
  return;
 }
 const matches=stModules().filter(m=>m.type===key);
 if(matches.length===1)return stGo(matches[0].id);
 if(!stAllowed(key))return notify('Diese Ansicht ist für die Projektmethode nicht verfügbar.');
 if(!matches.length)return stEdit()?stEditModule('',key):notify('Dieses Modul ist nicht eingerichtet.');
 stPop('Ansicht auswählen',matches.map(m=>stBtn('openModule',e(m.title)+(m.folder?' / '+e(stModules().find(g=>g.id===m.folder)?.title):''),m.id)).join(''));
}
const moduleHints={
 Canvas:'Arbeitspakete, Abhängigkeiten und Gruppen auf einer freien Fläche planen.',
 Kanban:'Arbeit nach Status ordnen und Karten zwischen Spalten verschieben.',
 Liste:'Items gemeinsam filtern und als Liste bearbeiten.',Gantt:'Termine, Dauer und Abhängigkeiten auf der Zeitachse prüfen.',
 Backlog:'Offene Arbeit priorisieren und in agilen Projekten Sprints planen.',finances:'Kalkulationen, Budgetversionen und Buchungen vergleichen.',
 time:'Timer starten und Zeiten einem Arbeitspaket zuordnen.',calendar:'Termine und Teilnehmende koordinieren.',
 notes:'Freie Texte, Listen und Tabellen schreiben.',files:'Dateien ablegen, versionieren und verknüpfen.',
 chat:'Im Projektteam über Items und Entscheidungen sprechen.',resources:'Kapazität und Verfügbarkeit im Team prüfen.',
 'org-builder':'Rollen und Teams im Organigramm verbinden.',workflows:'Wiederkehrende Abläufe im Projekt einsetzen.',
 requirements:'Abnahmekriterien festhalten und Anforderungen mit Items verbinden.',stakeholders:'Einfluss, Haltung und nächste Maßnahmen erfassen.',
 risks:'Am Item gemeldete Risiken und mögliche Verzögerungen prüfen.',artifacts:'Items anlegen und archivierte Einträge wiederherstellen.',
 Dashboard:'Fortschritt, Blockaden und Termine gemeinsam verfolgen.',summary:'Projektstand, Budget und offene Risiken zusammenfassen.'
};
function editCompanyTemplate(id){
 if(actor!=='lea')return;
 const saved=current.data.moduleTemplates?.find(row=>row.id===id);
 if(id&&!saved)return notify('Vorlage nicht mehr verfügbar.');
 const rows=(saved?.modules||[]).map(m=>{
  const seed=saved.texts?.find(d=>d.page===m.id);
  return {...m,body:seed?.body||'',blockOrder:seed?.blockOrder};
 });
 const options=stSections.map(([label,keys])=>'<optgroup label="'+e(label)+'">'+stOptions(keys.map(k=>[k,studioTypes[k][0]]))+'</optgroup>').join('');
 stPop(saved?'Vorlage bearbeiten':'Neue Vorlage',stForm('compose',
   stText('Vorlagenname','title',saved?.title||'','required')+
   '<div class="nb-editor-add"><select aria-label="Modultyp" name="kind">'+options+'</select><button type="button" class="st-btn" data-insert="page">'+icon('plus-lg')+' Modul</button><button type="button" class="st-btn" data-insert="group">'+icon('plus-lg')+' Gruppe</button></div>'+
   '<div class="nb-editor-list"></div>'+
   '<div class="nb-editor-plan" hidden>'+stText('Planwert in EUR (optional)','planned',saved?.planned??'','type="number" min="0" step="0.01"')+'</div>'+
   '<small>Änderungen gelten für neue Anwendungen der Vorlage. Bereits eingerichtete Projekte bleiben unverändert.</small>',
   'Vorlage speichern',id),true);
 const form=document.querySelector('#st-popup form'),list=form.querySelector('.nb-editor-list');
 form.dataset.revision=String(current.revision);
 form.menuRows=rows;
 function paint(){
  const groups=rows.filter(m=>m.type==='group').map(m=>[m.id,m.title]);
  list.innerHTML=rows.map((m,i)=>{
   const label=studioTypes[m.type][0];
   const move=(op,text,tip,disabled=false)=>'<button type="button" class="st-btn" data-move="'+op+'" aria-label="'+tip+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
   return '<div class="nb-editor-row" data-row="'+i+'">'+icon(studioTypes[m.type][1])+
    '<input aria-label="'+e(label)+' benennen" name="name-'+i+'" value="'+e(m.title)+'" maxlength="120" required>'+
    (m.type==='group'?'<small>Gruppe</small>':'<select aria-label="Gruppe" name="folder-'+i+'">'+stOptions([['','Ohne Gruppe'],...groups],m.folder)+'</select>')+
    move('up',icon('arrow-up'),'Nach oben',!i)+move('down',icon('arrow-down'),'Nach unten',i===rows.length-1)+move('remove',icon('closeX'),'Aus Vorlage entfernen')+'</div>'+
    (paperTypes.has(m.type)?'<details class="nb-editor-content" data-row="'+i+'"><summary>Startinhalt und Blöcke</summary>'+
     '<div class="nb-seed" role="textbox" aria-label="Startinhalt" contenteditable="true">'+stClean(m.body||'')+'</div>'+
     '<div class="nb-view-picks">'+[...(m.type==='notes'?[]:[['native',studioTypes[m.type]]]),...Object.entries(paperChoices).filter(([k])=>k!=='properties')].map(([key,[title]])=>
      '<label><input type="checkbox" data-seed-view="'+key+'" '+(pageViews(m).includes(key)?'checked':'')+'>'+e(title)+'</label>').join('')+'</div></details>':'');
  }).join('')||'<small>Füge das erste Modul hinzu.</small>';
  form.querySelector('.nb-editor-plan').hidden=!rows.some(m=>m.type==='finances');
  form.querySelector('.st-solid').disabled=!rows.some(m=>m.type!=='group');
 }
 list.oninput=ev=>{
  const field=ev.target,index=Number(field.closest('[data-row]').dataset.row);
  const m=rows[index];
  if(field.closest('.nb-seed')){m.body=stClean(field.closest('.nb-seed').innerHTML);delete m.blockOrder}
  else if(field.dataset.seedView)m.views=[...field.closest('details').querySelectorAll('[data-seed-view]:checked')].map(el=>el.dataset.seedView);
  else if(field.tagName==='SELECT')m.folder=field.value;
  else{
   m.title=field.value;
   if(m.type==='group')for(const option of list.querySelectorAll('option'))if(option.value===m.id)option.textContent=m.title;
  }
 };
 form.onclick=ev=>{
  const btn=ev.target.closest('[data-insert],[data-move]');if(!btn)return;
  let index=rows.length;
  if(btn.dataset.insert){
   const type=btn.dataset.insert==='group'?'group':form.elements.kind.value;
   rows.push({...stBuild(type),...(paperTypes.has(type)?{views:[]}:{}),body:''});
  }
  else{
   const from=Number(btn.closest('[data-row]').dataset.row);
   const [m]=rows.splice(from,1);
   if(btn.dataset.move==='remove'){
    for(const child of rows)if(child.folder===m.id)child.folder='';
    index=Math.min(from,rows.length-1);
   }else{
    index=from+(btn.dataset.move==='up'?-1:1);
    rows.splice(index,0,m);
   }
  }
  paint();saveLocal(form);list.querySelector('[data-row="'+index+'"] input')?.select();
 };
 form.restoreMenu=entries=>{
  rows.splice(0,rows.length,...entries);paint();
 };
 form.addEventListener('input',()=>saveLocal(form));
 paint();offerDrafts(form.parentElement);
}

function stCompany(){
 const catalog=page==='catalog';
 const entries=catalog?stSections.flatMap(([section,keys])=>keys.map(type=>({key:type,title:studioTypes[type][0],symbol:studioTypes[type][1],section,text:moduleHints[type]}))):
 stTemplates().map((t,index)=>({key:'template-'+index,id:t.id,title:t.title,symbol:'templates',section:t.id?'Unternehmen':'Standard',text:t.modules.map(m=>m.title).join(' / ')+(t.planned!=null?' / '+money(t.planned):'')}));
 return '<main class="company-content nb-admin"><div class="nb-catalog-head"><input type="search" data-find-module placeholder="'+(catalog?'Modul suchen':'Vorlage suchen')+'" aria-label="Bibliothek durchsuchen">'+
 (!catalog&&actor==='lea'?stBtn('newTemplate',icon('plus-lg')+' Neue Vorlage','','st-solid'):'')+'</div>'+
 entries.map(t=>'<article class="nb-entry">'+icon(t.symbol)+'<div><strong>'+e(t.title)+'</strong><small>'+e(t.text)+'</small></div><small>'+e(t.section)+'</small>'+
 (actor==='lea'&&t.id?'<span class="nb-entry-actions">'+stBtn('compose','Bearbeiten',t.id)+stBtn('deltemplate',icon('trash'),t.id,'','Vorlage entfernen')+'</span>':'<span></span>')+companyProjectPicker(t.key,'')+'</article>').join('')+
 '<p class="muted" data-no-results hidden>Keine Treffer</p></main>';
}
document.addEventListener('input',ev=>{
 if(!ev.target.matches('[data-find-module]'))return;
 const term=ev.target.value.trim().toLocaleLowerCase('de');
 const root=ev.target.parentElement.parentElement;
 for(const entry of root.querySelectorAll('.nb-entry'))entry.hidden=!entry.querySelector('div').textContent.toLocaleLowerCase('de').includes(term);
 root.querySelector('[data-no-results]').hidden=!!root.querySelector('.nb-entry:not([hidden])');
});
const reportSources={items:'Items und Termine',risks:'Offene Risiken',requirements:'Anforderungen',budget:'Budgetübersicht',notes:'Notizseiten und Auftrag'};
const myReports=()=>current.data.reportJobs||[];
function reportProfile(id){
 const profile=current.data.reportProfiles?.find(x=>x.id===id);
 stPop('Agent einrichten',stForm('profile',stText('Name','title',profile?.title,'required maxlength="100"')+
 stArea('Rolle und Arbeitsweise','instructions',profile?.instructions)+
 '<small>Die Rolle steht allen im Unternehmen zur Verfügung. Bestehende Jobs behalten ihre Anweisungen, bis du sie neu speicherst.</small>','Agent speichern',id));
}
function jobTime(job){
 return [job.hour??9,job.minute??0].map(n=>String(n).padStart(2,'0')).join(':');
}
function jobWhen(job){
 if(!job.period||job.period==='event')return 'Bei Budgetänderungen';
 if(job.period==='manual')return 'Manuell';
 return (job.period==='weekly'?stWeek[job.weekday]:'Täglich')+' um '+jobTime(job)+' Uhr';
}
function jobSchedule(kind,job,intent){
 const budget=kind==='job',base=budget?'event':'manual';
 const period=job?.period||(demoSession?base:intent.period==='manual'||intent.period==='event'?base:intent.period);
 const choices=[[base,budget?'Bei jeder Budgetänderung':'Nur auf Klick'],...(demoSession?[]:[['daily','Täglich'],['weekly','Wöchentlich']])];
 return stSelect('Ausführung','period',choices,period)+
 '<div id="st-schedule" '+(period===base?'hidden':'')+'><div id="st-week" '+(period!=='weekly'?'hidden':'')+'>'+
 stSelect('Wochentag','weekday',stWeek.map((w,i)=>[i,w]),job?.weekday??intent.weekday)+'</div>'+
 stText('Uhrzeit in Berlin','clock',jobTime(job||intent),'type="time" required step="60"')+'</div>';
}
function canControl(p){
 return p&&!p.closedAt&&companyCan(current.data,actor,'gridbot')&&(actor==='lea'||p.items.some(i=>i.type==='charter'&&i.projectLead===actor));
}
function jobHeader(kind,job,text){
 const budget=kind==='job';
 return '<div class="rp-context">'+icon('project')+e(project().title)+'</div>'+
 (!job?'<div class="job-switch">'+stBtn('switchDraft','Projektbericht','report',budget?'':'active')+
 (canControl(project())?stBtn('switchDraft','Budgetwarnung','job',budget?'active':''):'')+'</div>':'')+
 (budget&&text?'<blockquote class="job-request">'+e(text)+'</blockquote>':'');
}
function blockLabel(block){
 const after=block.key.slice(5);
 if(block.key.startsWith('text:')&&project()?.documents?.find(d=>d.page===block.page)?.blockOrder)return 'Textblock';
 if(/^b[a-z0-9]{12,}$/.test(after))return 'Textblock';
 return paperChoices[block.key]?.[0]||(after?'Text nach „'+(paperChoices[after]?.[0]||'Modul')+'“':'Text am Seitenanfang');
}
function blockReport(block,job){
 const label=blockLabel(block);
 const prompt=({progress:'Wie weit sind wir? Fasse den Fortschritt kurz zusammen.',issues:'Welche Risiken erfordern als Erstes eine Entscheidung?',costs:'Vergleiche Soll, Plan und Ist. Wo gibt es Abweichungen?',properties:'Welche wichtigen Angaben fehlen im Projektauftrag?'})[block.key]||'Fasse diesen Block kurz zusammen und nenne die nächsten Schritte. Markiere offene Fragen.';
 const body='<div class="block-context" data-source="'+e(JSON.stringify([block.page,block.key]))+'">'+icon('spark')+e(block.title)+' / '+e(label)+'</div>'+
 stSelect('Agent','profile',[['','Projektassistenz'],...(current.data.reportProfiles||[]).map(a=>[a.id,a.title])],job?.profile)+
 stField('Auftrag','<textarea name="prompt" required maxlength="2000" rows="4">'+e(job?.prompt||prompt)+'</textarea>')+
 stText('Jobname','title',job?.title||[block.title,label].join(' / ').slice(0,100),'required')+
 jobSchedule('report',job,agentJobIntent(''));
 showJobForm('report',job,'',body,block);
}
function showJobForm(kind,job,text,body,block=null){
 const label=job?'Änderungen speichern':'Job aktivieren';
 stPop(job?'Job bearbeiten':block?'Agent einrichten':'Jobentwurf',stForm(kind,(block?'':jobHeader(kind,job,text))+body+
  '<output class="job-proof" aria-live="polite"></output>',label,job?.id||''));
 const form=document.querySelector('#st-popup form');
 form.dataset.revision=String(current.revision);
 form.blockSource=block;
 form.draftPrompt=text;
 form.querySelector('.st-solid').insertAdjacentHTML('beforebegin',stBtn('close','Zurück','','job-back'));
 const refresh=()=>{
  const {period,clock}=form.elements;
  const timed=['weekly','daily'].includes(period.value);
  form.querySelector('#st-schedule').hidden=!timed;
  form.querySelector('#st-week').hidden=period.value!=='weekly';
  clock.required=timed;
  const values=Object.fromEntries(new FormData(form));
  const [hour,minute]=(values.clock||'09:00').split(':').map(Number);
  const schedule=jobWhen({period:values.period,weekday:Number(values.weekday),hour,minute});
  const output=form.querySelector('output');
  if(kind==='report'){
   const count=form.querySelectorAll('[name=sources]:checked').length;
   if(!job)form.querySelector('.st-solid').textContent=values.period==='manual'?'Speichern und starten':'Job aktivieren';
   output.innerHTML='<strong>'+e(schedule)+'</strong><span>'+(block?'Aktueller Block / Dein Posteingang':count?count+(count===1?' Datenquelle':' Datenquellen')+' / Dein Posteingang':'Wähle mindestens eine Datenquelle.')+'</span>';
  }else{
   const {base,actual,used}=budgetSnapshot(project());
   const valid=form.elements.limit.checkValidity(),limit=Number(values.limit);
   const warn=valid&&used!=null&&used>=limit;
   output.classList.toggle('warn',warn);
   output.innerHTML='<strong>Probelauf</strong><span>'+(used==null?'Es fehlt eine Budgetbasis.':money(actual)+' von '+money(base)+' verbraucht')+'</span>'+
    (used==null?'':'<progress max="100" value="'+Math.max(0,Math.min(100,used))+'"></progress>')+
    '<b>'+(valid?used==null?'Keine Prüfung möglich':used.toLocaleString('de-DE')+' % / '+(warn?'Schwelle erreicht':'Unter der Schwelle'):'Ganze Zahl von 1 bis 200 eingeben')+'</b>'+
    '<span>'+e(schedule)+' / '+(job?.by&&job.by!==actor?'Posteingang von '+e(name(job.by)):'Dein Posteingang')+'</span>';
  }
  if(job&&!job.enabled)output.insertAdjacentHTML('beforeend','<small>Der Job bleibt pausiert.</small>');
 };
 form.refreshJobPreview=refresh;
 form.addEventListener('input',refresh);form.addEventListener('change',refresh);refresh();
}
function reportEditor(id='',text=''){
 const job=myReports().find(j=>j.id===id);
 if(!project()||id&&!job)return;
 if(job?.block)return blockReport(job.block,job);
 const intent=agentJobIntent(text),sources=job?.sources||intent.sources;
 const title=sources.length===1?({risks:'Risikobericht',budget:'Budgetbericht',requirements:'Anforderungsbericht'})[sources[0]]:null;
 const body=stText('Jobname','title',job?.title||title||'Projektbericht','required')+
 stSelect('Agent','profile',[['','Projektassistenz'],...(current.data.reportProfiles||[]).map(a=>[a.id,a.title])],job?.profile)+
 stField('Auftrag','<textarea name="prompt" required maxlength="2000" rows="4" placeholder="Welche Termine sind gefährdet? Nenne die nächsten Schritte und die Zuständigen.">'+e(job?.prompt||text)+'</textarea>')+
 '<fieldset class="rp-options"><legend>Daten im Projekt</legend>'+Object.entries(reportSources).map(([k,t])=>'<label><input type="checkbox" name="sources" value="'+k+'" '+(sources.includes(k)?'checked':'')+'>'+e(t)+'</label>').join('')+'</fieldset>'+
 jobSchedule('report',job,intent)+
 '<small>Das lokale Modell liest nur die gewählten Bereiche.'+(demoSession?' Zeitpläne sind im regulären Arbeitsbereich verfügbar.':'')+'</small>';
 showJobForm('report',job,text,body);
}

function reportResult(key){
 const row=myReports().flatMap(j=>j.history).find(h=>h.id===key);
 if(!row)return notify('Bericht nicht mehr verfügbar.');
 stPop(row.title,'<small>'+e(formatDate(row.at))+' um '+e(time(row.at))+' Uhr　'+e(row.model||'')+'</small><div class="rp-text">'+e(row.body).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>')+'</div>',true);
}
function reportList(){
 return myReports().filter(j=>!project()||j.projectId===projectId).map(j=>{
 const status=j.pending?'In Bearbeitung …':!j.enabled?'Pausiert':jobWhen(j);
 return '<article class="rp-job"><div><strong>'+e(j.title)+'</strong><small>'+e(status)+'</small></div>'+
 (j.block?'<small>'+e(j.block.title)+' / '+e(blockLabel(j.block))+'</small>':'')+
 (!project()?'<small>'+e(botScope(j.projectId))+'</small>':'')+'<p>'+e(j.prompt)+'</p>'+
 '<div class="rp-actions">'+(!j.pending?stBtn('reportRun','Jetzt starten',j.id):'')+
 (j.period!=='manual'?stBtn('reportPause',j.enabled?'Pausieren':'Fortsetzen',j.id):'')+
 stBtn('reportEdit','Bearbeiten',j.id)+stBtn('reportDelete',icon('trash'),j.id,'','Job entfernen')+'</div>'+
 j.history.map(h=>stBtn('reportResult',icon(h.error?'alert':'document')+e(formatDate(h.at))+' um '+time(h.at)+' Uhr',h.id)).join('')+'</article>';
 }).join('');
}
async function reportOp(op,id){
 const job=myReports().find(j=>j.id===id);
 if(!job)return;
 if(op==='reportEdit'){
  if(projectId!==job.projectId){selectProject(job.projectId);setAgentTab('jobs');render()}
  return reportEditor(id);
 }
 const mode=({reportRun:'run',reportDelete:'remove',reportPause:'toggle'})[op];
 if(mode==='remove'&&!confirm('Job und seine gespeicherten Berichte entfernen?'))return;
 await stSend('reportAction',{projectId:job.projectId,id,mode},true);
}

function controlPreview(limit){
 if(!financeAllowed())return '';
 const projects=visibleProjects().filter(p=>!p.closedAt);
 return table(['Projekt','Budgetbasis','Ist','Verbrauch','Ergebnis bei '+limit+' %',''],projects.map(p=>{
  const {actual,base,used}=budgetSnapshot(p);
  const result=used==null?'Kein Budget':used>=limit?'Warnung':'Unter Schwelle';
  const lead=actor==='lea'||p.items.some(i=>i.type==='charter'&&i.projectLead===actor);
  return [projectLink(p.id),base>0?money(base):'—',money(actual),used==null?'—':used.toLocaleString('de-DE')+' %',
   '<span class="nb-result '+(used!=null&&used>=limit?'warn':'')+'">'+result+'</span>',lead?stBtn('budgetDraft','Job entwerfen',p.id):''];
 }));
}
function stAgentControl(){
 const threshold=current.data.controllerLimit||80;
 const controls=actor==='lea'?stForm('controller',stText('Standardschwelle in %','limit',threshold,'type="number" min="1" max="200" required'),'Standard speichern'):'Standardschwelle '+threshold+' %';
 return '<div class="st-desk"><div class="rp-heading"><h3>Agenten im Unternehmen</h3>'+(actor==='lea'?stBtn('profile',icon('plus-lg')+' Agent'):'')+'</div>'+
 '<section class="nb-controller"><div><h3>'+icon('spark')+' Budgetcontroller</h3><p>Vergleicht Ist-Kosten mit dem freigegebenen Budget. Fehlt die Freigabe, zählt der Planwert, danach das Soll.</p>'+controls+
 '<small>Der Standard gilt für neue Jobs. Bestehende Schwellen bleiben erhalten.</small></div>'+
 '<aside><strong>Daten und Rechte</strong><p>Projektbudget, Plan und Ist-Kosten lesen</p><p>Bei Erreichen der Schwelle im Posteingang informieren</p><small>Keine Buchungen oder Budgetänderungen</small></aside></section>'+
 (!project()&&page==='manageAgents'&&financeAllowed()?'<section class="nb-preview"><h3>Probelauf</h3><small>Vorschau mit aktuellen Projektdaten. Dabei wird kein Job gestartet.</small><div data-preview aria-live="polite">'+controlPreview(threshold)+'</div></section>':'')+
 (current.data.reportProfiles||[]).map(r=>'<div class="st-task"><strong>'+e(r.title)+'</strong><p>'+e(r.instructions)+'</p>'+(actor==='lea'?stBtn('profile','Bearbeiten',r.id):'')+'</div>').join('')+
 (actor==='lea'?stBtn('botsettings','Weitere Agenteneinstellungen'):'')+'</div>';
}
document.addEventListener('input',ev=>{
 if(!ev.target.matches('[data-stform=controller] [name=limit]'))return;
 const target=ev.target.closest('.st-desk')?.querySelector('[data-preview]');
 if(target)target.innerHTML=ev.target.checkValidity()?controlPreview(ev.target.valueAsNumber):'<p>Schwelle von 1 bis 200 % eingeben.</p>';
});
const stWeek=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
function budgetJobList(projects){
 return projects.flatMap(p=>(p.controlJobs||[]).map(j=>{
  const key=p.id+'|'+j.id;
  return '<article class="rp-job"><div><strong>'+e(j.title)+'</strong><small>'+e(stJobStatus(j))+'</small></div>'+
   (!project()?projectLink(p.id):'')+'<span>'+e(jobWhen(j))+' / ab '+e(j.limit)+' %</span>'+
   '<small>Posteingang von '+e(name(j.by))+(j.checked?' / Geprüft am '+formatDate(j.checked)+' um '+time(j.checked):'')+'</small>'+
   (canControl(p)?'<div class="rp-actions">'+stBtn('togglejob',j.enabled?'Pausieren':'Fortsetzen',key)+stBtn('editjob','Bearbeiten',key)+stBtn('removejob',icon('trash'),key,'','Job entfernen')+'</div>':'')+'</article>';
 })).join('');
}
function stJobs(){
 const list=reportList()+budgetJobList(project()?[project()]:visibleProjects());
 return '<div class="st-desk">'+(project()&&!project().closedAt?'<div class="rp-actions">'+stBtn('report',icon('plus-lg')+' Neuer Job','','st-solid')+(canControl(project())?stBtn('job','Budgetprüfung'):'')+'</div>':'')+
 (list||'<p class="muted">Noch keine Jobs. Beschreibe im Projektchat mit den Agenten, was regelmäßig geprüft werden soll.</p>')+'</div>';
}
async function controlJobAction(op,key){
 const [pid,id]=key.split('|'),p=visibleProjects().find(p=>p.id===pid);
 const job=p?.controlJobs?.find(j=>j.id===id);
 if(!job||!canControl(p))return;
 if(op==='editjob'){
  if(projectId!==pid){if(!stSafeNav()||selectProject(pid)===false)return;setAgentTab('jobs');render()}
  return stJobDialog('',id);
 }
 if(op==='removejob'&&!confirm('Budgetprüfung „'+job.title+'“ entfernen? Die Budgetdaten bleiben erhalten.'))return;
 return stSend('job',{projectId:pid,[op==='removejob'?'remove':'toggle']:id},true);
}

function stJobStatus(j){
 if(!j.enabled)return 'Pausiert';
 if(!j.checked)return 'Aktiv, erste Prüfung steht aus';
 if(j.used==null)return 'Kein Budget hinterlegt';
 return (j.alert?'Schwelle erreicht　':'Aktiv　')+j.used.toLocaleString('de-DE',{maximumFractionDigits:2})+' % verbraucht';
}
function stJobDialog(text='',id=''){
 if(!canControl(project()))return notify('Die Projektleitung verwaltet die Budgetprüfungen.');
 const job=project().controlJobs?.find(j=>j.id===id);
 if(id&&!job)return;
 const intent=agentJobIntent(text);
 const limit=job?.limit??intent.limit??current.data.controllerLimit??80;
 const body=stText('Jobname','title',job?.title||'Budgetkontrolle','required')+
 stText('Warnschwelle in %','limit',limit,'type="number" min="1" max="200" required')+
 jobSchedule('job',job,intent)+
 '<small>Der Budgetcontroller vergleicht Ist-Kosten und Budget. Er verschickt eine Warnung im Posteingang, sobald die Schwelle bei einer Prüfung erreicht ist.</small>';
 showJobForm('job',job,text,body);
}
let agentTab='agents';
const agentPageOpen=()=>project()?section==='bot':page==='bot';
function agentTabs(k){
 return '<div class="st-tabs">'+stBtn('resume','Chat','',k==='agents'&&!bot.history?'active':'')+stBtn('newchat','Verlauf','history',k==='agents'&&bot.history?'active':'')+stBtn('jobs','Jobs','',k==='jobs'?'active':'')+stBtn('control',icon('gear')+' Verwalten','',k==='control'?'active':'','Verwaltung')+'</div>';
}
function agentPage(){
 const content=agentTab==='jobs'?projectSignals(project()?[project()]:visibleProjects())+stJobs():agentTab==='control'?stAgentControl():botPage();
 return '<main class="agent-page '+(project()?'project-main':'company-content')+'"><header>'+agentTabs(agentTab)+
 stBtn('newchat',icon('plus-lg')+' Neuer Chat','new')+'</header><div class="agent-body bot-main">'+content+
 (agentTab==='agents'&&project()&&!bot.history?stBtn('draftJob',icon('clock')+' Job aus Chat erstellen'):'')+'</div></main>';
}
function setAgentTab(tab){
 if(!agentPageOpen()&&['agents','jobs','control'].includes(studioPanel)){studioPanel=tab;return}
 studioPanel='';agentTab=tab;
 if(project()){section='bot';studioId='';activeBlock=''}else page='bot';
}
function stDrawer(){
 const k=studioPanel;
 if(!k)return '';
 const agents=['agents','jobs','control'].includes(k);
 if(agents&&!companyCan(current.data,actor,'gridbot'))return '';
 const title=agents?'Agenten':({desk:'Mein Arbeitsplatz',files:'Dateien',chat:'Chat'})[k];
 const head='<header>'+(agents?icon('spark'):'')+(agents&&stActive()?e(stActive().title):title)+'<span></span>'+(agents?stBtn('newchat',icon('plus-lg')+' Neuer Chat','new'):'')+(k==='files'||k==='chat'?stBtn('full',icon('arrow'),k,'','Als Seite öffnen'):'')+stBtn('dismiss',icon('closeX'),'','','Schließen')+'</header>';
 const tabs=k==='files'?'<div class="st-tabs">'+assetLibraries(current.data,projectId).map(lib=>b(icon(lib.symbol)+e(lib.title),'asset-tab','data-id="'+e(lib.id)+'"','st-btn '+(lib.id===activeLibrary().id?'active':''))).join('')+'</div>':agents?agentTabs(k):'';
 let content=k==='desk'?stDesktop():k==='jobs'?stJobs():k==='control'?stAgentControl():k==='agents'?'<div class="bot-main">'+botPage()+'</div>':k==='chat'?'<div class="chat-panel">'+chatContent()+'</div>':projectFilesMarkup();
 return '<aside class="st-drawer st-'+k+'">'+head+tabs+'<div class="st-pane">'+content+'</div>'+(k==='agents'&&project()&&!bot.history?stBtn('draftJob',icon('clock')+' Job aus Chat erstellen'):'')+'</aside>';
}

function stRefresh(){
 render();
 if(modal?.kind==='item'&&dialog.open)itemModal(modal.id);
}
function stSafeNav(){
 if(canvasItemDraft?.continuation&&!Object.values(canvasItemDraft.values).some(Boolean))cancelCanvasItem();
 if(canvasItemDraft){notify('Speichere oder verwirf zuerst das neue Item.');return false}
 if(app.querySelector('.flow-host .workflow-builder')?.hasChanges?.()&&!confirm('Ungespeicherte Workflow-Änderungen verwerfen?'))return false;
 if(app.querySelector('.chat-composer textarea')?.value.trim()&&!confirm('Ungesendete Nachricht verwerfen?'))return false;
 return true;
}
document.addEventListener('click',async ev=>{
 const ft=app.querySelector('.st-filter[open]');if(ft&&!ft.contains(ev.target))ft.open=false;
 const btn=ev.target.closest('[data-st]');if(!btn)return;
 if(['links','risk'].includes(btn.dataset.st)&&dialog.querySelector('#item-form[data-dirty]'))return notify('Bitte zuerst die Item-Änderungen speichern.');
 ev.preventDefault();const {st:op,key:id}=btn.dataset;
 const mods=project()?stModules():[];
 const m=mods.find(m=>m.id===id);
 if(['go','block','settings','agents','desk','panel','inbox','full','timer'].includes(op)&&!stSafeNav())return;
 switch(op){
 case 'home':if(stSafeNav()){studioPanel='';projectId=null;page='overview';render()}return;
 case 'hideFirst':firstPlanId=null;btn.closest('.jp-first')?.remove();return;
 case 'firstPlan':{
  if(!stSafeNav()||!m||projectId!==firstPlanId||!stEdit())return;
  stGo(id);
  if(m.type==='Backlog')createItemDialog('user_story');
  else startCanvasItem('work_package',null,null);
  return;
 }
 case 'advanced':{
  const form=document.querySelector('[data-stform=quick]');
  const fields=form?Object.fromEntries(new FormData(form)):{};
  stClose();return startProjectSetup(fields);
 }
 case 'versions':{
  branchSet(id,!openBranches().includes(id));render();
  app.querySelector('[data-st=versions][data-key="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});return;
 }
 case 'block':return goBlock(...id.split('|'));
 case 'noteToggle':case 'noteWidth':{
  const shell=btn.closest('.book-shell'),width=op==='noteWidth';
  const state=shell.classList.toggle(width?'book-wide':'book-closed');
  stStore((width?'note-wide:':'note-closed:')+stActive().id,state);
  if(width)btn.textContent=state?'Lesebreite':'Volle Breite';
  else{
   const toggle=shell.querySelector('.book-tools [data-st=noteToggle]');
   toggle.innerHTML=icon(state?'sidebarExpand':'sidebarCollapse');
   toggle.title=state?'Seiten einblenden':'Seiten ausblenden';
   toggle.setAttribute('aria-label',toggle.title);
   if(state)toggle.focus();else shell.querySelector('.book-list .active')?.focus();
  }
  return;
 }
 case 'noteOpen':{
  const book=stActive();
  if(book?.type!=='notes')return;
  stFlush();stStore('note-page:'+book.id,id);
  if(innerWidth<900)stStore('note-closed:'+book.id,true);
  activeBlock='';render();return;
 }
 case 'noteNew':case 'noteRename':return noteDialog(id);
 case 'slash':{
  const area=btn.closest('.paper-run').querySelector('.paper-text');
  area.focus({preventScroll:true});
  const range=document.createRange();range.selectNodeContents(area);range.collapse(false);
  const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
  return openPaperMenu(false,area,btn);
 }
 case 'views':return openPaperMenu(true);
 case 'blockAgent':{
  const m=stActive()||stFirst,page=paperId(m),pid=projectId;
  await stFlush();
  if(pid!==projectId||paperId(stActive()||stFirst)!==page)return;
  if(stDrafts.has(stKey(page))||readLocal('gridpm:paper:'+stKey(page))?.blocked)return notify('Bitte zuerst die Änderungen speichern.');
  const title=project().documents?.find(d=>d.page===page)?.noteTitle||m.title;
  if(stScope()!==moduleScope(m))return notify('Aktiviere zuerst wieder den Teilprojektfilter der Seite.');
  blockReport({page,key:id,scope:moduleScope(m),title});return;
 }
 case 'moveBlock':
  if(ignoreGripClick===btn&&ev.detail){ignoreGripClick=null;return}
  return blockOptions(btn,true);
 case 'moreBlock':return blockOptions(btn,false);
 case 'removeBlock':return blockOptions(btn,'remove');
 case 'dropView':return togglePaperView(id);
 case 'copyLink':{
  const url=new URL(location.pathname,location.origin);url.searchParams.set('project',projectId);url.searchParams.set('item',id);
  try{await navigator.clipboard.writeText(url.href);btn.textContent='Link kopiert'}catch{prompt('Item-Link kopieren',url.href)}
  return;
 }
 case 'itemPane':itemPane(id);return;
 case 'expandItem':{
  const open=dialog.classList.toggle('nb-expanded');
  btn.setAttribute('aria-pressed',String(open));
  btn.title=open?'Detailansicht verkleinern':'Detailansicht vergrößern';
  btn.setAttribute('aria-label',btn.title);return;
 }
 case 'openModule':stClose();return stGo(id);
 case 'go':{
  const pick=btn.closest('.choosing')?.querySelector('input[value="'+CSS.escape(id)+'"]');
  if(pick){pick.click();return}
  return stGo(id);
 }
 case 'fold':case 'star':{
  const k=op==='fold'?'closed':'stars',a=k==='closed'?stClosed():stPref(k);
  stStore(k,a.includes(id)?a.filter(t=>t!==id):[...a,id]);render();return;
 }
 case 'settings':studioPanel='';return openSection('settings');
 case 'timer':watch().open=true;watch().list=false;storeWatch();return paintWatch();
 case 'library':if(btn.closest('.choosing'))render();return stLibrary(id||'modules');
 case 'group':return mods.some(m=>m.type!=='group'&&!m.folder)?stPickGroup():stEditModule('','group');
 case 'cancelPick':return render();
 case 'finishPick':{
  const ids=[...app.querySelectorAll('.choosing input:checked')].map(el=>el.value);
  render();stEditModule('','group');
  for(const el of document.querySelectorAll('#st-popup [name=member]'))el.checked=ids.includes(el.value);
  document.querySelector('#st-popup [name=title]')?.select();return;
 }
 case 'directModule':{
  if(!stEdit()||!studioTypes[id]||!stAllowed(id)||!stSafeNav())return;
  const entry=stBuild(id),pid=projectId;
  if(paperTypes.has(id))entry.views=[];
  btn.disabled=true;
  try{
   await stFlush();
   if(pid!==projectId||!btn.isConnected)return;
   if(await stSend('layout',{modules:[...stModules(),entry]})&&pid===projectId){
    stClose();stGo(entry.id);app.querySelector('#st-doc')?.focus();
   }
  }finally{btn.disabled=false}
  return;
 }
 case 'installModule':case 'add':{
  stEditModule('',id);
  if(btn.classList.contains('nb-add-current'))document.querySelector('#st-popup form').dataset.keepView='1';
  return;
 }
 case 'edit':return stEditModule(id);
 case 'recover':{
  const doc=project().documents.find(d=>d.page===id);
  if(await stSend('layout',{modules:[...mods,{...stBuild('notes'),id,title:doc.title||'Notizen'}]})){stClose();stGo(id)}
  return;
 }
 case 'remove':{
  if(!confirm('Aus dem Menü entfernen? Die Projektdaten bleiben erhalten.'))return;
  const rows=mods.filter(a=>a.id!==id).map(a=>a.folder===id?{...a,folder:''}:a);
  if(await stSend('layout',{modules:rows})){stClose();if(studioId===id||!stActive()&&m.type===stType())stGo('charter');else render()}
  return;
 }
 case 'oldMenu':{
  if(!stEdit()||project().modules!=null)return;
  const modules=previousProjectMenu(project());
  return stPop('Bisheriges Projektmenü',stForm('restoreMenu','<p>Diese Ansichten werden gemeinsam in die Seitenleiste aufgenommen. Die vorhandenen Projektdaten bleiben erhalten.</p><div class="nb-restore">'+
   modules.map(m=>'<div class="'+(m.folder?'child':'')+'">'+icon(studioTypes[m.type][1])+e(m.title)+'</div>').join('')+'</div>','Menü hinzufügen'));
 }
 case 'apply':return stTemplateDialog(id);
 case 'wf':stClose();if(actor==='lea'){const grid=mods.find(m=>m.type==='Canvas');if(grid)stGo(grid.id);else{section='project';view='Canvas';render()}return workflowPicker(id)}return openSection('workflows',id);
 case 'budgetTpl':return stPop('Budgetvorlage',stForm('budgetTpl',stText('Name','title','','required')+stText('Planwert in EUR','planned','','type="number" min="0" step="0.01" required'),'Vorlage speichern'));
 case 'export':return stPop('Vorlage speichern',stForm('template',stText('Vorlagenname','title','','required')+'<label><input type="checkbox" name="texts"> Texte der Modulseiten für alle im Unternehmen freigeben</label>','Vorlage speichern'));
 case 'briefMeta':{
  const c=charterItem();
  const field=id==='deadline'?stText('Zieldatum','deadline',project().deadline,'type="date" required'):
   id==='projectLead'?stSelect('Projektleitung','projectLead',current.data.people.map(p=>[p.id,p.name]),c.projectLead):
   stText('Budgetrahmen in EUR','approvedBudget',c.approvedBudget??'','type="number" step="0.01" min="0"');
  stPop('Projektauftrag',stForm('briefMeta',field,'Speichern',id));
  document.querySelector('#st-popup form').dataset.revision=String(current.revision);
  return;
 }
 case 'prioritize':{
  const [item,to]=id.split('|');
  return stSend('priority',{id:item,to},true);
 }
 case 'pickProject':return pickCompanyProject(id,btn);
 case 'useProject':return useCompanyProject(btn.closest('.pick-company').dataset.useKey,id);
 case 'newTemplate':return stPop('Neue Vorlage','<div class="pick-company">'+
  stBtn('compose',icon('templates')+'<span>Module und Gruppen<small>Einzelne Seiten oder ein ganzes Projektmenü vorbereiten</small></span>')+
  stBtn('budgetTpl',icon('wallet')+'<span>Budgetvorlage<small>Ein Budget mit festem Planwert anlegen</small></span>')+'</div>');
 case 'compose':return editCompanyTemplate(id);
 case 'deltemplate':if(confirm('Vorlage entfernen?'))await stSend('template',{remove:id},true);return;
 case 'format':paperEditor=btn.closest('.paper-run').querySelector('.paper-text');return stFormat(id);
 case 'dismissAttention':delete studioFilter.attention;stStore('filter',studioFilter);render();return;
 case 'mine':studioFilter.user=studioFilter.user==='me'?'':'me';stStore('filter',studioFilter);render();app.querySelector('.st-filter summary')?.focus();return;
 case 'clear':studioFilter={};stStore('filter',{});render();return;
 case 'unscope':stUnscope=stActive().id;subTab='';render();return;
 case 'restore':stUnscope='';subTab='';render();return;
 case 'close':return stClose();
 case 'dismiss':studioPanel='';render();return;
 case 'panel':if(id==='files')resetAssets('project');studioPanel=studioPanel===id?'':id;render();return;
 case 'full':studioPanel='';return openSection(id);
 case 'desk':closeMobileNav();studioPanel='';if(project()){section='desk';studioId=''}else page='desk';render();return;
 case 'deskFilter':stStore('deskFilter',id);render();return;
 case 'inbox':
  closeMobileNav();studioPanel='';
  if(project()){section='notifications';studioId='';activeBlock=''}else page='notifications';
  render();return;
 case 'control':case 'jobs':setAgentTab(op);render();return;
 case 'agents':
  closeMobileNav();stClose();studioPanel='';setAgentTab('agents');bot.scope=projectId||'';bot.history=false;
  if(bot.thread?.scope!==bot.scope)bot.thread=null;
  render();return;
 case 'contextAgent':stClose();studioPanel=studioPanel==='agents'?'':'agents';if(studioPanel){bot.scope=projectId||'';bot.history=false;if(bot.thread?.scope!==bot.scope)bot.thread=null}render();return;
 case 'resume':setAgentTab('agents');bot.history=false;render();return;
 case 'newchat':{
  if(bot.waiting||bot.deciding)return notify('Die aktuelle Antwort ist noch in Arbeit.');
  if(id==='new'){
   const form=app.querySelector('#bot-form');
   if(form?.elements.question.value.trim()&&!confirm('Ungesendeten Text verwerfen?'))return;
   if(form){dropLocal(recoveryKey(form));form.elements.question.value=''}
   Object.assign(bot,{history:false,thread:null,draft:'',scope:projectId||'',error:''});
   setAgentTab('agents');render();app.querySelector('#bot-form textarea')?.focus();return;
  }
  setAgentTab('agents');return openBot(id);
 }
 case 'botsettings':studioPanel='';closeModal();projectId=null;page='settings';settingsTab='bot';render();return botSettings();
 case 'report':return reportEditor('',app.querySelector('#bot-form textarea')?.value||'');
 case 'profile':return reportProfile(id);
 case 'reportResult':return reportResult(id);
 case 'reportRun':case 'reportDelete':case 'reportPause':case 'reportEdit':return reportOp(op,id);
 case 'draftJob':{
  const prompt=app.querySelector('#bot-form textarea')?.value.trim()||bot.thread?.messages?.filter(x=>x.role==='user').at(-1)?.content||'';
  return agentJobIntent(prompt).kind==='job'&&canControl(project())?stJobDialog(prompt):reportEditor('',prompt);
 }
 case 'budgetDraft':{
  const limit=btn.closest('.st-desk')?.querySelector('[name=limit]')?.value||current.data.controllerLimit||80;
  if(selectProject(id)!==false)stJobDialog(limit+' %');
  return;
 }
 case 'job':return stJobDialog(app.querySelector('#bot-form textarea')?.value||'');
 case 'switchDraft':{
  const form=btn.form;
  if(!form||form.dataset.stform===id)return;
  const text=form.elements.prompt?.value||form.draftPrompt||'';
  const drafts=form.jobDrafts||{};
  drafts[form.dataset.stform]=new FormData(form);
  if(id==='job')stJobDialog(text);else reportEditor('',text);
  const next=document.querySelector('#st-popup form');
  next.jobDrafts=drafts;
  const previous=drafts[id];
  if(previous){
   for(const field of next.elements){
    if(field.type==='checkbox')field.checked=previous.getAll(field.name).includes(field.value);
    else if(field.name&&previous.has(field.name))field.value=previous.get(field.name);
   }
  }else{
   for(const name of ['weekday','clock'])next.elements[name].value=form.elements[name].value;
   if(['weekly','daily'].includes(form.elements.period.value))next.elements.period.value=form.elements.period.value;
   if(form.elements.title.value!==form.elements.title.defaultValue)next.elements.title.value=form.elements.title.value;
  }
  if(previous)next.querySelector('.rp-draft')?.remove();
  next.refreshJobPreview();
  return;
 }
 case 'editjob':case 'togglejob':case 'removejob':return controlJobAction(op,id);
 case 'part':return stPop('Teilprojekt',stForm('part',stText('Name','title',id?stPartName(id):'','required'),'Speichern',id));
 case 'tab':studioTab=id;studioPick='';render();return;
 case 'hideDetail':studioPick='closed';render();return;
 case 'pick':studioPick=id;render();return;
 case 'viewrisk':case 'viewreq':case 'person':{
  if(dialog.querySelector('#item-form[data-dirty]'))return notify('Änderungen werden noch gespeichert.');
  const t=op==='person'?'stakeholders':op==='viewrisk'?'risks':'requirements';
  if(t==='stakeholders')chosenStakeholder=id;else studioPick=id;
  const scope=t==='requirements'?stReq().find(r=>r.id===id)?.scope||'':t==='risks'?stRisk().find(r=>r.id===id)?.item.subprojectId||'':'';
  const targets=mods.filter(m=>m.type===t);
  const target=targets.find(m=>moduleScope(m)===scope)||targets.find(m=>!moduleScope(m))||targets[0];
  studioTab='';studioId=target?.id||'';
  stUnscope=moduleScope(target)&&moduleScope(target)!==scope?studioId:'';
  return openSection(t);
 }
 case 'req':return stReqDialog(id);
 case 'risk':{
  const target=items().find(i=>i.id===id);
  const picker=target?'<input type="hidden" name="itemId" value="'+e(id)+'"><small>'+e(target.title)+'</small>':
   stField('Item','<select name="itemId" required>'+stOptions([['','Item auswählen'],...items().map(i=>[i.id,i.title])],'')+'</select>');
  stPop('Risiko melden',stForm('risk',picker+stField('Kurzbeschreibung','<textarea name="text" maxlength="2000" rows="3" required></textarea>')+
   '<details class="ux-dates"><summary>Auswirkung auf Termine</summary>'+stText('Verzug in Kalendertagen','delay','','type="number" min="0" max="9999"')+stText('Früheste Lieferung','date','','type="date"')+'<small>Ein Lieferdatum hat Vorrang vor der Tagesangabe. Plandaten bleiben unverändert.</small></details>','Risiko melden'));
  document.querySelector('#st-popup '+(target?'textarea':'select')).focus();return;
 }
 case 'reviewDelivery':return reviewDelivery(id);
 case 'resolve':{
  const risk=stRisk().find(r=>r.id===id);
  if(!risk||btn.disabled)return;
  btn.disabled=true;
  try{
   if(await stSend('risk',{resolve:id,itemId:risk.item.id},true))notify(risk.resolved?'Risiko wieder geöffnet.':'Risiko geschlossen.','success');
  }finally{btn.disabled=false}
  return;
 }
 case 'links':{
  const i=items().find(i=>i.id===id);
  return stPop('Anforderungen verknüpfen',stForm('links','<strong>'+e(i.title)+'</strong>'+stSelect('Teilprojekt','scope',stPartOptions(),i.subprojectId)+
   (stReq().length?stChecks(stReq().map((r,j)=>[r.id,'A-'+String(j+1).padStart(3,'0')+'　'+r.title,i.requirementIds?.includes(r.id)])):'<small>Noch keine Anforderungen vorhanden.</small>')+stBtn('req',icon('plus-lg')+' Anforderung anlegen'),'Übernehmen',id));
 }
 }
});
document.addEventListener('input',ev=>{
 if(ev.target.id==='ux-project-search'){
  const list=app.querySelector('.project-list'),query=ev.target.value.trim().toLowerCase();
  const rows=[...list.querySelectorAll('tbody tr')];
  for(const row of rows)row.hidden=!Array.from(row.cells).slice(0,5).map(c=>c.textContent).join(' ').toLowerCase().includes(query);
  list.querySelector('.ux-no-match')?.remove();
  if(rows.every(row=>row.hidden))list.insertAdjacentHTML('beforeend','<p class="muted ux-no-match" role="status">Kein passendes Projekt</p>');
 }
 if(ev.target.hasAttribute('data-stsearch'))for(const row of ev.target.nextElementSibling.children)row.hidden=!row.textContent.toLowerCase().includes(ev.target.value.toLowerCase());
});
document.addEventListener('change',ev=>{
 const el=ev.target;
 if(el.matches('.ux-lane')){
  const column=el.closest('[data-kanban-status]'),board=column.parentElement;
  const target=[...board.children].find(n=>n.dataset.kanbanStatus===el.value);
  el.value=column.dataset.kanbanStatus;
  if(target){
   target.scrollIntoView({inline:'start',block:'nearest'});
   target.querySelector('.ux-lane').focus({preventScroll:true});
  }
  return;
 }
 if(el.hasAttribute('data-stfilter')){
  studioFilter[el.dataset.stfilter]=el.value;stStore('filter',studioFilter);render();app.querySelector('.st-filter summary')?.focus({preventScroll:true});
 }
 if(el.closest('[data-stform=module],[data-stform=apply]')){
  const form=el.form;
  if(el.name==='folder'&&form.elements.before)form.elements.before.innerHTML=orderOptions(stModules(),form.dataset.key,el.value);
  if(!form.elements.scope)return;
  if(el.name==='folder'){
   form.elements.scope.options[0].text=el.value?'Von Gruppe übernehmen':'Gesamtprojekt';

  }
  const panel=form.querySelector('#st-newpart');
  panel.hidden=form.elements.scope.value!=='+';
  form.elements.part.required=!panel.hidden;
  if(!panel.hidden&&el.name==='scope')form.elements.part.focus();
 }
});
document.addEventListener('submit',async ev=>{
 const form=ev.target;if(!form.dataset.stform)return;
 ev.preventDefault();ev.stopImmediatePropagation();
 const d=new FormData(form),v=Object.fromEntries(d),{stform:op,key:id}=form.dataset;
 const rows=project()?stModules():[];
 const submit=ev.submitter||form.querySelector('.st-solid');if(submit)submit.disabled=true;
 try{
  let next='',ok=false;
  if(op==='slack'){
   const raw=v.channel.trim();
   const match=raw.match(/^https:\/\/(?:[a-z0-9-]+\.)?slack\.com\/(?:archives\/|client\/T[A-Z0-9]+\/|app_redirect\?channel=)([CG][A-Z0-9]+)(?:[\/?&].*)?$/i);
   v.channel=(match?.[1]||raw).toUpperCase();
  }
  if(op==='quick'){
   if(await update({action:'create_project',...v},current.revision,false)){
    dropLocal(recoveryKey(form));stClose();selectProject(current.data.projects.at(-1).id);app.querySelector('#st-doc')?.focus();return;
   }
   let alert=form.querySelector('[role=alert]');
   if(!alert){alert=document.createElement('small');alert.role='alert';form.append(alert)}
   alert.textContent=toast.textContent;return;
  }
  if((op==='module'||op==='apply')&&v.scope==='+'){
    if(!v.part.trim()){form.elements.part.focus();return notify('Name für das Teilprojekt fehlt.')}
    if(!await stSend('part',{title:v.part}))return;
    v.scope=stParts().at(-1).id;
   }
  if(op==='briefMeta'){
   const item=charterItem();
   if(await update({action:'edit',itemId:item.id,title:item.title,description:item.description||'',charter:{[id]:v[id]}},Number(form.dataset.revision),false)){
    dropLocal(recoveryKey(form));stClose();render();
   }
   return;
  }
  if(op==='mapAdd'){
   if(!v.person&&!v.contact.trim())return notify('Name fehlt.');
   if(await placeStakeholder(form.mapCell,v.person||'contact-'+uid(),v.person?'':v.contact.trim())){
    dropLocal(recoveryKey(form));stClose();
   }
   return;
  }
  if(op==='notePage'){
   const notebook=form.dataset.book,page=id||uid();
   await stFlush();
   if(stActive()?.id!==notebook||!form.isConnected)return;
   if(!v.title.trim()){form.elements.title.focus();return}
   const pid=projectId;
   ok=await stSend('notePage',{notebook,page,title:v.title,create:!id});
   if(pid!==projectId||stActive()?.id!==notebook)return;
   if(ok){
    dropLocal(recoveryKey(form));
    stStore('note-page:'+notebook,page);
    if(innerWidth<900)stStore('note-closed:'+notebook,true);
    activeBlock='';
    render();app.querySelector('#st-doc')?.focus();return;
   }
  }else if(op==='restoreMenu'){
   if(!stEdit()||project().modules!=null)return notify('Das Projektmenü wurde bereits eingerichtet.');
   ok=await stSend('layout',{modules:previousProjectMenu(project())});
  }else if(op==='module'){
   const original=rows.find(x=>x.id===id);
   const m={...(original||stBuild(v.type)),...(!original&&paperTypes.has(v.type)?{views:form.dataset.keepView?['native']:[]}:{}),title:v.title,folder:v.folder||'',scope:v.scope||''};
   const members=d.getAll('member');
   let modules=rows.map(a=>a.id===id?m:m.type==='group'&&members.includes(a.id)?{...a,folder:m.id,scope:a.scope}:id&&a.folder===id?{...a,folder:''}:a);
   if(!id)modules.push(m);
   else if(v.before!==undefined){
    const peers=rows.filter(x=>x.folder===original.folder);
    const oldNext=peers[peers.findIndex(x=>x.id===id)+1]?.id||'';
    if(m.folder!==original.folder||oldNext!==v.before)modules=moveMenuEntry(modules,id,m.folder,v.before);
   }
   const folded=stClosed();
   ok=await stSend('layout',{modules});
   if(ok)stStore('closed',folded.filter(k=>k!==m.folder&&k!==m.id));
   if(ok&&original&&studioId===id){
    stUnscope='';
    if(moduleScope(m)&&m.type==='finances'){subTab='';calcView=null;activeBlock=''}
   }
   if(m.type!=='group'&&!original)next=m.id;
  }else if(op==='apply'){
   const t=stTemplates()[Number(id)];
   const {modules,seed,first}=instantiateMenu(t,v.title,v.scope,stAllowed,uid);
   if(!first)return notify('Keine passenden Module für diese Projektmethode.');
   ok=await stSend('layout',{modules:[...rows,...modules],seed,budgetScope:v.scope,budgetTemplate:t.planned!=null?t.id:null});next=first;
  }else if(op==='compose'){
   const modules=form.menuRows.map(({body,...m})=>m);
   const texts=form.menuRows.filter(m=>m.body&&paperTypes.has(m.type)).map(m=>({page:m.id,body:m.body,blockOrder:m.blockOrder}));
   const planned=modules.some(m=>m.type==='finances')&&v.planned!==''?Number(v.planned):null;
   ok=await update({action:'studio',op:'template',id,title:v.title,modules,texts,planned},Number(form.dataset.revision),false);
  }else if(op==='budgetTpl'){
   ok=await stSend('template',{title:v.title,planned:Number(v.planned),modules:[stBuild('finances')]});
  }else if(op==='template'){
   ok=await stSend(op,{title:v.title,modules:rows,texts:v.texts?project().documents?.filter(a=>rows.some(r=>r.id===a.page&&paperTypes.has(r.type))):[]});
  }else if(op!=='quick'){
   const fields={...v,id,ids:d.getAll('ids')};
   if(op==='links')fields.itemId=id;
   if(op==='risk')fields.delay=Number(v.delay);
   if(['job','controller'].includes(op))fields.limit=Number(v.limit);
   if(op==='report'){fields.sources=d.getAll('sources');if(form.blockSource)fields.block=form.blockSource}
   if(op==='job'||op==='report'){
    fields.weekday=Number(v.weekday);
    [fields.hour,fields.minute]=(v.clock||'09:00').split(':').map(Number);
    delete fields.clock;
   }
   ok=['requirement','job','report'].includes(op)&&id?await update({action:'studio',op,...fields},Number(form.dataset.revision||current.revision),false):await stSend(op,fields);
   if(ok&&op==='risk'){studioTab='';studioPick=items().find(i=>i.id===fields.itemId)?.risks?.at(-1)?.id||''}
   if(ok&&op==='requirement'){studioTab='';studioPick=id||stReq().at(-1).id}
   if(ok&&!form.blockSource&&['job','report'].includes(op))setAgentTab('jobs');
  }
  if(ok){dropLocal(recoveryKey(form));if(!id&&(op==='report'||op==='job')){const chat=app.querySelector('#bot-form');if(chat&&form.draftPrompt&&chat.elements.question.value.trim()===form.draftPrompt){dropLocal(recoveryKey(chat));chat.elements.question.value='';bot.draft=''}}stClose();if(next)stGo(next);else stRefresh();notify(!id&&['job','report'].includes(op)?(v.period==='manual'?'Job gestartet.':'Job aktiviert.'):'Gespeichert.','success')}
  else if(form.closest('#st-popup')){let err=form.querySelector('[role=alert]');if(!err){err=document.createElement('p');err.role='alert';form.append(err)}err.textContent=toast.textContent}
 }finally{if(submit)submit.disabled=false}
},true);

function markRisk(el){
 el.classList.add('st-risk');
 el.insertAdjacentHTML('beforeend','<span class="risk-mark" title="Offenes Risiko">'+icon('alert')+'</span>');
}
function projectPage() {
  const m=stActive();
  if(m&&paperTypes.has(m.type)){
    const preview=previewModule===m.id&&!pageViews(m).includes('native');
    const native=preview||pageViews(m).includes('native');
    const page='<div class="project-layout">'+sidebar(true)+'<main class="project-main st-main nb-notebook">';
    const nativePage=()=>{
      if(m.type==='Dashboard')return '<div class="dashboard-view">'+projectDashboard()+'</div>';
      if(m.type==='summary')return stSummary();
      if(['requirements','risks'].includes(m.type))return stRegister(m.type==='risks');
      if(m.type==='stakeholders')return stPeople();
      return sectionContent(m.type);
    };
    if(preview)return page+'<div class="nb-transient"><small>Vorschau</small>'+stBtn('go','Zur Seite',m.id)+(stEdit()?stBtn('dropView',icon('plus-lg')+' Block auf Seite behalten','native'):'')+'</div><div class="nb-native" data-paper-id="native" data-paper-block="native">'+sectionTabs()+nativePage()+'</div></main></div>';
    return page+stDocument(native?'<div class="nb-native" data-paper-id="native" data-paper-block="native">'+sectionTabs()+nativePage()+'</div>':'')+'</main></div>';
  }
  const special={desk:stDesktop,charter:stDocument,notes:stDocument,requirements:()=>stRegister(false),risks:()=>stRegister(true),stakeholders:stPeople,summary:stSummary};
  if(Object.hasOwn(special,section))return '<div class="project-layout">'+sidebar(true)+'<main class="project-main st-main">'+special[section]()+'</main></div>';


  const isCanvas=view==='Canvas';
  if(section==='workflows')return '<div class="project-layout">'+sidebar(true)+flowWorkspace()+'</div>';
  if(section==='org-builder')return '<div class="project-layout">'+sidebar(true)+'<main class="project-main org-full" aria-label="Organigramme">'+orgMarkup()+'</main></div>';
  if(section==='bot'||section==='notifications')return '<div class="project-layout">'+sidebar(true)+(section==='bot'?agentPage():notificationInbox())+'</div>';
  if(section==='chat')return '<div class="project-layout">'+sidebar(true)+'<main class="project-main chat-panel" aria-label="Projektchat">'+chatContent()+'</main></div>';
  if(section!=='project')return '<div class="project-layout">'+sidebar(true)+'<main class="project-main section-page">'+sectionContent(section)+'</main></div>';
  const content=isCanvas?canvas()+tools()+canvasBacklogMarkup():
    '<div class="alternate'+(view==='Gantt'?' gantt-view':view==='Dashboard'?' dashboard-view':'')+'">'+
      ({Dashboard:projectDashboard,Liste:listView,Kanban:kanban,Gantt:gantt,Backlog:project().method==='agile'?scrumBacklogView:classicBacklog}[view])()+'</div>'+
    (view==='Gantt'?ganttTools():'');
  return '<div class="project-layout'+(isCanvas?' canvas-layout':'')+'">'+sidebar(true)+
    '<main class="project-main'+(isCanvas?'':' project-main-alternate')+(view==='Dashboard'?' project-main-dashboard':'')+'">'+content+'</main></div>';
}
function render() {
  closeBlockTools();closePaperMenu();finishVisit();
  if(bot.actor!==actor)bot={actor};
  if(!companyCan(current.data,actor,'gridbot')){
    bot={actor};
    if(page==='bot')page='overview';
    if(section==='bot')section='project';
    if(settingsTab==='bot')settingsTab='users';
  }else if(bot.thread&&(!bot.thread.sources.every(id=>current.data.projects.some(p=>p.id===id))||
    bot.thread.messages.some(m=>m.skill==='budgetDraft'&&m.review&&!financeAllowed()&&!current.data.projects.some(p=>p.id===m.focus&&budgetLead(p)===actor))||
    !companyCan(current.data,actor,'botCapacity')&&bot.thread.messages.some(m=>m.role==='assistant'&&(!m.skill||m.skill==='capacity'))))bot={actor};
  const oldBot=app.querySelector('#bot-form');
  const draft=oldBot&&!oldBot.elements.question.disabled&&oldBot.dataset.owner===actor&&oldBot.dataset.context===(inBot()?bot.thread?.id||'new':'home')?[oldBot.elements.question.value,oldBot.elements.scope.value]:null;
  if(project()&&!projectViews(project()).includes(view))view='Dashboard';
  const companyChat=project()?section==='chat'||studioPanel==='chat':page==='chat';
  const previousChat=companyChat?chatScrollState(app):null;
  const broadcastScroll=app.querySelector('.dashboard-broadcast-feed')?.scrollTop;
  const dashboardScroll=view==='Dashboard'?app.querySelector('.dashboard-view')?.scrollTop:null;
  const backlogScroll=app.querySelector('.canvas-backlog-list')?.scrollTop||0;
  const previousGantt=view==='Gantt'?app.querySelector('.gantt-scroll'):null;
  const ganttScroll=previousGantt?[previousGantt.scrollLeft,previousGantt.scrollTop]:null;
  const previousContent=app.querySelector('.company-content');
  const contentScroll=previousContent?.dataset.page===page?previousContent.scrollTop:0;
  const navScroll=app.querySelector('.company-nav-scroll,.rail-links')?.scrollTop||0;
  const previousRail=app.querySelector('.st-rail');
  const previousSelection=previousRail?.querySelector('.st-versions .active,.rail-links>.active>.st-link')?.dataset.key;
  app.classList.toggle('company-mode',!project());
  app.classList.toggle('company-chat-mode',companyChat&&!project());
  app.classList.toggle('company-org-mode',!project()&&page==='organizations');
  const previousFlow=app.querySelector('.flow-host');
  if(!inWorkflows())flowMode='view';
  if(studioActor!==actor){studioActor=actor;studioPanel='';studioFilter=stPref('filter',{})}
  if((!project()||section===studioPanel)&&['files','chat'].includes(studioPanel))studioPanel='';
  if(studioPanel==='inbox')studioPanel='';
  if(['agents','jobs','control'].includes(studioPanel)&&agentPageOpen())studioPanel='';
  app.classList.toggle('st-compact',project()?sideCollapsed:companyCollapsed());
  app.innerHTML = header()+(project()?projectPage():'<div class="company-layout">'+sidebar(false)+companyPage()+'</div>')+stDrawer()+watchMarkup();
  initBrief();journeyFocus();
  if(project()){
    for(const node of app.querySelectorAll('#canvas [data-node]')){
      const i=items().find(i=>i.id===node.dataset.node);
      if(!i)continue;
      node.classList.toggle('st-faded',!stMatch(i)&&!(i.type==='work_package'&&[...node.querySelectorAll('[data-embedded-task]')].some(x=>stMatch(items().find(t=>t.id===x.dataset.embeddedTask)))));
      for(const child of node.querySelectorAll('[data-embedded-task]'))child.classList.toggle('st-faded',!stMatch(items().find(t=>t.id===child.dataset.embeddedTask)));
      if(i.risks?.some(r=>!r.resolved))markRisk(node);
      for(const row of node.querySelectorAll('[data-embedded-task]'))if(items().find(t=>t.id===row.dataset.embeddedTask)?.risks?.some(r=>!r.resolved))markRisk(row);
    }
    const warnings=(project().controlJobs||[]).filter(j=>stJobStatus(j).startsWith('Schwelle'));
    if(warnings.length&&stModules().some(m=>m.type==='finances')&&companyCan(current.data,actor,'gridbot'))app.querySelector('.st-crumb')?.insertAdjacentHTML('beforeend',stBtn('jobs',icon('alert')+' Budget', '', 'st-warn',stJobStatus(warnings[0])));
  }
  if(app.querySelector('#calc-editor'))previewCalc(app.querySelector('#calc-editor'));
  app.querySelector('[data-calc=filter]')?.setAttribute('aria-pressed','true');
  offerDrafts(app);
  paintRecents();paintNotices();
  app.querySelector('.section-tabs [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  const newBot=app.querySelector('#bot-form');
  if(newBot){
    newBot.dataset.owner=actor;
    newBot.dataset.context=inBot()?bot.thread?.id||'new':'home';
    if(draft&&!bot.waiting&&!bot.error){newBot.elements.question.value=draft[0];newBot.elements.scope.value=draft[1];setBotContext(newBot,draft[1]);}
    const log=app.querySelector('.bot-log');
    if(log){
      const last=log.querySelector('article:last-child');
      log.scrollTop=last&&last.offsetHeight>log.clientHeight?last.offsetTop-12:log.scrollHeight;
    }
  }
  if(inWorkflows())mountFlow(previousFlow);
  if(project()&&section==='workflows')paintWorkflowPreview();
  if(project()&&section==='org-builder')paintOrgCamera(app.querySelector('.org-viewport'));
  const broadcastFeed=app.querySelector('.dashboard-broadcast-feed');
  if(broadcastFeed&&broadcastScroll!=null)broadcastFeed.scrollTop=broadcastScroll;
  if(dashboardScroll!=null&&app.querySelector('.dashboard-view'))app.querySelector('.dashboard-view').scrollTop=dashboardScroll;
  if(backlogScroll&&app.querySelector('.canvas-backlog-list'))app.querySelector('.canvas-backlog-list').scrollTop=backlogScroll;
  if(ganttScroll)app.querySelector('.gantt-scroll')?.scrollTo(...ganttScroll);
  paintGanttLinkMode();
  const content=app.querySelector('.company-content');
  if(content){content.dataset.page=page;content.scrollTop=contentScroll;}
  const nav=app.querySelector('.company-nav-scroll,.rail-links');
  if(nav)nav.scrollTop=navScroll;
  if(nav&&project()&&!sideCollapsed){
    const selected=nav.querySelector('.st-versions .active,.rail-links>.active>.st-link');
    if(selected&&(!previousRail||previousRail.classList.contains('compact')||previousSelection!==selected.dataset.key)){
      const rect=selected.getBoundingClientRect(),box=nav.getBoundingClientRect();
      if(rect.bottom>box.bottom)nav.scrollTop+=rect.bottom-box.bottom+4;
      else if(rect.top<box.top)nav.scrollTop-=box.top-rect.top+4;
    }
  }
  if(companyChat){restoreChatScroll(app,previousChat);refreshDirect();}
  if(!project()&&page==='organizations')paintOrgCamera(app.querySelector('.org-viewport'));
  const emptyOrg=app.querySelector('.jp-begin');
  if(emptyOrg)typeOrg(emptyOrg.closest('.org-viewport'));
  paintCamera();
  if(!project()&&page==='workflows'&&!dialog.open)paintWorkflowPreview();
  positionMenu();
  syncMenuBackground();
  const viewport=document.querySelector('#canvas');
  if(viewport){
    measureCards(viewport);
    document.fonts.ready.then(()=>{if(viewport.isConnected)measureCards(viewport);});
  }
}
function positionMenu() {
  if(!dialog.classList.contains('menu-dialog'))return;
  const sidebar=document.querySelector('.project-layout .sidebar');
  const edge=sidebar?.getBoundingClientRect().right||0;
  dialog.style.setProperty('--menu-sidebar-edge',Math.ceil(edge)+'px');
}
window.addEventListener('resize',positionMenu);
function showModal(title, content, wide=false, itemHeading='') {
  closePaperMenu();
  finishVisit();
  clearFilePreview();
  const menu=['workflow-picker','workflow-new','stakeholders','project-budget'].includes(modal?.kind);
  if(dialog.open && menu===dialog.matches(':modal'))dialog.close();
  dialog.className=modal?.kind==='workflow-editor'?'workflow-builder-dialog':modal?.kind==='tutorial-item'?'wide tutorial-dialog':modal?.kind==='item'?'wide item-dialog':
    menu?'wide menu-dialog':
    modal?.kind==='new-item'?'create-dialog':modal?.kind==='project-setup'?'project-setup-dialog':wide?'wide':'';
  dialog.innerHTML='<header class="dialog-head'+(itemHeading?' item-dialog-head':'')+'"><h2 id="modal-title"'+(itemHeading?' class="sr-only"':'')+'>'+e(title)+'</h2>'+itemHeading+b(icon('closeX'),'close','aria-label="Schließen"','icon-button')+'</header><p class="dialog-toast" role="status" hidden></p>'+content;
  positionMenu();
  if (!dialog.open) {
    if(menu)dialog.show();
    else dialog.showModal();
  }else if(menu){
    dialog.querySelector('.dialog-head button').focus();
  }
  syncMenuBackground();
  queueMicrotask(()=>{if(dialog.open)offerDrafts(dialog)});
  paintOrgCamera(dialog.querySelector('.org-viewport'));
  if(dialog.querySelector('.workflow-preview-window')){
    paintWorkflowPreview();
    const viewport=dialog.querySelector('.workflow-preview-window');
    document.fonts.ready.then(()=>{if(viewport.isConnected)paintWorkflowPreview(Number(viewport.dataset.zoom));});
  }
}
function itemTypesForCreation(kanbanStatus){
  const types=workItemTypes(project().method);
  if(kanbanStatus&&project().method==='agile'){
    return types.filter(type=>kanbanScrumLevel==='tasks'?type==='task':['user_story','spike','increment'].includes(type));
  }
  return types.filter(type=>type!=='approval'||!kanbanStatus||kanbanStatus==='todo');
}
function createItemDialog(defaultType,parentId=null,fromGantt=false,kanbanStatus=null,fromCanvasBacklog=false) {
  modal={kind:'new-item',parentId,fromGantt,kanbanStatus,fromCanvasBacklog,kanbanSprint:kanbanStatus&&items().some(item=>item.type==='sprint'&&item.id===kanbanSprintFilter)?kanbanSprintFilter:'',fromBacklog:view==='Backlog'&&!dialog.open};
  const structure=project().method==='agile'&&scrumStructure.includes(defaultType);
  const types=structure?[defaultType]:fromCanvasBacklog?canvasBacklogTypes:parentId?['task']:itemTypesForCreation(kanbanStatus);
  const type=types.includes(defaultType)?defaultType:types[0];
  const title=modal.fromBacklog&&type==='user_story'?'User Story anlegen':structure?typeNames[type]+' anlegen':kanbanStatus?'Neues Item / '+statusNames[kanbanStatus]:types.length===1?typeNames[type]+' anlegen':'Neues Item';
  const sprintChild=['sprint_goal','sprint_backlog'].includes(type);
  const sprints=availableStructureSprints(project(),type);
  showModal(title,'<form id="new-item-form" class="create-fields">'+
    '<label '+(types.length===1?'hidden':'')+'>Typ<select name="type">'+types.map(k=>'<option value="'+k+'" '+(type===k?'selected':'')+'>'+e(typeNames[k])+'</option>').join('')+'</select></label>'+
    '<label class="create-name">Titel<input name="title" placeholder="Titel eingeben" maxlength="180" required autofocus value="'+e(fromCanvasBacklog?canvasBacklogTitle:'')+'"></label>'+
    (types.includes('sprint')?'<label id="create-goal">Sprint-Ziel<input name="sprintGoalTitle" maxlength="180" placeholder="Optional"></label>':'')+
    (sprintChild?'<label>Sprint<select name="structureParent"><option value="">Später zuordnen</option>'+sprints.map(a=>'<option value="'+e(a.id)+'" '+(scrumSprint===a.id?'selected':'')+'>'+e(a.title)+'</option>').join('')+'</select></label>':'')+
    '<div class="create-pair"><label><span id="new-item-person-label">Zuständig</span><select name="person"><option value="">Auswählen</option>'+projectPeople(current.data,project()).map(person=>'<option value="'+e(person.id)+'">'+e(person.name)+'</option>').join('')+'</select></label>'+
    (fromGantt||types.includes('sprint')?'<label id="new-item-start">Startdatum<input type="date" name="startsOn"></label>':'')+
    '<label id="new-item-date">Fällig<input type="date" name="dueOn"></label></div>'+
    '<div class="create-actions">'+b('Abbrechen','close','','text-button')+'<button class="button primary">Anlegen</button></div></form>');
  paintItemPreview();
  const person=dialog.querySelector('#new-item-form [name=person]');
  if(studioFilter.user==='me'&&type!=='approval'&&[...person.options].some(o=>o.value===actor))person.value=actor;
}
function paintItemPreview() {
  const form=document.querySelector('#new-item-form');
  const type=form.elements.type.value;
  const responsible=['work_package','approval','deliverable','milestone'].includes(type);
  document.querySelector('#new-item-person-label').textContent=type==='approval'?'Freigabe durch':responsible?'Verantwortlich':'Bearbeiter';
  form.elements.person.required=type==='approval';
  const goal=form.querySelector('#create-goal');
  if(goal){goal.hidden=type!=='sprint';form.elements.sprintGoalTitle.disabled=goal.hidden}
  const date=document.querySelector('#new-item-date');
  date.hidden=type==='approval';
  form.elements.dueOn.disabled=date.hidden;
  date.firstChild.textContent=type==='milestone'?'Meilenstein-Datum':type==='sprint'?'Enddatum':'Fällig';
  const start=document.querySelector('#new-item-start');
  if(start){
    start.hidden=type==='approval'||type==='milestone'||(!modal.fromGantt&&type!=='sprint');
    form.elements.startsOn.disabled=start.hidden;
  }
}
function checklistRow(check, editable) {
  return '<div class="checklist-row"><label class="checklist-entry"><input type="checkbox" '+(check.done?'checked ':'')+
    (editable?'':'disabled')+' aria-label="Als erledigt markieren"><input type="text" class="checklist-title" value="'+e(check.title)+'" maxlength="220" '+
    (editable?'':'readonly')+' aria-label="Checklistenpunkt" placeholder="Checklistenpunkt"></label>'+
    (editable?b(icon('closeX'),'check-remove','aria-label="Checklistenpunkt entfernen"','icon-button'):'')+'</div>';
}
function syncMenuBackground() {
  const menuOpen=dialog.open&&dialog.classList.contains('menu-dialog');
  app.querySelectorAll('.topbar,.project-main').forEach(element=>{element.inert=menuOpen;});
}
function closeModal() {
  clearFilePreview();
  session=null;
  modal=null;
  if(dialog.open)dialog.close();
  syncMenuBackground();
  if(!project()&&page==='workflows')paintWorkflowPreview();
}
function approvalHistory(item) {
  const versions=Map.groupBy(item.approval.history||[],entry=>entry.version||1);
  const descriptions={review_requested:'Eingereicht',approved:'Freigegeben',changes_requested:'Nacharbeit angefordert'};
  return '<section class="approval-history"><h4>Versionshistorie</h4>'+
    ([...versions].reverse().map(([version,entries])=>'<details'+(version===(item.approval.version||1)?' open':'')+'><summary>Version '+version+'</summary><ol>'+
      [...entries].reverse().map(entry=>{
        const file=entry.assetTitle||current.data.assets.find(asset=>asset.id===entry.assetId)?.title;
        return '<li><strong>'+e(descriptions[entry.decision]||entry.decision)+'</strong> <small>'+entityLink(entry.byName||name(entry.by),{personId:entry.by})+
          (entry.at?' / '+e(formatDate(entry.at))+' '+e(time(entry.at)):'')+(entry.stageLabel?' / '+e(entry.stageLabel):entry.stage?' / Stufe '+e(entry.stage):'')+'</small>'+
          (file?'<p>Datei: '+e(file)+(entry.assetVersion?' / Version '+e(entry.assetVersion):'')+
            (current.data.assets.some(asset=>asset.id===entry.assetId&&asset.provider==='upload')?' '+b('Herunterladen','download-project-file','data-id="'+e(entry.assetId)+'"','text-button'):'')+'</p>':'')+(entry.note?'<p>'+linkedText(entry.note)+'</p>':'')+'</li>';
      }).join('')+'</ol></details>').join('')||'<p class="muted">Noch keine Entscheidungen erfasst.</p>')+'</section>';
}
function doneTemplateLibrary() {
  const editable=companyCan(current.data,actor,'workflows');
  return '<section class="detail-block"><h3>Definition of Done</h3>'+
    definitionOfDoneTemplates(current.data).map(template=>'<div class="button-row"><strong>'+e(template.name)+'</strong><span>Version '+template.version+'</span>'+
      (editable?b('Bearbeiten','done-template-edit','data-id="'+e(template.id)+'"','button'):'')+'</div>').join('')+
    (editable?b(bootstrapIcon('plus-lg')+' Definition of Done','done-template-edit','','button'):'')+'</section>';
}
function doneTemplateEditor(id) {
  const template=definitionOfDoneTemplates(current.data).find(entry=>entry.id===id);
  modal={kind:'done-template-editor',id};
  showModal(template?'Definition of Done bearbeiten':'Definition of Done anlegen',
    '<form class="panel-body" id="done-template-form"><label>Name<input name="name" required maxlength="100" value="'+e(template?.name||'')+'"></label>'+
    '<label>Prüfpunkte, einer pro Zeile<textarea name="criteria" rows="8" required>'+e(template?.criteria.join('\n')||'')+'</textarea></label>'+
    '<button class="button primary">Vorlage speichern</button></form>');
}
function incrementDoneTemplate(item,editable) {
  const linked=item.doneTemplate;
  return '<section class="detail-block"><h3>Definition of Done</h3>'+
    (linked?'<p><strong>'+e(linked.name)+'</strong> / Version '+e(linked.version)+'</p>':'<p class="muted">Keine Vorlage zugeordnet.</p>')+
    (editable?'<form id="done-template-apply"><label>Vorlage und Version<select name="templateId" required><option value="">Vorlage auswählen</option>'+
      definitionOfDoneTemplates(current.data).map(template=>'<option value="'+e(template.id)+'">'+e(template.name)+' / Version '+template.version+'</option>').join('')+
      '</select></label><button class="button">Vorlage übernehmen</button></form>':'')+'</section>';
}
function approvalBody(i) {
  const approval=i.approval;
  const steps=approvalSteps(current.data,i);
  const workflow=workflowsFor(current.data).find(flow=>flow.id===approvalWorkflow(i));
  const asset=current.data.assets.find(a=>a.id===approval.assetId);
  const charter=i.type==='charter';
  const predecessors=new Set(project().links.filter(link=>link.target===i.id&&link.type==='blocks').map(link=>link.source));
  const blockers=items().filter(item=>predecessors.has(item.id)&&item.status!=='done');
  const related=(title,ids)=>'<div><dt>'+title+'</dt><dd>'+(items().filter(entry=>ids.includes(entry.id)).map(entry=>
    b(e(entry.title),'item','data-id="'+e(entry.id)+'"','text-button')).join(' ')||'—')+'</dd></div>';
  const outgoing=project().links.filter(link=>link.source===i.id&&link.type==='blocks').map(link=>link.target);
  const canResubmit=[i,...items().filter(entry=>predecessors.has(entry.id)||entry.id===i.gatedItemId)].some(entry=>
    actor==='lea'||[entry.assignee,entry.responsible,entry.projectLead].includes(actor));
  const resubmit=approval.decision==='changes_requested'&&canResubmit?'<form id="approval-resubmit-form">'+
    (charter?'':'<label>Dateiversion<select name="assetId"><option value="">'+(asset?'Aktuelle Version behalten':'Ohne Datei')+'</option>'+
      current.data.assets.filter(entry=>entry.projectId===projectId).map(entry=>'<option value="'+e(entry.id)+'">'+e(entry.title)+'</option>').join('')+'</select></label>')+
    '<button class="button primary">Nacharbeit erneut einreichen</button></form>':'';
  const approver=activeApprovalStep(current.data,i)?.personId;
  const approved=approval.decision==='approved';
  const changes=approval.decision==='changes_requested';
  const latestDecision=[...(approval.history||[])].reverse().find(entry=>entry.decision==='approved'||entry.decision==='changes_requested');
  const decidedBy=latestDecision?.by||latestDecision?.actor||latestDecision?.actorId||approver||i.responsible;
  const decision=approved?'Freigegeben':changes?'Nacharbeit erforderlich':blockers.length?'Wartet auf Vorarbeit':'Zur Prüfung';
  const versionDecision=approved?(decidedBy?'Freigabe erteilt von '+name(decidedBy)+'.':'Die Freigabe wurde erteilt.'):
    changes?'Reiche die überarbeitete Fassung erneut ein.':blockers.length?'Diese Arbeit muss zuerst abgeschlossen sein.':
    approver?(approver===actor?'Die Entscheidung liegt bei dir.':'Die Entscheidung liegt bei '+name(approver)+'.'):'Es ist noch keine prüfende Person festgelegt.';
  const proof=asset?'<p class="approval-evidence"><strong>Datei</strong> '+b(e(asset.title),'item-approval-file','data-id="'+e(asset.id)+'"','text-button')+'</p>':
    approval.fileRequired?'<p class="warning">Für die Freigabe ist eine Datei erforderlich.</p>':'';
  const decisionForm=actor===approver&&approval.decision==='pending'?'<form id="approval-form"><label>Kommentar zur Entscheidung<textarea name="note" rows="2"></textarea></label><div class="button-row"><button type="submit" class="button" value="changes_requested">Nacharbeit anfordern</button><button type="submit" class="button primary" value="approved" '+(blockers.length?'disabled':'')+'>'+(charter?'Projektauftrag freigeben':'Freigeben')+'</button></div></form>':'';
  return '<section class="item-decision '+(approved?'item-decision-done':'item-decision-pending')+'">'+
    '<div class="planning-head"><h3>'+e(decision)+'</h3>'+
    (actor==='lea'&&!charter?b('Konfigurieren','approval-config','data-id="'+e(i.id)+'"','button'):'')+'</div>'+
    '<p>'+linkedText(versionDecision)+'</p>'+proof+
    (blockers.length?'<div class="item-related">'+blockers.map(item=>b(e(item.title),'item','data-id="'+e(item.id)+'"','text-button')).join('')+'</div>':'')+
    decisionForm+resubmit+
    '<details class="item-disclosure"><summary>Freigabeschritte und Verlauf</summary>'+
    (workflow?'<p>'+e(workflow.title)+'</p>':'')+
    (steps.length?'<ol class="approval-steps">'+steps.map((step,index)=>'<li'+(index===(approval.stageIndex||0)&&!approved?' aria-current="step"':'')+'>'+e(step.label)+' <small>'+personLink(step.personId)+'</small></li>').join('')+'</ol>':'')+
    (charter?'':'<dl>'+related('Quell-Items',[...predecessors])+related('Ziel-Items',[...outgoing,i.gatedItemId])+'</dl>')+
    approvalHistory(i)+'</details></section>';

}
function deliveryAction(r){
 const role=deliveryRole(project(),r.item,r,actor);
 const label=r.adoption?'Übernommen / Baseline '+r.adoption.version:role==='lead'?'Termine prüfen':role?'Verzug bestätigen':'';
 return label?stBtn('reviewDelivery',label,r.id,'delivery-action'):'';
}
function reviewDelivery(id){
 if(itemCoreSaving||dialog.querySelector('#item-form[data-dirty],[data-autobusy],[data-saving-record]'))return notify('Bitte zuerst die Änderungen am Item speichern.');
 const r=stRisk().find(r=>r.id===id);
 if(!r)return;
 const p=project(),revision=current.revision,role=deliveryRole(p,r.item,r,actor),receipt=r.adoption;
 if(!role&&!receipt)return notify('Diese Meldung ist nicht mehr offen.');
 const lead=role==='lead',initial=receipt||r.confirmed;
 const date=initial?.date||deliveryImpact(p,r.item,r).earliest||'';
 const fmt=d=>d?d.split('-').reverse().join('.'):'—';
 const range=(a,b)=>a&&a!==b?fmt(a)+' – '+fmt(b):fmt(b);
 stPop(receipt?'Terminänderung / Baseline '+receipt.version:lead?'Termine prüfen':'Lieferverzug bestätigen',
  '<div class="delivery-review"><div><strong>'+e(r.item.title)+'</strong><div>'+e(r.text)+'</div></div>'+
  (initial?'<small>'+e((receipt?'Übernommen':'Bestätigt')+' von '+name(initial.by)+' für den '+fmt(initial.date))+'</small>':'')+
  (receipt?'':'<label>Neuer Liefertermin <input type="date" value="'+e(date)+'"></label>')+
  '<div data-preview aria-live="polite"></div>'+
  (receipt?'':'<footer><small>'+(lead?(initial?'':'Damit bestätigst du den Verzug. ')+'Der bisherige Plan bleibt als Baseline erhalten.':'Die Projektleitung prüft die Termine. Der Plan bleibt unverändert.')+'</small>'+
   '<button type="button" class="st-btn st-solid" data-apply-delivery>'+(lead?'Termine übernehmen':'Verzug bestätigen')+'</button></footer>')+'</div>',true);
 const box=document.querySelector('#st-popup .delivery-review'),input=box.querySelector('input'),submit=box.querySelector('[data-apply-delivery]');
 const preview=box.querySelector('[data-preview]');
 function paint(){
  const proposal=receipt||deliveryRevision(p,r.item,input.value);
  if(submit)submit.disabled=!!proposal.error;
  if(proposal.error){preview.textContent=proposal.error;return}
  preview.innerHTML='<table><thead><tr><th>Vorgang</th><th>Bisher</th><th>Neu</th></tr></thead><tbody>'+
   proposal.changes.map(c=>'<tr><td>'+e(c.title)+'</td><td>'+e(range(c.start,c.end))+'</td><td>'+e(range(c.newStart,c.newEnd))+'</td></tr>').join('')+'</tbody></table>'+
   (proposal.manual.length?'<p>Unverändert, bitte manuell prüfen – '+e(proposal.manual.map(i=>i.title).join(', '))+'</p>':'')+
   (proposal.exceeds?'<p>Der neue Plan überschreitet das Projektende am '+e(fmt(p.deadline))+'. Das Projektende bleibt unverändert.</p>':'');
 }
 paint();
 if(receipt)return;
 input.oninput=paint;
 submit.onclick=async()=>{
  if(submit.disabled||projectId!==p.id)return;
  submit.disabled=input.disabled=true;
  const ok=await update({action:'studio',op:lead?'applyDelivery':'confirmDelivery',itemId:r.item.id,riskId:id,date:input.value},revision,false);
  if(!ok){
   preview.textContent=(dialog.open?dialog.querySelector('.dialog-toast'):toast).textContent;
   submit.textContent='Erneut prüfen';
   submit.disabled=false;
   submit.onclick=async()=>{stClose();await pull(true);if(projectId===p.id)reviewDelivery(id)};
   return;
  }
  if(box.isConnected)stClose();
  if(lead)scheduleBaselineVersion=stRisk().find(x=>x.id===id)?.adoption?.version;
  stRefresh();
  notify(lead?'Termine übernommen. Bisheriger Plan in Baseline '+scheduleBaselineVersion+'.':'Verzug bestätigt. Die Terminprüfung steht noch aus.','success');
 };
}

function deliveryLabel(impact,target){
 const {risk,due,earliest}=impact;
 const specific=target&&impact.targets.find(t=>t.item.id===target.id);
 const milestone=impact.targets.find(t=>t.forecast&&t.item.type==='milestone');
 const focus=specific||milestone;
 return [!risk.confirmed&&risk.delay?risk.delay+(risk.delay===1?' Tag':' Tage')+' Verzug':'',
  earliest?(risk.confirmed?'Lieferung bestätigt für ':risk.date?'Lieferung frühestens ':'Termin geschätzt ')+formatDate(earliest):'',
  !target&&due?'Plan '+formatDate(due):'',
  focus?.forecast?(specific?'Folgetermin frühestens ':focus.item.title+' frühestens ')+formatDate(focus.forecast):focus?.unknown?'Termin prüfen':''
 ].filter(Boolean).join(' / ');
}
function deliveryList(impact){
 const {targets}=impact;
 if(!targets.length)return '';
 return '<details class="delivery-path"><summary>'+targets.length+(targets.length===1?' Folgetermin':' Folgetermine')+' prüfen</summary>'+
  targets.map(({item,date,forecast,unknown})=>'<div class="flow-source">'+itemLink(item)+'<small>'+
   e([date?'Plan '+formatDate(date):'Kein Termin',forecast?'frühestens '+formatDate(forecast):unknown?'Dauer oder Termin offen':''].filter(Boolean).join(' / '))+'</small></div>').join('')+
  '<small>Schätzung je Meldung in Kalendertagen. Weitere Engpässe sind nicht eingerechnet. Der Plan bleibt unverändert.</small></details>';
}
function deliveryHint(item,plan,prior){
 const deliveries=[item,...prior].flatMap(source=>(source.risks||[]).filter(r=>!r.resolved&&(r.delay||r.date)).map(r=>{
  const impact=deliveryImpact(project(),source,r,plan);
  const own=source.id===item.id;
  return '<div class="delivery-note"><strong>'+icon('alert')+' Termin prüfen</strong>'+
    '<div>'+e(r.text)+'</div><small>'+e(deliveryLabel(impact,own?null:item))+'</small>'+
    (own?deliveryList(impact):'<div>Auslöser '+itemLink(source)+'</div>')+
    deliveryAction({...r,item:source})+stBtn('viewrisk','Risiko öffnen',r.id,'delivery-action')+'</div>';
 }));
 const receipt=item.risks?.findLast(r=>r.adoption);
 return deliveries.join('')+(receipt?deliveryAction({...receipt,item}):'');
}
function dependencyHint(item){
 if(item.status==='done')return '';
 const plan=openPlan(project()),prior=plan.upstream(item.id),next=plan.downstream(item.id);
 const notice=deliveryHint(item,plan,prior);
 if(!notice&&!prior.length&&!next.length&&!plan.missing.has(item.id)&&item.status!=='blocked')return '';
 const date=itemDueDate(item);
 const row=(entry,up)=>{
  const owner=activeApprovalStep(current.data,entry)?.personId||entry.assignee||entry.responsible||entry.projectLead;
  const due=itemDueDate(entry),conflict=date&&due&&(up?due>date:due<date);
  return '<div class="flow-source">'+b(e(entry.title),'item','data-id="'+e(entry.id)+'"','text-button')+
   '<small>'+e([owner?name(owner):'Nicht zugewiesen',due&&formatDate(due),conflict&&'Termin prüfen'].filter(Boolean).join(' / '))+'</small></div>';
 };
 const group=(entries,up)=>{
  if(!entries.length)return '';
  const count=(up?plan.before:plan.after).get(item.id).size;
  const lines=entries.map(i=>row(i,up));
  return '<div><strong>'+(up?'Wartet auf':'Davon abhängig')+'</strong>'+lines[0]+
   (lines.length>1?'<details><summary>'+ (lines.length-1)+' weitere</summary>'+lines.slice(1,count).join('')+
    (lines.length>count?'<small>Indirekt</small>'+lines.slice(count).join(''):'')+'</details>':'')+'</div>';
 };
 return '<section class="flow-hint" aria-label="Offene Abhängigkeiten">'+notice+
  (plan.missing.has(item.id)?'<strong>Erforderliche Freigabe fehlt</strong>':'')+
  (item.status==='blocked'&&!prior.length&&!plan.missing.has(item.id)?'<strong>Blockiert ohne offenen Vorgänger</strong>':'')+
  group(prior,true)+group(next,false)+(!demoPreview&&!project().closedAt&&!item.risks?.some(r=>!r.resolved)?stBtn('risk',icon('alert')+' Risiko melden',item.id,'delivery-action'):'')+'</section>';
}
function dependencyFields(item,editable) {
  const links=project().links;
  const incoming=links.filter(link=>link.target===item.id);
  const outgoing=links.filter(link=>link.source===item.id);
  const itemName=id=>{
    const entry=project().items.find(item=>item.id===id);
    return entry&&!entry.archivedAt?b(e(entry.title),'item','data-id="'+e(id)+'"','text-button'):e(entry?entry.title+' (archiviert)':'—');
  };
  const relationship={blocks:'Blockiert',contains:'Enthält',authorizes:'Beauftragt',contributes_to:'Trägt bei zu'};
  const group=(title,entries,endpoint)=>'<div><h4>'+title+'</h4>'+(entries.length?
    '<ul class="dependency-list">'+entries.map(link=>'<li>'+itemName(link[endpoint])+' <small>'+e(relationship[link.type]||link.type)+'</small></li>').join('')+'</ul>':
    '<p class="muted">Keine.</p>')+'</div>';
  return '<section class="detail-block"><h3>Projektlinie</h3><div class="dependency-directions item-dependency-track">'+
    group('Vorgänger und übergeordnete Items',incoming,'source')+group('Nachfolger und enthaltene Items',outgoing,'target')+'</div>'+
    (editable?'<details><summary>Blockierende Vorgänger bearbeiten</summary><label>Vorgänger<select name="dependencies" multiple size="4">'+items().filter(candidate=>candidate.id!==item.id).map(candidate=>
      '<option value="'+e(candidate.id)+'" '+(incoming.some(link=>link.source===candidate.id&&link.type==='blocks')?'selected':'')+'>'+e(candidate.title)+'</option>').join('')+'</select></label></details>':'')+'</section>';
}
function costsMarkup(item) {
  if(item.type==='budget'){
    const totals=projectBudget(project());
    return '<section class="detail-block"><h3>Projektbudget</h3><p class="muted">'+(budgetBase(project())?'Soll aus freigegebener Kalkulation V'+budgetBase(project()).number:'Soll aus direkten Item-Kosten')+' / Ist inklusive Buchungen.</p>'+
      '<div class="detail-fields">'+field('Soll',money(totals.target))+field('Ist',money(totals.actual))+'</div>'+
      (financeAllowed()&&!budgetBase(project())?'<form id="budget-plan-form"><label>Planwert in EUR<input type="number" step="0.01" min="0" name="planned" value="'+e(totals.planned??'')+'"></label><button class="button primary">Planwert speichern</button></form>':
      '<p>Plan '+(totals.planned==null?'—':money(totals.planned))+'</p>')+
      b('Kosten nach Item','panel','data-id="finances"','text-button')+'</section>';
  }
  const costs=itemBudget(item);
  const canActual=financeAllowed()||[item.assignee,item.responsible].includes(actor);
  return '<section class="detail-block"><h3>Budget und Kosten</h3>'+
    (canActual?'<form id="item-cost-form"><div class="two-fields"><label>Sollkosten in EUR<input type="number" name="target" min="0" step="0.01" value="'+e(costs.target)+'" '+(financeAllowed()?'':'disabled')+'></label>'+
      '<label>Istkosten in EUR<input type="number" name="actual" min="0" step="0.01" value="'+e(costs.actual)+'"></label></div><button class="button primary">Kosten speichern</button></form>':
      '<div class="detail-fields">'+field('Soll',money(costs.target))+field('Ist',money(costs.actual))+'</div>')+'</section>';
}
function ledgerRows(p=project()){
  return (current.data.bookings||[]).filter(row=>!p||row.projectId===p.id).reverse();
}
function ledgerTable(p=project(),timesOnly=false){
  const admin=financeAllowed();
  const rows=ledgerRows(p).filter(x=>!timesOnly||x.minutes);
  if(!rows.length)return '<p class="muted">Noch keine Buchungen.</p>';
  const columns=['Datum',...(!p?['Projekt']:[]),'Person','Kostenart','Zuordnung','Zeit',...(admin?['Kosten','Verrechenbar']:[]),''];
  return table(columns,rows.map(row=>{
    const source=current.data.projects.find(entry=>entry.id===row.projectId);
    const item=source?.items.find(i=>i.id===row.itemId);
    const kind=current.data.costTypes.find(t=>t.id===row.costTypeId);
    const action=(title,op)=>b(title,op,'data-id="'+e(row.id)+'"','text-button');
    return [formatDate(row.day),...(!p?[projectLink(row.projectId)]:[]),personLink(row.personId),e(kind?.title),
      (item?entityLink(item.title,{projectId:row.projectId,itemId:row.itemId}):'Projekt')+(row.note?'<br><small>'+e(row.note)+'</small>':''),
      row.minutes?hours(row.minutes)+(row.billable?' / extern':''):'—',
      ...(admin?[row.cost==null?'Unbewertet':money(row.cost/100),row.billable&&row.revenue!=null?money(row.revenue/100):'—']:[]),
      row.voidAt?'Storniert':!p||p.closedAt?'':(admin&&row.cost==null?action('Bewerten','booking_price')+' ':'')+action('Stornieren','booking_void')];
  }));
}
function calendarSuggestions(day){
  if(project().closedAt)return '';
  const proposals=calendarProposals(current.data,projectId,actor,day);
  if(!proposals.length)return '';
  return '<h3>Offene Kalenderzeit</h3><ul>'+proposals.map(x=>
    '<li><span>'+e(x.title)+'</span><button type="button" class="button" data-action="book-calendar" data-id="'+e(x.calendarId)+'" data-day="'+e(day)+'" data-minutes="'+x.minutes+'">'+x.minutes+' Min. buchen</button></li>'
  ).join('')+'</ul>';
}
function checkSeparateTime(command){
  if(!needsTimeCheck(current.data,actor,command.day,Boolean(command.calendarId)))return true;
  command.confirmSeparate=confirm('Für diesen Tag gibt es bereits '+(command.calendarId?'manuelle Zeitbuchungen':'Kalenderbuchungen')+'. Sind die '+command.minutes+' Minuten zusätzliche Zeit? Nur dann bestätigen.');
  return command.confirmSeparate;
}
document.addEventListener('change',event=>{
  if(event.target.id==='time-visible'){preferences.setItem('gridpm-time-'+actor+'-'+projectId,event.target.checked?'on':'off');render();return;}
  if(event.target.matches('#booking-time [name=day]'))document.getElementById('calendar-suggestions').innerHTML=calendarSuggestions(event.target.value);
});
function bookingForm(kind,selected=''){
  const time=kind==='time';
  if(project().closedAt)return '';
  const choices=items().filter(i=>time?['task','work_package'].includes(i.type):i.type!=='budget');
  const day=demoSession?current.data.asOf:berlinDateTime(new Date().toISOString()).slice(0,10);
  return (time&&!selected?'<div class="agenda" id="calendar-suggestions">'+calendarSuggestions(day)+'</div>':'')+'<form id="booking-'+(selected?'item':kind)+'" class="ledger-form">'+
    '<label>Datum<input required type="date" name="day" value="'+e(day)+'"></label>'+
    '<label>Kostenart<select name="costTypeId">'+current.data.costTypes.filter(t=>t.kind===kind).map(t=>'<option value="'+e(t.id)+'">'+e(t.title)+'</option>').join('')+'</select></label>'+
    '<label class="ledger-wide">Zuordnung<select name="itemId"><option value="">Gesamtes Projekt</option>'+choices.map(i=>'<option value="'+e(i.id)+'" '+(i.id===selected?'selected':'')+'>'+e(i.title)+'</option>').join('')+'</select></label>'+
    (time?'<label>Stunden<input name="hours" type="number" min="0" max="24" value="0" required></label><label>Minuten<input name="part" type="number" min="0" max="59" value="0" required></label>':
    '<label>Betrag in EUR<input name="amount" type="number" required min="0.01" step="0.01"></label>')+
    '<label class="ledger-wide">Tätigkeit oder Beschreibung<input name="note" maxlength="500" '+(time?'':'required')+'></label>'+
    (time?'<label class="check"><input type="checkbox" name="billable">Extern verrechenbar</label>':'')+
    '<button class="button primary">'+(time?'Meine Zeit buchen':'Kosten buchen')+'</button></form>';
}
function rateSettings(){
  const rates=current.data.hourlyRates||[];
  return '<h3>Stundensätze im Unternehmen</h3><p class="muted">Änderungen gelten für neue Buchungen. Bestehende Bewertungen bleiben erhalten.</p>'+
    table(['Person','Intern pro Stunde','Extern pro Stunde',''],current.data.people.map(person=>{
      const r=rates.find(rate=>rate.personId===person.id);
      const id='rate-'+e(person.id);
      const input=(key,label)=>'<input aria-label="'+label+' für '+e(person.name)+'" form="'+id+'" type="number" step="0.01" min="0" required name="'+key+'" value="'+(r?r[key]/100:'')+'" placeholder="EUR">';
      return [personLink(person.id),input('internal','Interner Kostensatz'),input('external','Externer Verrechnungssatz'),
        '<form id="'+id+'" data-rate="'+e(person.id)+'"><button class="button">Speichern</button></form>'];
    }));
}
function costBreakdown(){
  const active=ledgerRows().filter(x=>!x.voidAt);
  const sum=(rows,key)=>rows.reduce((n,x)=>n+(x[key]||0),0);
  const direct=project().items.reduce((n,i)=>n+Math.round(itemBudget(i).actual*100),0);
  const rows=current.data.costTypes.map(type=>{
    const entries=active.filter(x=>x.costTypeId===type.id);
    return [e(type.title),type.kind==='time'?hours(sum(entries,'minutes')):'—',money(sum(entries,'cost')/100),type.kind==='time'?money(sum(entries,'revenue')/100):'—'];
  });
  rows.push(['Direkte Item-Kosten','—',money(direct/100),'—']);
  return '<h3>Istkosten nach Kostenart</h3>'+table(['Kostenart','Zeit','Kosten','Verrechenbar'],rows)+
    '<div class="detail-fields">'+field('Istkosten',money(projectBudget(project()).actual))+field('Extern verrechenbar',money(sum(active,'revenue')/100))+
    field('Gebuchte Zeit',hours(sum(active,'minutes')))+'</div>';
}
function bookingWorkspace(){
  const admin=financeAllowed();
  const missing=project().unpricedMinutes;
  const warning=missing?'<p class="warning">'+hours(missing)+' ohne Bewertung. Die Istkosten sind unvollständig.</p>':'';
  if(subTab==='rates'&&admin)return rateSettings()+budgetSettings();
  if(subTab==='types'&&admin)return '<h3>Kostenart im Unternehmen anlegen</h3><form id="cost-type" class="ledger-form">'+
    '<label>Bezeichnung<input name="title" maxlength="60" required></label><label>Erfassung<select name="kind"><option value="time">Zeit</option><option value="expense">Betrag</option></select></label>'+
    '<button class="button primary">Kostenart anlegen</button></form>'+warning+costBreakdown();
  if(subTab==='bookings')return '<h3>Arbeitszeit für '+e(name(actor))+'</h3>'+bookingForm('time')+
    (admin&&!project().closedAt?'<h3>Weitere Kosten</h3>'+bookingForm('expense'):'')+warning+
    '<h3>'+(admin?'Projektbuchungen':'Meine Buchungen')+'</h3>'+ledgerTable();
  return warning+(admin?costBreakdown():field('Gebuchte Kosten',money((project().bookedCents||0)/100)));
}
let calcView=null;
const calcModes={internal:'Internes Projekt',hourly:'Abrechnung nach Aufwand',fixed:'Festpreis'};
const calcStates={draft:'Entwurf',pending:'In Prüfung',approved:'Freigegeben',replaced:'Abgelöst',rejected:'Abgelehnt'};
const calcDate=()=>demoSession?current.data.asOf:berlinDateTime(Date.now()).slice(0,10);
const calcSkills=()=>companyTags(current.data).filter(t=>t.kind==='competency');
const calcOptions=(values,selected)=>values.map(([id,label])=>`<option value="${e(id)}" ${id===selected?'selected':''}>${e(label)}</option>`).join('');
const euro=n=>money(n/100);
const calcBtn=(text,op,n='',cls='button')=>`<button type="button" class="${cls}" ${op==='remove'?'aria-label="Position entfernen"':''} data-calc="${op}" data-number="${n}">${text}</button>`;
function budgetSettings(){
  const data=current.data;
  const rates=[...(data.competencyRates||[])].sort((a,b)=>b.date.localeCompare(a.date));
  return `<section class="budget settings-card"><h2>Stundensätze je Kompetenz</h2>
    <form class="ledger-form" id="skill-rate" data-budget-action="competency_rate">
    <label class="ledger-wide">Kompetenz<select name="skill">${calcOptions(calcSkills().map(t=>[t.id,t.name]))}</select></label>
    <label>Gültig ab<input name="date" type="date" required value="${calcDate()}"></label>
    <label>Intern €/h<input type="number" step=".01" min="0" name="internal" required></label>
    <label>Extern €/h<input type="number" step=".01" min="0" name="external" required></label>
    <button class="button primary">Satz speichern</button></form>
    ${rates.length?table(['Kompetenz','Gültig ab','Intern / h','Extern / h',''],rates.map((r,i)=>[e(calcSkills().find(t=>t.id===r.id)?.name||r.id),new Date(r.date).toLocaleDateString('de-DE'),euro(r.internal),euro(r.external),calcBtn('Bearbeiten','rate',i)])):''}
    <h2>Budgetfreigabe</h2>
    <form id="budget-policy" class="ledger-form" data-budget-action="budget_policy">
    <label class="ledger-wide">Freigabereihenfolge<select name="flow">${calcOptions([['','Nur Projektleitung'],...workflowsFor(data).map(w=>[w.id,'Projektleitung → '+w.title])],data.budgetFlow)}</select></label>
    <button class="button">Regel speichern</button></form></section>`;
}
function calcRow(kind,line={}){
  const skill=kind==='skill';
  const choices=skill?calcSkills():current.data.costTypes.filter(t=>t.kind==='expense');
  const input=(key,label,value)=>`<label>${label}<input type="number" name="${key}" min="${key==='quantity'?'0.1':'0'}" step="${key==='quantity'?'0.1':'0.01'}" required value="${value}"></label>`;
  return `<div class="calc-row" data-kind="${kind}">
    <label class="calc-grow">${skill?'Kompetenz':'Kostenart'}<select name="ref" required>${calcOptions(choices.map(t=>[t.id,t.name||t.title]),line.id)}</select></label>
    ${skill?'':`<label class="calc-grow">Beschreibung<input name="description" required maxlength="200" value="${e(line.title||'')}"></label>`}
    ${input('quantity',skill?'Stunden':'Menge',(line.quantity??100)/100)}
    ${skill?'<span data-rates></span>':input('cost','Kosten / Stück',(line.cost||0)/100)+'<div data-hourly>'+input('sale','Verkauf / Stück',(line.sale||0)/100)+'</div>'}
    <strong data-subtotal></strong>${calcBtn(icon('closeX'),'remove','','calc-remove')}</div>`;
}
function calcPayload(form){
  const {mode,date,comment,reserve,fixed}=Object.fromEntries(new FormData(form));
  const lines=Array.from(form.querySelectorAll('.calc-row'),row=>{
    const value=key=>row.querySelector('[name="'+key+'"]')?.value;
    return {kind:row.dataset.kind,id:value('ref'),quantity:value('quantity'),cost:value('cost'),sale:value('sale'),title:value('description')};
  });
  return {mode,date,comment,reserve,fixed,lines,number:Number(form.dataset.number)};
}
function calcSummary(t,mode){
  const margin=t.sales?' / '+(100*t.margin/t.sales).toLocaleString('de-DE',{maximumFractionDigits:1})+' %':'';
  return '<div class="calc-summary">'+[['Kosten',t.costs],['Reserve',t.buffer],['Budget',t.total],...(mode==='internal'?[]:[['Umsatz',t.sales],['Deckungsbeitrag'+margin,t.margin]])]
    .map(([label,n])=>'<span>'+label+'<strong>'+euro(n)+'</strong></span>').join('')+'</div>';
}
function previewCalc(form){
  const {lines,mode,date,reserve,fixed}=calcPayload(form);
  const cents=v=>Math.round(Number(v||0)*100);
  form.querySelectorAll('[data-hourly]').forEach(x=>{x.hidden=mode!=='hourly';x.querySelector('input').disabled=x.hidden;});
  form.elements.fixed.disabled=mode!=='fixed';
  form.elements.fixed.closest('label').hidden=mode!=='fixed';
  let missing=false;
  form.querySelectorAll('.calc-row').forEach((row,i)=>{
    const l=lines[i],rate=competencyRate(current.data,l.id,date);
    const skill=l.kind==='skill';
    l.quantity=cents(l.quantity);
    l.cost=skill?rate?.internal:cents(l.cost);
    l.sale=skill?rate?.external:cents(l.sale);
    if(skill)row.querySelector('[data-rates]').textContent=rate?euro(l.cost)+' / h'+(mode==='hourly'?' / extern '+euro(l.sale):''):'Satz fehlt';
    if(l.cost==null)missing=true;
    row.querySelector('[data-subtotal]').textContent=l.cost==null?'—':euro(Math.round(l.cost*l.quantity/100));
  });
  form.querySelector('output').innerHTML=missing?'Bitte fehlende Sätze unter Einstellungen → Finanzen hinterlegen.':calcSummary(estimateTotals(lines,mode,cents(reserve),cents(fixed)),mode);
  form.querySelector('[type=submit]').disabled=missing||!lines.length;
}
function estimatePreview(form){
  const {rows,gaps}=estimatedSkills(current.data,project());
  const {date,lines}=calcPayload(form);
  const choices=rows.map(r=>{
    const existing=lines.filter(l=>l.kind==='skill'&&l.id===r.id);
    const rate=competencyRate(current.data,r.id,date);
    const blocked=r.quantity<10||r.quantity>10000000;
    const input='<input type="checkbox" data-estimate="'+e(r.id)+'" aria-label="'+e(r.title)+' übernehmen" '+
      (blocked?'disabled':existing.length?'':'checked')+'>';
    const sources=r.entries.map(({item,minutes})=>'<p>'+e(item.title)+(item.type==='work_package'?' (Paketrest)':'')+' / '+hours(minutes)+'</p>').join('');
    return [input,'<details><summary>'+e(r.title)+'</summary>'+sources+'</details>',
      existing.length?existing.map(l=>hours(Number(l.quantity)*60)).join(' + '):'—',
      blocked?'Außerhalb 0,1–100.000 h':hours(r.quantity*0.6),
      !rate?'Satz fehlt':euro(Math.round(rate.internal*r.quantity/100))];
  });
  const skipped=gaps.map(g=>'<p>'+e(g.item.title)+' / '+e(g.reason)+'</p>').join('');
  return '<div class="estimate-review"><strong>Aufwandsschätzungen nach Kompetenz</strong>'+
    '<p>Teilaufgaben zählen zuerst. Vom Arbeitspaket bleibt der nicht zugeteilte Anteil. Die Summe je Kompetenz wird auf 0,1 h gerundet.</p>'+
    (choices.length?table(['Auswahl','Kompetenz','Im Entwurf','Geschätzt','Interne Kosten'],choices)+
      '<p>Ausgewählte Kompetenzen ersetzen alle bisherigen Zeilen derselben Kompetenz. Weitere Kosten bleiben erhalten.</p>':
      '<p>Keine eindeutig zugeordneten Schätzungen vorhanden.</p>')+
    (skipped?'<details><summary>Zu prüfen ('+gaps.length+')</summary>'+skipped+'</details>':'')+
    '<div class="button-row">'+calcBtn('Schließen','estimate-close')+(choices.length?calcBtn('Auswahl übernehmen','estimate-apply','','button primary'):'')+'</div></div>';
}
function handleEstimate(form,op){
  const panel=form.querySelector('[data-estimates]');
  if(op==='estimate'){
    panel.innerHTML=estimatePreview(form);
    panel.hidden=false;
    return;
  }
  if(op==='estimate-apply'){
    const selected=new Set([...panel.querySelectorAll('[data-estimate]:checked')].map(x=>x.dataset.estimate));
    if(!selected.size)return notify('Wähle mindestens eine Kompetenz aus.');
    const {rows}=estimatedSkills(current.data,project());
    const target=form.querySelector('[data-lines=skill]');
    for(const row of target.querySelectorAll('.calc-row')){
      if(selected.has(row.querySelector('[name=ref]').value))row.remove();
    }
    for(const r of rows)if(selected.has(r.id))target.insertAdjacentHTML('beforeend',calcRow('skill',r));
    form.dataset.dirty='true';
    previewCalc(form);
  }
  panel.hidden=true;
  panel.replaceChildren();
}

function calcEditor(versions){
  const last=versions.at(-1),v=last?.status==='draft'?last:budgetBase(project())||last;
  const number=last?.status==='draft'?last.number:versions.length+1;
  const group=(kind,title,label)=>`<div class="inbox-list"><div class="inbox-bulk"><strong>${title}</strong>
    ${kind==='skill'?calcBtn('Aus Schätzungen übernehmen','estimate'):''}${calcBtn(bootstrapIcon('plus-lg')+' '+label,kind)}</div>
    ${kind==='skill'?'<div data-estimates hidden></div>':''}
    <div data-lines="${kind}">${(v?.lines||[]).filter(l=>l.kind===kind).map(l=>calcRow(kind,l)).join('')}</div></div>`;
  return `<form id="calc-editor" class="budget" data-number="${last?.number||0}" data-budget-action="calc_save">
    <h3>Projektkalkulation / V${number}</h3>
    <div class="ledger-form"><label class="ledger-wide">Projektart<select name="mode">${calcOptions(Object.entries(calcModes),v?.mode)}</select></label>
    <label>Stichtag für Sätze<input name="date" type="date" required value="${v?.date||calcDate()}"></label>
    <label>Reserve in %<input type="number" name="reserve" min="0" max="100" step=".01" required value="${(v?.reserve||0)/100}"></label>
    <label>Festpreis in €<input name="fixed" type="number" min="0" step=".01" required value="${(v?.fixed||0)/100}"></label></div>
    ${group('skill','Personalaufwand','Kompetenz')}${group('expense','Weitere Kosten','Position')}
    <output aria-live="polite"></output>
    <label>${number>1?'Änderungsgrund (Pflichtfeld)':'Kommentar'}<textarea name="comment" rows="2" maxlength="2000" ${number>1?'required':''}>${e(last?.status==='draft'?last.comment:'')}</textarea></label>
    <div class="button-row">${calcBtn('Abbrechen','cancel')}<button type="submit" class="button primary">Entwurf speichern</button></div></form>`;
}

function budgetBanner(v){
  if(!v)return '';
  return `<div class="budget"><div class="inbox-clean">${icon('calculator')}<div><strong>Verbindliches Budget / V${v.number}</strong><p>${euro(v.totals.total)} / Rest nach Istkosten ${money(v.totals.total/100-projectBudget(project()).actual)}</p></div>${calcBtn('Versionen','history')}</div></div>`;
}
function versionDetail(v){
  if(!v.lines)return '<p>V'+v.number+' / '+calcStates[v.status]+' / '+euro(v.totals.total)+'</p>';
  const external=v.mode==='hourly';
  const step=v.steps?.[v.decisions.length];
  const stamp=at=>new Date(at).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'});
  return `<section class="budget"><div class="inbox-clean">${icon('calculator')}<div><strong>V${v.number} / ${calcStates[v.status]} / ${calcModes[v.mode]}</strong>
    <p>${personLink(v.author)} / ${stamp(v.updatedAt)} / Sätze vom ${e(v.date)}${v.base?' / Basis V'+v.base:''}</p>
    ${v.comment?'<p>'+e(v.comment)+'</p>':''}</div></div>
    ${table(['Position','Menge','Kosten / Einheit',...(external?['Extern / Einheit']:[]),'Kosten'],v.lines.map(l=>[
      e(l.title)+(l.category?' / '+e(l.category):''),(l.quantity/100).toLocaleString('de-DE')+(l.kind==='skill'?' h':''),euro(l.cost),...(external?[euro(l.sale)]:[]),euro(Math.round(l.cost*l.quantity/100))]))}
    ${calcSummary(v.totals,v.mode)}
    ${v.steps?'<h3>Freigabe</h3>'+table(['Prüfschritt','Verantwortlich','Entscheidung'],v.steps.map((s,i)=>{
      const d=v.decisions[i];
      return [e(s.label),personLink(s.personId),d?(d.decision==='approve'?'Freigegeben':'Abgelehnt')+' / '+stamp(d.at)+' '+e(d.reason):v.status==='rejected'?'Entfallen':'Offen'];
    })):''}
    ${v.status==='pending'&&step?.personId===actor&&!project().closedAt?'<div class="button-row">'+calcBtn('Ablehnen','reject',v.number)+calcBtn('Freigeben','approve',v.number,'button primary')+'</div>':''}</section>`;
}
function compareBudgets(a,b){
  const rows=[];
  const add=(title,x,y)=>rows.push([e(title),euro(x),euro(y),(y>x?'+':'')+euro(y-x)]);
  if(a.lines&&b.lines){
    const aggregate=v=>{
      const sums=new Map();
      for(const l of v.lines){
        const key=l.kind==='skill'?l.title:l.category+' / '+l.title;
        sums.set(key,(sums.get(key)||0)+Math.round(l.quantity*l.cost/100));
      }
      return sums;
    };
    const x=aggregate(a),y=aggregate(b);
    for(const key of new Set([...x.keys(),...y.keys()]))add(key,x.get(key)||0,y.get(key)||0);
    add('Reserve',a.totals.buffer,b.totals.buffer);
    if(a.mode!=='internal'&&b.mode!=='internal')add('Umsatz',a.totals.sales,b.totals.sales);
  }
  add('Gesamtbudget',a.totals.total,b.totals.total);
  return table(['Position','V'+a.number,'V'+b.number,'Differenz'],rows);
}
function comparisonPanel(versions,v){
  if(versions.length<2||!v)return '';
  const others=versions.filter(x=>x!==v);
  const a=others.find(x=>x.number===v.base)||others[0];
  return '<label class="calc-compare">V'+v.number+' vergleichen mit <select id="calc-compare" data-to="'+v.number+'">'+
    calcOptions(others.map(x=>[x.number,'V'+x.number+' / '+calcStates[x.status]]),a.number)+'</select></label>'+
    '<div id="calc-diff">'+compareBudgets(a,v)+'</div>';
}
document.addEventListener('change',ev=>{
  if(ev.target.matches('#calc-editor [name=quantity]')&&ev.target.valueAsNumber>0){
    ev.target.value=String(Math.round(ev.target.valueAsNumber*10)/10);
    previewCalc(ev.target.form);
  }
  if(ev.target.id!=='calc-compare')return;
  const get=n=>project().calculations.find(v=>v.number===Number(n));
  document.getElementById('calc-diff').innerHTML=compareBudgets(get(ev.target.value),get(ev.target.dataset.to));
});

function versionList(versions){
  if(!versions.length)return calculationPage(versions);
  const selected=versions.find(v=>v.number===calcView?.number&&calcView.project===projectId)||versions.at(-1);
  return `<section class="budget"><div class="inbox-controls"><nav>${['Alle','Freigegeben','In Prüfung'].map((l,i)=>calcBtn(l,'filter',i,'')).join('')}</nav>
    <label class="inbox-search">${icon('search')}<input type="search" placeholder="Version oder Kommentar suchen" aria-label="Version suchen" id="calc-search"></label></div>
    <div class="inbox-list"><div class="inbox-bulk"><strong>Budgethistorie</strong><span class="inbox-count">${versions.length}</span></div>
    ${versions.slice().reverse().map(v=>{
      const base=versions.find(x=>x.number===v.base);
      const diff=base?v.totals.total-base.totals.total:0;
      return `<button type="button" class="calc-version" data-state="${v.status}" data-calc="show" data-number="${v.number}" aria-pressed="${selected===v}">${icon('clock')}<span><strong>V${v.number} / ${calcStates[v.status]}</strong><small>${e(v.comment||'Projektkalkulation')}${v.author?' / '+e(name(v.author))+' / '+new Date(v.updatedAt).toLocaleDateString('de-DE'):''}</small></span><span>${euro(v.totals.total)}<small>${base?(diff>0?'+':'')+euro(diff)+' zu V'+base.number:''}</small></span></button>`;
    }).join('')}</div>
    ${selected?comparisonPanel(versions,selected)+versionDetail(selected):''}</section>`;
}
function calculationPage(versions){
  const v=versions.at(-1);
  const edit=!project().closedAt&&(financeAllowed()||budgetLead(project())===actor);
  if(edit&&calcView?.project===projectId&&calcView.edit&&v?.status!=='pending')return calcEditor(versions);
  if(!v)return edit?calcBtn(icon('calculator')+'<strong>Projektkalkulation anlegen</strong><span>Personalaufwand und weitere Projektkosten planen</span>','edit','','asset-drop'):'<p class="muted">Es liegt noch keine Projektkalkulation vor.</p>';
  const actions=v.status==='draft'?calcBtn('Bearbeiten','edit')+calcBtn('Zur Freigabe einreichen','submit',v.number,'button primary'):calcBtn(bootstrapIcon('plus-lg')+' Neue Version','edit');
  const flow=workflowsFor(current.data).find(w=>w.id===current.data.budgetFlow);
  const route=edit&&v.status==='draft'?'<p class="muted">Freigabe durch '+[budgetLead(project()),...(flow?.steps||[]).map(s=>s.personId)].map(id=>e(name(id))).join(' → ')+'</p>':'';
  return versionDetail(v)+route+(edit&&v.status!=='pending'?'<div class="button-row">'+actions+'</div>':'');
}
function filterVersions(){
  const input=document.getElementById('calc-search');
  const filter=input.closest('.budget').querySelector('[data-calc=filter][aria-pressed=true]')?.dataset.number;
  for(const row of app.querySelectorAll('.calc-version')){
    row.hidden=!row.textContent.toLowerCase().includes(input.value.toLowerCase())||
      (filter==='1'&&!['approved','replaced'].includes(row.dataset.state))||(filter==='2'&&row.dataset.state!=='pending');
  }
}
document.addEventListener('input',ev=>{
  if(ev.target.form?.id==='calc-editor'&&!ev.target.hasAttribute('data-estimate')){
    handleEstimate(ev.target.form,'estimate-close');
    previewCalc(ev.target.form);
  }
  if(ev.target.id==='calc-search')filterVersions();
});
document.addEventListener('click',async ev=>{
  const button=ev.target.closest('[data-calc]');
  if(!button)return;
  const op=button.dataset.calc,number=Number(button.dataset.number);
  if(op==='rate'){
    const r=[...current.data.competencyRates].sort((a,b)=>b.date.localeCompare(a.date))[number];
    const fields=document.getElementById('skill-rate').elements;
    fields.skill.value=r.id;fields.date.value=r.date;
    fields.internal.value=r.internal/100;fields.external.value=r.external/100;
    fields.internal.focus();return;
  }
  if(op==='filter'){
    button.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));
    filterVersions();return;
  }
  if(op.startsWith('estimate'))return handleEstimate(button.form,op);
  if(['skill','expense','remove'].includes(op)){
    handleEstimate(button.form,'estimate-close');
    const form=button.form;
    if(op==='remove')button.closest('.calc-row').remove();
    else form.querySelector('[data-lines="'+op+'"]').insertAdjacentHTML('beforeend',calcRow(op));
    previewCalc(form);return;
  }
  if(['submit','approve','reject'].includes(op)){
    const reason=op==='reject'?prompt('Warum lehnst du die Kalkulation ab?'):'';
    if(reason===null||op==='approve'&&!confirm('Version '+number+' verbindlich freigeben?'))return;
    if(!await update({action:op==='submit'?'calc_submit':'calc_decide',number,decision:op,reason},current.revision,false))return;
  }
  calcView={project:projectId,edit:op==='edit',number:op==='show'?number:0};
  subTab=op==='history'||op==='show'?'versions':'calculation';
  activeBlock='';
  if(op==='show'&&stActive()){
   branchSet(stActive().id,true);recordModuleVisit(stActive().id+'|v'+number);
  }
  render();
});


function financeMarkup() {
  const part=stParts().find(t=>t.id===stScope());
  if(part){
    const rows=project().items.filter(i=>i.subprojectId===part.id);
    const total=scopeBudget().actual;
    return '<div class="st-paper"><h3>'+e(part.title)+'</h3>'+
      field('Plan',part.planned==null?'—':money(part.planned),'nb-plan-value')+field('Ist inkl. Buchungen',money(total))+
      field('Verbleibend',part.planned==null?'—':money(part.planned-total),'nb-plan-left')+
      (part.unpricedMinutes?'<p>'+durationText(part.unpricedMinutes)+' noch ohne Kostensatz</p>':'')+
      (financeAllowed()&&!project().closedAt?stForm('partBudget','<input type="hidden" name="scope" value="'+e(part.id)+'">'+stText('Planwert in EUR','planned',part.planned??'','type="number" step="0.01" min="0"'),'Planwert speichern'):'')+
      '<h3>Direkte Item-Kosten</h3>'+table(['Item','Soll','Ist'],rows.map(i=>[i.archivedAt?e(i.title):itemLink(i),money(itemBudget(i).target),money(itemBudget(i).actual)]))+
      stBtn('unscope','Budget des Gesamtprojekts anzeigen')+'</div>';
  }
  const versions=project().calculations||[];
  const base=budgetBase(project());
  if(subTab==='versions')return versionList(versions);
  if(subTab==='calculation'||(!subTab&&!base))return calculationPage(versions);
  if(base&&subTab==='target')return versionDetail(base);

  if(['bookings','rates','types'].includes(subTab))return bookingWorkspace();
  const totals=projectBudget(project());
  if(subTab==='plan'&&base)return skillPanel(project());
  if(subTab==='plan')return '<h3>Geplantes Projektbudget</h3>'+field('Plan',totals.planned==null?'—':money(totals.planned));
  if(['target','actual'].includes(subTab)){
    const label=subTab==='target'?'Soll':'Ist';
    return (subTab==='actual'&&financeAllowed()?'':field(label,money(totals[subTab])))+(subTab==='actual'?bookingWorkspace()+'<h3>Direkte Item-Kosten</h3>':'')+table(['Item',label],items().filter(i=>i.type!=='budget').map(i=>
      [b(e(i.title),'item',openProject(i),'text-button'),money(itemBudget(i)[subTab])]));
  }
  const latest=versions.at(-1);
  const notice=latest!==base?'<div class="budget"><div class="inbox-clean"><div><strong>V'+latest.number+' / '+calcStates[latest.status]+'</strong></div>'+calcBtn('Kalkulation öffnen','open')+'</div></div>':'';
  return budgetBanner(base)+notice+skillPanel(project())+'<div class="detail-fields finance-totals">'+field('Soll',money(totals.target))+field('Plan',totals.planned==null?'—':money(totals.planned))+field('Ist',money(totals.actual))+'</div>'+
    bookingWorkspace()+'<h3>Direkte Kosten je Item</h3>'+table(['Item','Soll','Ist'],items().filter(i=>i.type!=='budget').map(i=>{
      const c=itemBudget(i);
      return [b(e(i.title),'item','data-id="'+e(i.id)+'"','text-button'),money(c.target),money(c.actual)];
    }))+'<h3>Kostenfreigaben</h3>'+table(['Position','Betrag','Status','Freigabe durch'],current.data.costEntries.filter(c=>c.projectId===projectId).map(c=>[
      e(c.title),money(c.amount),c.status==='pending_approval'?'Zur Freigabe':'Freigegeben',personLink(c.reviewerId)]));
}
function relatedApproval(item) {
  const workPackage=item.type==='work_package';
  const outgoing=new Set(project().links.filter(link=>link.source===item.id&&link.type==='blocks').map(link=>link.target));
  const gates=items().filter(candidate=>candidate.type==='approval'&&
    (item.requiredApprovalIds?.includes(candidate.id)||(workPackage&&outgoing.has(candidate.id))));
  const editable=actor==='lea'&&!['charter','budget','stakeholders'].includes(item.type);
  if(!gates.length&&!editable)return '';
  return '<section class="detail-block"><div class="planning-head"><h3>Freigaben</h3>'+
    (editable&&(workPackage||!gates.length)?b('Freigabe hinzufügen',workPackage?'work-package-approval-add':'approval-config','data-id="'+e(item.id)+'"','button'):'')+'</div>'+
    (workPackage?'<p class="muted">Pflichtfreigaben laufen nach Abschluss des Arbeitspakets parallel. Jede Freigabe gehört zu einem Liefergegenstand.</p>':'')+
    gates.map(gate=>{
      const targetIds=new Set(project().links.filter(link=>link.source===gate.id&&link.type==='blocks').map(link=>link.target));
      const targets=workPackage?items().filter(candidate=>candidate.type==='deliverable'&&targetIds.has(candidate.id)):[];
      return '<div class="button-row">'+b(e(gate.title),'item','data-id="'+e(gate.id)+'"','text-button')+status(gate)+
        targets.map(target=>b(e(target.title),'item','data-id="'+e(target.id)+'"','text-button')).join('')+'</div>';
    }).join('')+'</section>';
}

function showProjectBudget(id) {
  const charter=items().find(i=>i.id===id&&i.type==='charter')||charterItem();
  if(!charter)return;
  modal={kind:'project-budget',id:charter.id};
  const totals=projectBudget(project());
  showModal('Projektbudget','<div class="panel-body"><div class="planning-head">'+b(bootstrapIcon('arrow-left')+' Zum Projektauftrag','item','data-id="'+e(charter.id)+'"','text-button')+
    b('Kosten nach Item','panel','data-id="finances"','button')+'</div><div class="detail-fields finance-totals">'+
    field('Genehmigter Rahmen',totals.approved==null?'—':money(totals.approved))+field('Soll',money(totals.target))+
    field('Plan',totals.planned==null?'—':money(totals.planned),'nb-plan-value')+field('Ist',money(totals.actual))+'</div>'+
    '<p class="muted">'+(budgetBase(project())?'Soll aus freigegebener Kalkulation V'+budgetBase(project()).number:'Soll aus direkten Item-Kosten')+' / Ist inklusive Buchungen. Den genehmigten Rahmen legst du im Projektauftrag fest.</p>'+
    (financeAllowed()&&!budgetBase(project())?'<form id="budget-plan-form"><label>Planwert in EUR<input type="number" step="0.01" min="0" name="planned" value="'+e(totals.planned??'')+'"></label><button class="button primary">Planwert speichern</button></form>':'')+'</div>',true);
}
function charterFields(charter,editable) {
  const goal=charterGoal(charter);
  const readonly=editable?'':'readonly', disabled=editable?'':'disabled';
  const personOptions=id=>'<option value="">—</option>'+current.data.people.map(person=>'<option value="'+e(person.id)+'" '+(person.id===id?'selected':'')+'>'+e(person.name)+'</option>').join('');
  const milestones=items().filter(i=>i.type==='milestone'||i.type==='deliverable');
  return '<section class="detail-block"><h3>Projektauftrag</h3>'+
    (goal?'<p>'+b('Projektziel: '+e(goal.title),'item','data-id="'+e(goal.id)+'"','text-button')+
      (goal.successCriteria?.length?'<small>'+e(criterionLabel(goal.successCriteria[0]))+'</small>':'')+'</p>':'')+
    '<label>Projektziel<select name="goalId" '+disabled+'><option value="">Auswählen</option>'+
    items().filter(item=>['project_goal','product_goal'].includes(item.type)).map(item=>'<option value="'+e(item.id)+'"'+(item.id===goal?.id?' selected':'')+'>'+e(item.title)+'</option>').join('')+
    '</select></label>'+
    '<label>Anlass und Nutzen<textarea name="businessNeed" rows="3" '+readonly+'>'+e(charter.businessNeed||'')+'</textarea></label>'+
    '<div class="two-fields"><label>Sponsor<select name="sponsorId" '+disabled+'>'+personOptions(charter.sponsorId)+'</select></label>'+
    '<label>Projektabnahme durch<select name="approverId" '+disabled+'>'+personOptions(charter.approverId)+'</select></label>'+
    '<label>Genehmigter Budgetrahmen in EUR<input type="number" min="0" step="0.01" name="approvedBudget" value="'+e(charter.approvedBudget??'')+'" '+readonly+'></label></div>'+
    '<p class="muted">Voraussichtliches Projektende: '+e(previewScheduleEnd(project()))+'</p>'+
    '<label>Mandat und Entscheidungsspielraum<textarea name="decisionAuthority" rows="2" '+readonly+'>'+e(charter.decisionAuthority||'')+'</textarea></label>'+
    '<label>Abnahme und Genehmigung<textarea name="approvalRequirements" rows="2" '+readonly+'>'+e(charter.approvalRequirements||'')+'</textarea></label>'+
    charterListFields.map(([key,label])=>'<label>'+e(label)+'<textarea name="'+key+'" rows="2" '+readonly+'>'+e(charter[key]?.join('\n')||'')+'</textarea></label>').join('')+
    (milestones.length?'<h3>Meilensteine und Liefergegenstände</h3><ul class="dependency-list">'+milestones.map(item=>'<li>'+b(e(item.title),'item','data-id="'+e(item.id)+'"','text-button')+' <small>'+e(formatDate(item.dueOn))+'</small></li>').join('')+'</ul>':'')+'</section>';
}
function criterionRow(criterion,editable) {
  const lock=editable?'':'readonly';
  const unit=criterion.unit==='percent'?'%':criterion.unit||'';
  const units=unit&&!Object.hasOwn(goalUnits,unit)?{...goalUnits,[unit]:unit}:goalUnits;
  return '<div class="criterion-row"><label>Messgröße<input name="goalMetric" value="'+e(criterion.metric||'')+'" maxlength="240" required '+lock+'></label>'+
    '<label>Zielwert<input name="goalTarget" type="number" step="any" value="'+e(criterion.target??'')+'" '+lock+'></label>'+
    '<label>Einheit<select name="goalUnit" '+(editable?'':'disabled')+'><option value="">Auswählen</option>'+
    Object.entries(units).map(([id,label])=>'<option value="'+e(id)+'"'+(id===unit?' selected':'')+'>'+e(label)+'</option>').join('')+'</select></label>'+
    (editable?b(icon('closeX'),'criterion-remove','aria-label="Erfolgskriterium entfernen"','icon-button'):'')+
    '<div class="criterion-metrics"><label>Ausgangswert<input name="goalBaseline" type="number" step="any" value="'+e(criterion.baseline??'')+'" '+lock+'></label>'+
    '<label>Istwert<input name="goalActual" type="number" step="any" value="'+e(criterion.actual??'')+'" '+lock+'></label>'+
    '<label>Messstichtag<input name="goalMeasuredOn" type="date" value="'+e(criterion.measuredOn||'')+'" '+lock+'></label>'+
    '<label>Datenquelle<input name="goalSource" maxlength="500" value="'+e(criterion.source||'')+'" '+lock+'></label></div></div>';
}
function goalFields(goal,editable) {
  const criteria=goal.successCriteria||[];
  const charter=goal.type==='project_goal'?charterItem():null;
  return '<section class="detail-block" data-goal-criteria><h3>Erfolgskriterien</h3>'+
    (charter?b('Projektauftrag öffnen','item','data-id="'+e(charter.id)+'"','text-button'):'')+
    '<div id="goal-criteria">'+criteria.map(criterion=>criterionRow(criterion,editable)).join('')+'</div>'+
    (editable?b(bootstrapIcon('plus-lg')+' Erfolgskriterium','criterion-add','','button'):(criteria.length?'':'<p class="muted">Keine Erfolgskriterien hinterlegt.</p>'))+'</section>';
}
function showStakeholders(id,personId) {
  const item=items().find(entry=>entry.id===id);
  if(!item)return;
  chosenStakeholder=personId||item.stakeholderIds?.[0]||current.data.people[0]?.id;
  modal={kind:'stakeholders',id};
  showModal('Stakeholdermap','<div class="panel-body">'+b(bootstrapIcon('arrow-left')+' Zum Projektauftrag','item','data-id="'+e(charterItem()?.id||id)+'"','text-button')+
    stakeholderMarkup({...planningContext(),item,personId:chosenStakeholder,editable:actor==='lea'||actor===item.projectLead})+'</div>',true);
}
function calendarEditor(id) {
  const event=current.data.calendar.find(entry=>entry.id===id&&entry.projectId===projectId);
  modal={kind:'calendar-editor',id};
  const day=calendarDay||bandDate;
  const start=event?berlinDateTime(event.startsAt):day+'T10:00';
  const end=event?.endsAt?berlinDateTime(event.endsAt):event?berlinDateTime(Date.parse(event.startsAt)+3600000):day+'T11:00';
  showModal(event?'Termin bearbeiten':'Neuer Termin','<form id="calendar-form" class="panel-body"><label>Titel / ['+e(project().projectNumber)+']<input name="title" value="'+e(calendarTitleBody(event?.title))+'" required maxlength="160"></label>'+
    '<div class="two-fields"><label>Beginn<input type="datetime-local" name="start" value="'+e(start)+'" required></label><label>Ende<input type="datetime-local" name="end" value="'+e(end)+'" required></label></div>'+
    '<label>Wiederholung<select name="frequency">'+[['none','Einmalig'],['weekly','Wöchentlich'],['monthly','Monatlich']].map(([value,label])=>'<option value="'+value+'" '+((event?.frequency||'none')===value?'selected':'')+'>'+label+'</option>').join('')+
    '</select></label><label>Serie bis<input type="date" name="until" value="'+e(event?.until||'')+'"></label><fieldset><legend>Teilnehmer</legend>'+
    current.data.people.map(person=>'<label class="check"><input type="checkbox" name="attendee" value="'+e(person.id)+'" '+((event?event.attendeeIds?.includes(person.id):person.id===actor)?'checked':'')+'>'+e(person.name)+'</label>').join('')+
    '</fieldset><button class="button primary">Termin speichern</button></form>');
}
function orgMarkup() {
  const back=project()?'':'<button type="button" class="jp-company-back" data-companies>'+icon('left')+e(orgCompany)+'</button>';
  return back+organizationMarkup({...planningContext(),snapToGrid:snapToOrgGrid,editable:companyCan(current.data,actor,'organizations')},activeOrgChart,symbol=>symbol==='hand'?bootstrapIcon('hand-index'):symbol==='frame'?bootstrapIcon('bounding-box'):symbol==='sort-down'?bootstrapIcon(symbol):icon(symbol));
}
function showOrgCanvas() {
  orgPlacement=null;
  if(project())openSection('org-builder');
  else {closeModal();render();}
}
function orgEditor(chartId,teamId,kind,position) {
  const chart=current.data.organizationCharts.find(chart=>chart.id===chartId);
  const team=current.data.teams.find(team=>team.id===teamId);
  if(!chart)return;
  const orgKind=kind||team?.orgKind||'lead';
  const label=orgTypes[orgKind][0];
  const parent=team?orgParent(chart,team):null;
  const members=team?orgMembers(current.data,chart,team):[];
  const leader=chart.leaders?.[teamId];
  const leaderField=orgKind==='lead'?'<label>Führungskraft<select name="leaderId"><option value="">Noch offen</option>'+
    current.data.people.map(person=>'<option value="'+e(person.id)+'" '+(leader===person.id?'selected':'')+'>'+e(person.name)+'</option>').join('')+
    '</select></label>':'';
  modal={kind:'org-editor',id:teamId,chartId,position,orgKind};
  showModal(team?label+' bearbeiten':label+' hinzufügen','<form id="org-team-form" class="panel-body"><label>Name<input name="title" value="'+e(team?.name||'')+'" maxlength="100" required autofocus></label>'+leaderField+
    '<label>Übergeordnete Karte<select name="parentId"><option value="">Oberste Ebene</option>'+current.data.teams.filter(entry=>chart.teamIds.includes(entry.id)&&entry.id!==teamId).map(entry=>'<option value="'+e(entry.id)+'" '+(parent===entry.id?'selected':'')+'>'+e(entry.name)+'</option>').join('')+
    '</select></label>'+tagPicker(team||{})+'<fieldset><legend>Zugeordnete Personen</legend>'+current.data.people.map(person=>'<label class="check"><input type="checkbox" name="member" value="'+e(person.id)+'" '+(members.includes(person.id)?'checked':'')+'>'+e(person.name)+'</label>').join('')+
    '</fieldset><div class="button-row">'+b('Zurück zum Organigramm','org-return','','button')+'<button class="button primary">Speichern</button></div></form>');
}
function orgViewport() {
  return (dialog.open?dialog:app).querySelector('.org-viewport');
}
function orgCamera(viewport) {
  const id=viewport.dataset.chart;
  if(!orgCameras.has(id))orgCameras.set(id,{x:0,y:0,zoom:1});
  return orgCameras.get(id);
}
function paintOrgCamera(viewport) {
  if(!viewport)return;
  const {x,y,zoom}=orgCamera(viewport);
  viewport.querySelector('.org-world').style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
  viewport.style.backgroundSize=orgGridStep*zoom+'px '+orgGridStep*zoom+'px';
  viewport.style.backgroundPosition=x+'px '+y+'px';
  viewport.classList.toggle('org-hand',orgHand);
  const board=viewport.parentElement;
  board.querySelector('[data-action="org-hand"]').setAttribute('aria-pressed',String(orgHand));
  board.querySelector('.org-zoom-label').textContent=Math.round(zoom*100)+' %';
}
function zoomOrg(viewport,next,clientX,clientY){
  const c=orgCamera(viewport),box=viewport.getBoundingClientRect();
  const x=clientX===undefined?box.width/2:clientX-box.left;
  const y=clientY===undefined?box.height/2:clientY-box.top;
  const zoom=Math.max(.2,Math.min(3,next));
  c.x=x-(x-c.x)*zoom/c.zoom;
  c.y=y-(y-c.y)*zoom/c.zoom;
  c.zoom=zoom;
  paintOrgCamera(viewport);
}
document.addEventListener('wheel',event=>{
  const viewport=event.target.closest('.org-viewport');
  if(!viewport)return;
  event.preventDefault();
  const c=orgCamera(viewport);
  if(event.ctrlKey||event.metaKey)zoomOrg(viewport,c.zoom*Math.exp(-event.deltaY*.008),event.clientX,event.clientY);
  else{
    c.x-=event.shiftKey&&!event.deltaX?event.deltaY:event.deltaX;
    c.y-=event.shiftKey?0:event.deltaY;
    paintOrgCamera(viewport);
  }
},{passive:false});
document.addEventListener('keydown',event=>{
  if(!event.target.matches('.org-viewport'))return;
  const step={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[event.key];
  if(!step)return;
  event.preventDefault();
  const c=orgCamera(event.target);
  c.x+=step[0];
  c.y+=step[1];
  paintOrgCamera(event.target);
});
function setOrgPlacement(kind) {
  orgPlacement=kind;
  if(kind)orgHand=false;
  const viewport=orgViewport();
  if(!viewport)return;
  viewport.classList.toggle('placing',Boolean(kind));
  const board=viewport.parentElement;
  for(const tool of board.querySelectorAll('[data-action="org-placement"]'))tool.setAttribute('aria-pressed',String(tool.dataset.id===kind));
  const hint=board.querySelector('.org-placement-hint');
  hint.hidden=!kind;
  if(kind)hint.textContent=kind==='frame'?'Im Organigramm ziehen, um einen Teamrahmen zu zeichnen.':orgTypes[kind][0]+' im Organigramm platzieren. Escape bricht ab.';
  paintOrgCamera(viewport);
}
function repaintOrgConnectors(viewport,nodeId) {
  const nodes=new Map([...viewport.querySelectorAll('[data-org-node]')].map(node=>[node.dataset.orgNode,{x:parseFloat(node.style.left),y:parseFloat(node.style.top)}]));
  for(const path of viewport.querySelectorAll('[data-org-from]')){
    if(nodeId&&path.dataset.orgFrom!==nodeId&&path.dataset.orgTo!==nodeId)continue;
    path.setAttribute('d',orgRoute(nodes.get(path.dataset.orgFrom),nodes.get(path.dataset.orgTo),viewport.querySelector('[data-org-node="'+CSS.escape(path.dataset.orgTo)+'"]')?.dataset.orgAttached?'attached':path.classList.contains('staff')));
  }
}
function orgPoint(viewport,event) {
  const box=viewport.getBoundingClientRect(), c=orgCamera(viewport);
  return {x:(event.clientX-box.left-c.x)/c.zoom,y:(event.clientY-box.top-c.y)/c.zoom};
}
function orgTeamFrameEditor(chartId,frame,box) {
  modal={kind:'org-frame',chartId,id:frame?.id,box};
  showModal(frame?'Teamrahmen bearbeiten':'Teamrahmen anlegen',
    '<form id="org-frame-form" class="panel-body"><label>Name<input name="title" value="'+e(frame?.title||'')+
    '" maxlength="100" required autofocus></label><div class="button-row">'+
    '<button class="button primary">Speichern</button></div></form>');
}
function orgFollowers(viewport,cards){
  const parents=new Set(cards.map(card=>card.dataset.orgNode));
  return [...viewport.querySelectorAll('[data-org-attached]')].filter(node=>parents.has(node.dataset.orgParent))
    .map(node=>({node,x:parseFloat(node.style.left),y:parseFloat(node.style.top)}));
}
function moveOrgFollowers(followers,dx,dy){
  for(const point of followers){
    point.node.style.left=point.x+dx+'px';
    point.node.style.top=point.y+dy+'px';
  }
}
function orgCardPoint(card,viewport,x,y){
  const cards=[...viewport.querySelectorAll('[data-org-node]')];
  const parent=cards.find(node=>node.dataset.orgNode===card.dataset.orgParent);
  const children=cards.filter(node=>node.dataset.orgParent===card.dataset.orgNode&&node.dataset.orgKind!=='staff'&&!node.dataset.orgAttached);
  const top=node=>parseFloat(node.style.top);
  let nextX=orgGridCoordinate(x),nextY=orgGridCoordinate(y);
  if(parent){
    const sameLevel=top(parent);
    const parentX=parseFloat(parent.style.left);
    if(card.dataset.orgKind==='staff'){
      if(snapToOrgGrid&&Math.abs(y-sameLevel)<28)nextY=sameLevel;
      if(Math.abs(nextX-parentX)<orgNodeSize.width+24)
        nextX=parentX+(x>=parentX?1:-1)*(orgNodeSize.width+24);
    }else{
      nextY=Math.max(nextY,sameLevel+orgNodeSize.height+36);
      if(snapToOrgGrid&&Math.abs(x-parentX)<orgGridStep)nextX=parentX;
    }
  }
  if(children.length)nextY=Math.min(nextY,Math.min(...children.map(top))-orgNodeSize.height-36);
  return {x:Math.round(nextX),y:Math.round(nextY)};
}
document.addEventListener('pointerdown',event=>{
  const viewport=event.target.closest('.org-viewport');
  const card=event.target.closest('.org-card');
  if(event.target.closest('.org-card-edit,.entity-link,.jp-begin'))return;
  if(!viewport||orgDrag||orgFrameSaving||![0,1].includes(event.button))return;
  const frameHandle=event.target.closest('[data-action="org-frame-grip"],[data-action="org-frame-resize"]');
  const resizing=frameHandle?.dataset.action==='org-frame-resize';
  if(event.button===0&&(orgPlacement==='frame'||frameHandle)&&companyCan(current.data,actor,'organizations')){
    const start=orgPoint(viewport,event);
    const frame=frameHandle?.closest('[data-org-frame]');
    const chart=current.data.organizationCharts.find(entry=>entry.id===viewport.dataset.chart);
    const stored=chart.frames?.find(entry=>entry.id===frame?.dataset.orgFrame);
    const points=stored&&!resizing?[...viewport.querySelectorAll('[data-org-node]:not([data-org-attached])')].flatMap(node=>{
      const x=parseFloat(node.style.left),y=parseFloat(node.style.top);
      return x>=stored.x&&y>=stored.y&&x+orgNodeSize.width<=stored.x+stored.width&&
        y+orgNodeSize.height<=stored.y+stored.height?[{node,x,y}]:[];
    }):[];
    const preview=frame||document.createElement('div');
    if(!frame){
      preview.className='org-team-frame org-team-frame-preview';
      viewport.querySelector('.org-world').prepend(preview);
    }
    orgDrag={viewport,pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY,start,preview,stored,points,resizing,followers:orgFollowers(viewport,points.map(point=>point.node)),revision:current.revision};
    viewport.setPointerCapture(event.pointerId);
    event.preventDefault();
    return;
  }
  if(orgPlacement||event.target.closest('.org-team-frame-head'))return;
  if(orgHand||!card||event.button===1){
    const c=orgCamera(viewport);
    orgDrag={pan:true,viewport,pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY,x:c.x,y:c.y,moved:false};
    return;
  }
  if(!companyCan(current.data,actor,'organizations'))return;
  orgDrag={followers:orgFollowers(viewport,[card]),card,revision:current.revision,
    trash:card.dataset.orgKind==='resource'?viewport.parentElement.querySelector('.org-trash'):null,viewport:card.closest('.org-viewport'),pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY,
    x:parseFloat(card.style.left),y:parseFloat(card.style.top),moved:false};
});
function orgResourceDrop(g,event){
  const cards=[...g.viewport.querySelectorAll('[data-org-node]')];
  const hit=document.elementsFromPoint(event.clientX,event.clientY)
    .map(element=>element.closest('[data-org-node]')).find(node=>node&&node!==g.card&&g.viewport.contains(node));
  if(!hit)return null;
  if(hit.dataset.orgKind==='lead')return {parentId:hit.dataset.orgNode};
  if(!hit.dataset.orgAttached)return null;
  const parent=cards.find(node=>node.dataset.orgNode===hit.dataset.orgParent);
  if(!parent)return null;
  const box=hit.getBoundingClientRect();
  return {parentId:parent.dataset.orgNode,targetId:hit.dataset.orgNode,
    placement:event.clientY<box.top+box.height/2?'before':'after'};
}
function clearOrgResourceDrag(g){
  const hint=g.viewport.parentElement.querySelector('.org-connection-hint');
  if(hint)hint.hidden=true;
  g.card.classList.remove('org-resource-dragging');
  for(const node of g.viewport.querySelectorAll('.org-resource-drop'))node.classList.remove('org-resource-drop');
  if(g.trash){g.trash.hidden=true;g.trash.classList.remove('over');}
}
document.addEventListener('pointermove',event=>{
  if(!orgDrag||orgDrag.pointerId!==event.pointerId)return;
  const {card,viewport,x,y}=orgDrag;
  const dx=event.clientX-orgDrag.clientX,dy=event.clientY-orgDrag.clientY;
  if(!orgDrag.moved&&Math.hypot(dx,dy)<5)return;
  orgDrag.moved=true;
  const c=orgCamera(viewport);
  if(orgDrag.preview){
    const g=orgDrag, end=orgPoint(viewport,event);
    const rawX=end.x-g.start.x,rawY=end.y-g.start.y;
    const dx=g.stored&&!g.resizing?orgGridCoordinate(g.stored.x+rawX)-g.stored.x:rawX;
    const dy=g.stored&&!g.resizing?orgGridCoordinate(g.stored.y+rawY)-g.stored.y:rawY;
    if(g.resizing)g.box={...g.stored,
      width:Math.max(80,orgGridCoordinate(g.stored.x+g.stored.width+dx)-g.stored.x),
      height:Math.max(60,orgGridCoordinate(g.stored.y+g.stored.height+dy)-g.stored.y)};
    else if(g.stored)g.box={...g.stored,x:g.stored.x+dx,y:g.stored.y+dy};
    else g.box=boxBetween({x:orgGridCoordinate(g.start.x),y:orgGridCoordinate(g.start.y)},
      {x:orgGridCoordinate(end.x),y:orgGridCoordinate(end.y)});
    g.preview.style.cssText=orgFrameStyle(g.box);
    for(const point of g.points){
      point.node.style.left=point.x+dx+'px';
      point.node.style.top=point.y+dy+'px';
    }
    moveOrgFollowers(g.followers,dx,dy);
    if(g.points.length)repaintOrgConnectors(viewport);
    return;
  }
  if(orgDrag.pan){
    c.x=x+dx;
    c.y=y+dy;
    paintOrgCamera(viewport);
    return;
  }
  if(orgDrag.trash){
    card.classList.add('org-resource-dragging');
    const over=showCanvasTrash(event,orgDrag.trash);
    const target=over?null:orgResourceDrop(orgDrag,event);
    const hint=viewport.parentElement.querySelector('.org-connection-hint');
    if(hint){
      hint.hidden=over;
      hint.textContent=target?'Loslassen, um die Zuordnung zu übernehmen.':'Ziehe die Ressource auf eine Leitungsstelle.';
    }
    for(const node of viewport.querySelectorAll('[data-org-node]'))
      node.classList.toggle('org-resource-drop',Boolean(target&&(target.targetId||target.parentId)===node.dataset.orgNode));
  }
  const point=card.dataset.orgAttached?{x:Math.round(x+dx/c.zoom),y:Math.round(y+dy/c.zoom)}:
    orgCardPoint(card,viewport,x+dx/c.zoom,y+dy/c.zoom);
  card.style.left=point.x+'px';
  card.style.top=point.y+'px';
  moveOrgFollowers(orgDrag.followers,point.x-x,point.y-y);
  repaintOrgConnectors(viewport,card.dataset.orgNode);
});
document.addEventListener('pointerup',async event=>{
  if(!orgDrag||orgDrag.pointerId!==event.pointerId)return;
  const g=orgDrag;
  const {card,viewport,x,y,moved,pan}=g;
  orgDrag=null;
  if(g.preview){
    if(!g.stored)g.preview.remove();
    if(!g.box)return;
    orgSkipClick=true;
    setTimeout(()=>{orgSkipClick=false;},0);
    if(g.stored){
      orgFrameSaving=true;
      await update({action:'org_frame',chartId:viewport.dataset.chart,frameId:g.stored.id,box:g.box,
        points:g.points.map(({node})=>({id:node.dataset.orgNode,x:parseFloat(node.style.left),y:parseFloat(node.style.top)}))},g.revision,false);
      orgFrameSaving=false;
      if(viewport.isConnected)showOrgCanvas();
    }else if(g.box.width>=80&&g.box.height>=60){
      setOrgPlacement(null);
      orgTeamFrameEditor(viewport.dataset.chart,null,g.box);
    }
    return;
  }
  if(!moved)return;
  orgSkipClick=true;
  setTimeout(()=>{orgSkipClick=false;},0);
  if(pan)return;
  if(g.trash){
    const remove=showCanvasTrash(event,g.trash);
    const target=remove?null:orgResourceDrop(g,event);
    clearOrgResourceDrag(g);
    if(remove||target||card.dataset.orgAttached){
      card.style.left=x+'px';
      card.style.top=y+'px';
      moveOrgFollowers(g.followers,0,0);
      repaintOrgConnectors(viewport,card.dataset.orgNode);
      if(remove){
        modal={kind:'org-resource-remove',chartId:viewport.dataset.chart,id:card.dataset.orgNode};
        showModal('Ressourcenkarte entfernen?','<div class="panel-body"><p>Die Ressource bleibt im Ressourcenverzeichnis. Ihre Karte und Zuordnung werden aus diesem Organigramm entfernt.</p><div class="button-row">'+
          b('Abbrechen','org-return','','button')+b('Karte entfernen','org-resource-remove-confirm','','button primary')+'</div></div>');
      }else if(target){
        orgFrameSaving=true;
        const saved=await update({action:'org_resource_arrange',chartId:viewport.dataset.chart,teamId:card.dataset.orgNode,...target},g.revision,false);
        orgFrameSaving=false;
        if(saved&&viewport.isConnected)showOrgCanvas();
      }
      return;
    }
  }
  const saved=await update({action:'org_move',chartId:viewport.dataset.chart,teamId:card.dataset.orgNode,x:parseFloat(card.style.left),y:parseFloat(card.style.top)},current.revision,false);
  if(!card.isConnected)return;
  if(!saved){
    card.style.left=x+'px';
    card.style.top=y+'px';
    moveOrgFollowers(g.followers,0,0);
    repaintOrgConnectors(viewport,card.dataset.orgNode);
    return;
  }

});
document.addEventListener('pointercancel',event=>{
  if(!orgDrag||orgDrag.pointerId!==event.pointerId)return;
  const g=orgDrag;
  const {card,viewport,x,y,preview,stored,points,followers}=g;
  orgDrag=null;
  if(g.trash)clearOrgResourceDrag(g);
  if(preview){
    if(stored){
      preview.style.cssText=orgFrameStyle(stored);
      for(const point of points){point.node.style.left=point.x+'px';point.node.style.top=point.y+'px';}
      moveOrgFollowers(followers,0,0);
      repaintOrgConnectors(viewport);
    }else preview.remove();
    return;
  }
  if(!card)return;
  card.style.left=x+'px';
  card.style.top=y+'px';
  moveOrgFollowers(followers,0,0);
  repaintOrgConnectors(viewport,card.dataset.orgNode);
});
function stepMarkup(step={}) {
  return '<div class="approval-step-row"><label>Ebene<input name="stepLabel" value="'+e(step.label||'')+'" required maxlength="80"></label><label>Freigabe durch<select name="stepPerson" required><option value="">Auswählen</option>'+
    current.data.people.map(person=>'<option value="'+e(person.id)+'" '+(step.personId===person.id?'selected':'')+'>'+e(person.name)+'</option>').join('')+'</select></label>'+
    b(icon('closeX'),'approval-step-remove','aria-label="Freigabeebene entfernen"','icon-button')+'</div>';
}
function approvalEditor(kind,id) {
  const templates=workflowsFor(current.data);
  const parallel=kind==='work-package-approval-add';
  const item=parallel||kind==='approval-config'?items().find(candidate=>candidate.id===id):null;
  const deliverables=parallel?items().filter(candidate=>candidate.type==='deliverable'):[];
  if(parallel&&!deliverables.length)return notify('Lege zuerst einen Liefergegenstand für die Pflichtfreigabe an.');
  const template=templates.find(flow=>flow.id===(item?approvalWorkflow(item):id))||templates[0];
  const override=Boolean(item?.approval?.customSteps??item?.approval?.steps);
  modal={kind,id};
  const destination=parallel?'<label>Liefergegenstand<select name="deliverableId" required><option value="">Auswählen</option>'+
    deliverables.map(entry=>'<option value="'+e(entry.id)+'">'+e(entry.title)+'</option>').join('')+'</select></label>':'';
  const fields=item?destination+'<label>Unternehmens-Workflow<select name="workflowId">'+templates.map(flow=>'<option value="'+e(flow.id)+'" '+(flow.id===template.id?'selected':'')+'>'+e(flow.title)+'</option>').join('')+
    '</select></label><label class="check"><input type="checkbox" name="override" '+(override?'checked':'')+'>Freigabeebenen für dieses Item abweichend einstellen</label>':
    '<label>Workflow-Name<input name="title" required maxlength="100" value="'+e(id?template.title:'')+'"></label>';
  const assets=item?'<label class="check"><input type="checkbox" name="fileRequired" '+(item.approval?.fileRequired?'checked':'')+'>Datei erforderlich</label><label>Verknüpfte Datei<select name="assetId"><option value="">Keine Datei</option>'+
    current.data.assets.filter(asset=>asset.projectId===projectId).map(asset=>'<option value="'+e(asset.id)+'" '+(item.approval?.assetId===asset.id?'selected':'')+'>'+e(asset.title)+'</option>').join('')+'</select></label>':'';
  showModal(parallel?'Pflichtfreigabe hinzufügen':item?'Freigabe konfigurieren':id?'Freigabe-Workflow bearbeiten':'Neuer Freigabe-Workflow','<form id="approval-editor" class="panel-body">'+fields+
    '<fieldset id="approval-override" '+(item&&!override?'hidden disabled':'')+'><legend>Freigabeebenen in Reihenfolge</legend><div id="approval-step-list">'+
    (item?(item.approval?.steps||template.steps):id?template.steps:[{}]).map(stepMarkup).join('')+'</div>'+b(bootstrapIcon('plus-lg')+' Ebene','approval-step-add','','button')+'</fieldset>'+
    assets+'<button class="button primary">Speichern</button></form>');
}
function reviewChoices(item,kind,types) {
  const options=entries=>entries.map(entry=>[entry.id,entry.name||entry.title||entry.id]);
  if(kind==='person')return options(projectPeople(current.data,project()));
  if(kind==='team')return options(current.data.teams);
  if(kind==='asset')return options(current.data.assets.filter(asset=>asset.projectId===projectId));
  if(kind==='events')return options((current.data.calendar||[]).filter(event=>event.projectId===projectId));
  if(kind==='flags')return Object.entries(itemFlagOptions);
  if(kind==='release')return Object.entries(releaseStatusOptions);
  if(kind==='competency')return [...new Set([item.competency,...[...current.data.people,...current.data.teams].flatMap(entry=>entry.competencies||[])].filter(Boolean))].sort().map(value=>[value,value]);
  return options(project().items.filter(candidate=>candidate.id!==item.id&&types.split(' ').includes(candidate.type)));
}
function reviewCheckRow(point,editable) {
  return checklistRow(typeof point==='string'?{title:point,done:false}:point,editable)
    .replace('class="checklist-row"','class="checklist-row review-check-row"')
    .replace('data-action="check-remove"','data-action="review-check-remove"');
}
function storyEpic(item,entries=items()){
  const epics=entries.filter(entry=>entry.type==='epic');
  return item.epicId===undefined?epics.find(epic=>epic.storyIds?.includes(item.id)):
    epics.find(epic=>epic.id===item.epicId);
}
function storyEpicField(item,editable){
  if(item.type!=='user_story')return '';
  const selected=storyEpic(item);
  return '<label class="story-epic-field">Epic<select name="review:epicId" form="item-form" '+(editable?'':'disabled')+'>'+
    '<option value="">Ohne Epic</option>'+items().filter(entry=>entry.type==='epic').map(epic=>
    '<option value="'+e(epic.id)+'" '+(epic===selected||epic.id===selected?.id?'selected':'')+'>'+e(epic.title)+'</option>').join('')+
    '</select></label>';
}
const itemWorkFields={
  user_story:['acceptanceCriteria','sprintId','subtaskIds'],
  sprint:['sprintGoalId','sprintBacklogId'],
  spike:['timeboxHours','findings','recommendation'],
  approval:['reviewCriteria'],
  deliverable:['acceptanceCriteria','assetRef','acceptorId'],
  milestone:['entryCriteria','deliverableIds'],
  increment:['definitionOfDone'],
  epic:['valueHypothesis','storyIds'],
  product_backlog:['orderedItemIds'],
  sprint_backlog:['orderedItemIds']
};
function reviewFields(item,editable,primary=false) {
  const keys=itemWorkFields[item.type]||[];
  const schema=(itemReviewFields[item.type]||[]).filter(([key])=>
    (item.type!=='user_story'||key!=='epicId')&&(keys.includes(key)===primary));

  if(!schema.length)return '';
  const locked=editable?'':' disabled';
  const related=key=>[...new Set(item[key]||[])].map(id=>items().find(entry=>entry.id===id)).filter(Boolean);
  const relatedRows=(title,rows)=>rows.length?'<div><strong>'+title+'</strong><ul class="dependency-list">'+rows.map(entry=>
    '<li>'+b(e(entry.title),'item','data-id="'+e(entry.id)+'"','text-button')+' '+status(entry)+'</li>').join('')+'</ul></div>':'';
  const producing=item.type==='deliverable'?items().filter(entry=>entry.type==='work_package'&&
    (entry.deliverableIds?.includes(item.id)||project().links.some(link=>link.source===entry.id&&link.target===item.id)||
      project().links.some(link=>link.source===entry.id&&items().some(gate=>gate.id===link.target&&gate.type==='approval'&&
        project().links.some(outgoing=>outgoing.source===gate.id&&outgoing.target===item.id))))):[];
  const epicStories=item.type==='epic'?items().filter(entry=>entry.type==='user_story'&&storyEpic(entry)?.id===item.id):[];
  return (primary?'<section class="item-work-fields"><h3>'+e(({user_story:'Akzeptanz und Umsetzung',sprint:'Sprintplanung',spike:'Untersuchung',approval:'Prüfung vorbereiten',epic:'Ziel und Backlog',product_backlog:'Backlog-Einträge',sprint_backlog:'Sprint-Umfang',increment:'Fertigstellung'})[item.type]||'Abnahme und Umsetzung')+'</h3>':
    '<details class="item-review-fields"><summary>Weitere Angaben zum Typ</summary>')+'<div class="item-review-field-list">'+relatedRows('Erzeugende Arbeitspakete',primary?producing:[])+
    (epicStories.length?'<p>'+epicStories.filter(entry=>entry.status==='done').length+' von '+epicStories.length+' Backlog Items erledigt</p>':'')+schema.map(([key,label,kind,types])=>{
    const value=(kind==='flags'?item.flags:item[key])??'';
    const attrs=' name="review:'+key+'"'+locked;
    if(kind==='checks')return '<fieldset data-review-checks="'+key+'"><legend>'+e(label)+'</legend><div class="review-check-items">'+
      (Array.isArray(value)?value:[]).map(point=>reviewCheckRow(point,editable)).join('')+'</div>'+
      (editable?b(bootstrapIcon('plus-lg')+' Prüfpunkt','review-check-add','','button'):'')+'</fieldset>';
    if(kind==='bool')return '<label class="check"><input type="checkbox"'+attrs+(value?' checked':'')+'>'+e(label)+'</label>';
    let input,linked='';
    if(['long','list'].includes(kind)){
      input='<textarea rows="3"'+attrs+'>'+e(Array.isArray(value)?value.join('\n'):value)+'</textarea>';
    }else if(['short','date','number','url'].includes(kind)){
      input='<input type="'+(kind==='short'?'text':kind)+'"'+attrs+' value="'+e(value)+'"'+(kind==='number'?' min="0" step="any"':'')+'>';
      if(kind==='url'&&/^https?:\/\//i.test(value))linked='<a href="'+e(value)+'" target="_blank" rel="noopener noreferrer">Link öffnen</a>';
    }else{
      const multiple=['refs','ordered','flags','events'].includes(kind);
      const selected=new Set(multiple?(Array.isArray(value)?value:[]):[value]);
      const choices=reviewChoices(item,kind,types);
      if(kind==='ordered')choices.sort(([a],[b])=>{
        const order=[...selected];
        const rank=id=>order.includes(id)?order.indexOf(id):order.length;
        return rank(a)-rank(b);
      });
      input='<select'+attrs+(multiple?' multiple size="4"':'')+'>'+(multiple?'':'<option value="">—</option>')+
        choices.map(([id,text])=>'<option value="'+e(id)+'"'+(selected.has(id)?' selected':'')+'>'+e(text)+'</option>').join('')+'</select>';
      if(['ref','refs','ordered'].includes(kind)){
        linked='<div class="review-links">'+[...selected].map(id=>items().find(entry=>entry.id===id)).filter(Boolean)
          .map(entry=>b(e(entry.title),'item','data-id="'+e(entry.id)+'"','text-button')+' '+status(entry)+(entry.estimate==null?'':' / '+e(entry.estimate))+
            (entry.sprintId?' / '+itemLink(items().find(sprint=>sprint.id===entry.sprintId)):'')+
            (entry.flags?.length?' / '+e(entry.flags.map(flag=>itemFlagOptions[flag]).filter(Boolean).join(', ')):'')).map(row=>'<div>'+row+'</div>').join('')+'</div>';
      }
      if(kind==='ordered'&&editable)linked='<div class="button-row">'+
        b(icon('arrow-up'),'review-reorder','data-field="'+key+'" data-direction="-1" aria-label="Auswahl nach oben verschieben"','button')+
        b(icon('arrow-down'),'review-reorder','data-field="'+key+'" data-direction="1" aria-label="Auswahl nach unten verschieben"','button')+'</div>'+linked;
    }
    return '<div><label>'+e(label)+input+(kind==='list'?'<small>Ein Eintrag pro Zeile</small>':'')+'</label>'+linked+'</div>';
  }).join('')+'</div>'+(primary?'</section>':'</details>');
}
function readReviewFields(form,data,item) {
  return Object.fromEntries((itemReviewFields[item.type]||[]).flatMap(([key,_label,kind])=>{
    if(kind==='checks'){
      const group=form.querySelector('[data-review-checks="'+key+'"]');
      if(!group)return [];
      const rows=group.querySelectorAll('.review-check-row');
      return [[key,[...rows].map(row=>({title:row.querySelector('.checklist-title').value,done:row.querySelector('[type=checkbox]').checked})).filter(point=>point.title.trim())]];
    }
    const field='review:'+key;
    if(!form.elements.namedItem(field)||form.elements.namedItem(field).disabled)return [];
    const value=data.get(field);
    return [[key,kind==='bool'?data.has(field):['refs','ordered','events','flags'].includes(kind)?data.getAll(field):kind==='list'?String(value||'').split(/\r?\n/):value]];
  }));
}
function itemHeaderTags(item,editable) {
  const selected=new Set(entityTagIds(current.data,item));
  return '<div class="item-header-tags">'+Object.entries({competency:'Kompetenz',responsibility:'Verantwortlichkeit'}).map(([kind,label])=>{
    const tags=companyTags(current.data).filter(tag=>tag.kind===kind);
    if(!editable)return '<div>'+tags.filter(tag=>selected.has(tag.id)).map(tagPill).join(' ')+'</div>';
    return '<details class="item-tag-control" name="item-tags"><summary></summary><fieldset aria-label="'+label+'">'+
      tags.map(tag=>'<label class="check"><input type="checkbox" name="tagId" form="item-form" value="'+e(tag.id)+'"'+
        (selected.has(tag.id)?' checked':'')+'>'+tagPill(tag)+'</label>').join('')+'</fieldset></details>';
  }).join('')+'</div>';
}
function paintItemHeaderTags(root) {
  if(!root)return;
  for(const detail of root.querySelectorAll('.item-tag-control')){
    const fieldset=detail.querySelector('fieldset');
    const label=fieldset.getAttribute('aria-label');
    const selected=[...fieldset.querySelectorAll('input:checked')].map(input=>input.nextElementSibling.outerHTML).join(' ');
    const summary=detail.querySelector('summary');
    summary.setAttribute('aria-label',selected?label+' bearbeiten':label+' hinzufügen');
    summary.innerHTML=selected?'<span class="tag-edit-icon">'+icon('pencil')+'</span>'+selected:'<span class="tag-add">+ '+e(label)+'</span>';
  }
}
function itemHeaderFields(item,editable,assignmentAllowed) {
  if(item.type==='charter'){
    const date=(label,key,value)=>'<label>'+label+'<span class="item-date-display"><input type="date" name="'+key+'" form="item-form" value="'+e(value||'')+'" '+(editable?'':'readonly')+'><span aria-hidden="true">Kein Termin</span></span></label>';
    return '<div class="item-header-fields"><div class="item-header-summary"><small>Freigabestatus</small><span>'+status(item)+'</span></div>'+
      (actor==='lea'?'<label>Projektleitung<select name="projectLead" form="item-form">'+current.data.people.map(person=>
        '<option value="'+e(person.id)+'"'+(person.id===item.projectLead?' selected':'')+'>'+e(person.name)+'</option>').join('')+'</select></label>':
        '<div class="item-header-summary"><small>Projektleitung</small><span>'+personLink(item.projectLead)+'</span></div>')+
      date('Projektstart','startsOn',project().startsOn||item.startsOn)+date('Geplantes Zieldatum','deadline',project().deadline||item.deadline)+
      '</div>';
  }
  if(item.type==='approval'){
    const decision={pending:'Ausstehend',approved:'Freigegeben',changes_requested:'Nacharbeit erforderlich'}[item.approval?.decision]||statusNames[item.status];
    return '<div class="item-header-fields"><label>Freigabestatus<input readonly value="'+e(decision)+'"></label>'+
      '<div class="item-header-summary"><small>Freigabe durch</small>'+personLink(activeApprovalStep(current.data,item)?.personId||item.responsible)+'</div>'+
      '<label>Version<input readonly value="'+e(item.approval?.version||1)+'"></label>'+
      '</div>';
  }
  if(['stakeholders','budget'].includes(item.type))return '<div class="item-header-fields">'+itemFields(item)+'</div>';
  const owner=['work_package','deliverable','milestone'].includes(item.type);
  const control=(label,markup)=>'<label>'+label+markup+'</label>';
  const assignee=owner?item.responsible||item.assignee:item.assignee;
  const people=assignmentAllowed?'<select name="assignee" data-item-core><option value="">Nicht zugewiesen</option>'+
    projectPeople(current.data,project()).map(person=>'<option value="'+e(person.id)+'"'+(person.id===assignee?' selected':'')+'>'+e(person.name)+'</option>').join('')+'</select>':
    (assignee?personLink(assignee):'Nicht zugewiesen');
  const date=(label,key,value)=>control(label,'<span class="item-date-display"><input type="date" name="'+key+'" data-item-core value="'+e(value||'')+'" '+(editable?'':'readonly')+'><span aria-hidden="true">Kein Termin</span></span>');
  const statusEditable=editable&&item.type!=='sprint';
  const tasks=item.type==='work_package'?packageTasks(item.id):[];
  const done=tasks.filter(t=>t.status==='done').length;
  return '<div class="item-header-fields">'+control('Status','<select name="status" data-item-core '+(statusEditable?'':'disabled')+'>'+
    Object.entries(statusNames).map(([id,label])=>'<option value="'+id+'"'+(id===item.status?' selected':'')+'>'+label+'</option>').join('')+'</select>')+
    (item.type==='work_package'?'<div class="item-header-summary"><small>Fortschritt</small><span>'+(tasks.length?done+' von '+tasks.length+' Aufgaben':item.status==='done'?'Erledigt':'Keine Aufgaben')+'</span></div>':'')+
    control(owner?'Verantwortlich':'Bearbeiter',assignmentAllowed?'<span class="assignment-control">'+people+(assignee&&assignee!==actor?personAvatar(assignee):'')+'</span>':people)+
    (item.type==='milestone'?'':date('Startdatum','startsOn',item.startsOn))+date('Fällig','dueOn',item.dueOn||item.endsOn)+'</div>'+
    (editable?'<p class="item-core-feedback muted" role="status"></p>':'');
}
async function saveItemCore(control){
  const id=modal?.id, form=dialog.querySelector('#item-form'), feedback=dialog.querySelector('.item-core-feedback');
  if(!id||!form||!feedback||itemCoreSaving)return;
  const controls=[...dialog.querySelectorAll('[data-item-core]:enabled')].filter(input=>!input.readOnly);
  feedback.textContent='Wird gespeichert …';
  const dirty=Boolean(form.dataset.dirty);
  itemCoreSaving=true;
  controls.forEach(input=>input.disabled=true);
  try{
    const ok=await update({action:'edit_core',itemId:id,[control.name]:control.value},Number(form.dataset.revision||current.revision),false);
    if(!form.isConnected)return;
    if(ok){
      form.dataset.revision=String(current.revision);
      const meta=dialog.querySelector('.item-meta');
      if(meta&&control.name==='status')meta.dataset.itemState=control.value;
      control.defaultValue=control.value;
      if(control instanceof HTMLSelectElement)for(const option of control.options)option.defaultSelected=option.selected;
      render();
      if(control.name==='assignee'&&!dirty){
        itemModal(id);
        const next=dialog.querySelector('.item-core-feedback');
        if(next)next.textContent='Zuständigkeit gespeichert.';
      }else feedback.textContent='Gespeichert.';
    }else{
      control.value=control instanceof HTMLSelectElement?[...control.options].find(option=>option.defaultSelected)?.value||'':control.defaultValue;
      feedback.textContent='Änderung nicht gespeichert.';
    }
  }finally{
    itemCoreSaving=false;
    controls.forEach(input=>input.disabled=false);
  }
}
let itemCoreSaving=false, itemReturnFocus=null;
function rememberItemOpener(button){
  if(dialog.contains(button))return;
  const itemId=button.dataset.id;
  itemReturnFocus={button,itemId,projectId,view};
}
function restoreItemOpener(){
  const previous=itemReturnFocus;
  itemReturnFocus=null;
  if(!previous||previous.projectId!==projectId||previous.view!==view)return;
  const target=previous.button.isConnected?previous.button:
    [...app.querySelectorAll('[data-action="item"][data-id]')].find(button=>button.dataset.id===previous.itemId);
  target?.focus({preventScroll:true});
}
function mayLeaveItem(){
  if(itemCoreSaving||dialog.querySelector('[data-autobusy],[data-saving-record]')){notify('Die Änderung wird noch gespeichert.');return false;}
  const draft=[...dialog.querySelectorAll('.item-chat-reply-form textarea')].some(input=>input.value.trim());
  return (!dialog.querySelector('#item-form[data-dirty]')&&!draft)||window.confirm('Ungespeicherte Änderungen oder Antworten verwerfen?');
}
function slackLink(){
 const channel=project()?.slackChannel;
 return channel?'<a class="entity-link nb-slack" target="_blank" rel="noopener noreferrer" href="https://slack.com/app_redirect?channel='+encodeURIComponent(channel)+'">Slack-Kanal öffnen '+icon('arrow')+'</a>':'';
}
function itemConversation(item){
  const channels=new Map(current.data.channels.filter(entry=>entry.projectId===projectId).map(entry=>[entry.id,entry]));
  const notes=current.data.messages.filter(entry=>entry.itemRefs?.includes(item.id)&&channels.has(entry.channelId));
  const comments=item.comments||[];
  const canComment=!project().closedAt&&(stEdit()||project().memberIds?.includes(actor));
  const parents=new Map(notes.map(entry=>[entry.id,entry]));
  return '<aside class="item-conversation" aria-label="Kommentare zum Item">'+
    '<div class="nb-share">'+stBtn('copyLink','Item-Link kopieren',item.id)+slackLink()+'</div>'+
    (canComment?'<form class="item-chat-reply-form nb-comment" data-message=""><textarea name="text" required maxlength="3800" placeholder="Kommentar schreiben …" aria-label="Kommentar"></textarea><small>Für das Projektteam</small><button class="button primary">Kommentieren</button></form>':'')+
    '<div class="item-conversation-head"><h3>'+icon('chat')+' Kommentare</h3><span class="muted">'+(comments.length+notes.length)+'</span></div>'+
    [...comments].reverse().map(c=>'<article class="mention"><small>'+personLink(c.actor)+' / '+e(new Date(c.at).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'}))+'</small><p>'+e(c.body)+'</p>'+(c.body.includes('@')?descriptionLinks(c.body):'')+'</article>').join('')+
    (notes.length?notes.map(entry=>{
      const parent=parents.get(entry.replyToId);
      return '<article class="mention" data-item-message="'+e(entry.id)+'"><small>#'+e(channels.get(entry.channelId).name)+' / '+personLink(entry.authorId)+'</small>'+
        (parent?'<small class="chat-reply-context">Antwort auf '+personLink(parent.authorId)+'</small>':'')+
        '<p>'+formatChatBody(entry,items())+'</p><div class="item-chat-actions">'+
        b('Antworten','item-chat-reply','data-id="'+e(entry.id)+'" aria-expanded="false"','text-button')+
        b('Zum Kanal','mention','data-id="'+e(entry.channelId)+'" data-message="'+e(entry.id)+'"','text-button')+'</div></article>';
    }).join(''):comments.length?'':'<p class="muted">Noch keine Kommentare zu diesem Item.</p>')+
    '</aside>';
}
function itemActivity(item){
 return '<section class="nb-activity">'+((item.activity||[]).slice().reverse().map(entry=>
  '<article>'+avatar(entry.actor)+'<div>'+personLink(entry.actor)+'<small>'+e(entry.at?new Date(entry.at).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'}):'')+'</small><p>'+linkedText(activityLabel(entry.action))+'</p></div></article>'
 ).join('')||'<p class="muted">Noch keine Aktivität.</p>')+'</section>';
}
function itemPane(tab){
 dialog.dataset.pane=tab;
 for(const btn of dialog.querySelectorAll('[data-st=itemPane]'))btn.setAttribute('aria-pressed',String(btn.dataset.key===tab));
 const layout=dialog.querySelector('.detail-layout');
 if(layout)layout.scrollTop=0;
}
function closeItemReply(form){
  const button=form.closest('[data-item-message]')?.querySelector('[data-action="item-chat-reply"]');
  form.remove();
  button?.setAttribute('aria-expanded','false');
  button?.focus({preventScroll:true});
}
function openItemReply(button){
  const article=button.closest('[data-item-message]');
  const existing=article.querySelector('form');
  if(existing){existing.elements.text.focus();return;}
  const message=current.data.messages.find(entry=>entry.id===button.dataset.id);
  if(!message)return;
  button.setAttribute('aria-expanded','true');
  article.insertAdjacentHTML('beforeend','<form class="item-chat-reply-form" data-dirty="1" data-message="'+e(message.id)+'" data-channel="'+e(message.channelId)+'">'+
    '<label><span class="sr-only">Antwort an '+e(name(message.authorId))+'</span>'+
    '<textarea name="text" rows="2" placeholder="Antwort schreiben …" maxlength="4000" required></textarea></label>'+
    '<div class="item-chat-actions"><button class="button primary">Senden</button>'+b('Abbrechen','item-chat-cancel','','text-button')+'</div></form>');
  article.querySelector('textarea').focus();
}
function descriptionLinks(text){
  if(!text)return '';
  const refs=references(visibleProjects(),text,current.data.people);
  const links=new Set(splitReferences(text,refs,projectId).filter(part=>part.choices)
    .map(part=>linkText(part.text,part.choices,projectId)).filter(html=>html.includes('class="entity-link')));
  if(text.includes('@'))for(const row of searchableEntries().filter(x=>x.page&&text.includes('@'+x.title))){
   links.add(referenceMarkup(refKey(row),'@'+row.title));
  }
  return links.size?'<div class="description-links" aria-label="Verweise">'+[...links].join(' / ')+'</div>':'';
}
function installItemBlocks(i,editable){
 const main=dialog.querySelector('.detail-main'),form=main.querySelector('#item-form');
 const description=form.querySelector('.item-description');
 if(!description||projectAnchor(i)||['budget','stakeholders'].includes(i.type))return;
 form.prepend(description);
 if(i.subprojectId)dialog.querySelector('.item-eyebrow').append(' / '+stPartName(i.subprojectId));
 const area=description.querySelector('textarea');
 area.placeholder='Schreib etwas oder tippe / für Blöcke …';
 const resize=()=>{area.style.height='auto';area.style.height=Math.min(340,Math.max(62,area.scrollHeight+3))+'px'};
 area.addEventListener('input',resize);requestAnimationFrame(resize);
 const parts=[];
 const add=(id,label,node,filled)=>{
  if(node)parts.push({id,label,node,filled:!!filled});
 };
 const tasks=form.querySelector('.package-block');
 add('tasks','Aufgaben',tasks,i.type==='work_package'&&packageTasks(i.id).length);
 add('checks','Checkliste',form.querySelector('.item-checklist'),i.checklist?.length);
 const primary=form.querySelector('.item-work-fields');
 add('type',primary?.querySelector('h3')?.textContent,primary,(itemWorkFields[i.type]||[]).some(k=>Array.isArray(i[k])?i[k].length:i[k]));
 add('effort','Aufwand',form.querySelector('.effort'),i.estimateMinutes!=null||i.remainingMinutes!=null||i.actualMinutes||tasks&&effortParts(project(),i).allocated);
 add('start','Startdatum',dialog.querySelector('[data-item-core][name=startsOn]')?.closest('label'),i.startsOn);
 add('plan','Beziehungen und Planung',form.querySelector('.item-plan'),i.criticalPath||i.startsOn||project().links.some(l=>l.source===i.id||l.target===i.id));
 add('links','Anforderungen und Risiken',main.querySelector('.st-item'),i.requirementIds?.length||i.risks?.some(r=>!r.resolved));
 add('approval','Freigaben',main.querySelector('.linked-gates'),i.requiredApprovalIds?.length||project().links.some(l=>l.source===i.id&&items().some(a=>a.id===l.target&&a.type==='approval')));
 add('time','Zeit buchen',main.querySelector('.item-time'),false);
 add('settings','Tags und Kosten',main.querySelector('.item-advanced'),i.tagIds?.length||itemBudget(i).target||itemBudget(i).actual);
 const key='item-blocks:'+i.id;
 const prefs=stPref(key,{});
 const menu=document.createElement('details');
 menu.className='item-block-menu';
 menu.innerHTML='<summary>'+icon('plus-lg')+' Blöcke</summary><div></div>';
 const list=menu.querySelector('div');
 for(const part of parts){
  const {node,id,label}=part;
  node.hidden=!(prefs[id]??part.filled);
  const option=document.createElement('button');
  option.type='button';
  option.className='st-btn';
  const paint=()=>{
   option.setAttribute('aria-pressed',String(!node.hidden));
   option.innerHTML=icon(node.hidden?'plus-lg':'check')+e(label);
   option.title=node.hidden?'Einblenden':'Ausblenden, Inhalte beibehalten';
  };
  paint();
  option.onclick=()=>{
   node.hidden=!node.hidden;
   prefs[id]=!node.hidden;stStore(key,prefs);paint();
   menu.open=false;
   if(!node.hidden){
    if(node.matches('details'))node.open=true;
    if(id==='checks'&&editable&&!node.querySelector('.checklist-row'))node.querySelector('[data-action=check-add]').click();
    else node.querySelector('textarea:not([readonly]),input:not([type=hidden],[disabled],[readonly]),select:not([disabled]),summary,button')?.focus({preventScroll:true});
    node.scrollIntoView({block:'nearest'});
   }else menu.querySelector('summary').focus();
  };
  list.append(option);
 }
 main.append(menu);
 menu.ontoggle=()=>{if(menu.open)menu.scrollIntoView({block:'nearest'})};
 menu.onkeydown=ev=>{
  if(ev.key==='Escape'){ev.preventDefault();menu.open=false;area.focus()}
  if(['ArrowDown','ArrowUp'].includes(ev.key)){
   ev.preventDefault();
   const opts=[...list.children],pos=opts.indexOf(document.activeElement);
   opts[(pos+(ev.key==='ArrowDown'?1:-1)+opts.length)%opts.length].focus();
  }
 };
 area.addEventListener('keydown',ev=>{
  if(ev.key!=='/'||ev.isComposing||ev.ctrlKey||ev.metaKey||!/(^|\n)\s*$/.test(area.value.slice(0,area.selectionStart)))return;
  ev.preventDefault();menu.open=true;
  (list.querySelector('[aria-pressed=false]')||list.firstElementChild)?.focus();
 });
 form.addEventListener('invalid',ev=>{
  const part=parts.find(p=>p.node.contains(ev.target));
  if(part){part.node.hidden=false;if(part.node.matches('details'))part.node.open=true}
 },true);
}
function itemModal(id) {
  const i=items().find(i=>i.id===id);
  if (!i) return;
  const sameItem=modal?.kind==='item'&&modal.id===id;
  const pane=sameItem?dialog.dataset.pane||'details':'details';
  const expanded=sameItem&&dialog.classList.contains('nb-expanded');
  const scroll=sameItem?dialog.querySelector('.detail-layout')?.scrollTop:0;
  const openSections=sameItem?[...dialog.querySelectorAll('details')].map(section=>section.open):[];

  modal={kind:'item',id};

  const ownerLink = project().links.find(link=>link.target===i.id&&link.type==='contains'&&items().some(parent=>parent.id===link.source&&parent.type==='work_package'));
  const owner = items().find(parent=>parent.id===ownerLink?.source);
  const assignmentAllowed = !['approval','charter','stakeholders','budget'].includes(i.type) && (actor==='lea'||(i.type==='task'&&owner?.responsible===actor));
  const editable=actor==='lea'||[i.assignee,i.responsible,i.projectLead].includes(actor)||assignmentAllowed;
  const critical=projectAnchor(i)||i.criticalPath===true;
  const criticalControl='<label class="check critical-path-toggle"><input type="checkbox" name="criticalPath" form="item-form" '+
    (critical?'checked ':'')+(!editable||projectAnchor(i)?'disabled ':'')+'>Kritischer Weg'+(projectAnchor(i)?' <small>Immer aktiv</small>':'')+'</label>';
  const completion=i.type==='work_package'&&editable&&i.status!=='done'
    ?'<div class="item-completion">'+b('Als erledigt markieren','complete-work-package','','button primary')+'</div>':'';
  const checks=i.checklist||[];
  const checklist='<section class="checklist-section item-checklist"><div class="planning-head"><h3>Checkliste</h3>'+
    (editable?b(bootstrapIcon('plus-lg')+' Punkt hinzufügen','check-add','','button'):'')+'</div>'+
    '<div class="item-checklist-progress"><progress value="0" max="1" aria-label="Erledigte Checklistenpunkte"></progress><span></span></div>'+
    '<div id="checklist-items">'+checks.map(check=>checklistRow(check,editable)).join('')+'</div>'+
    (!checks.length?'<p class="muted item-checklist-empty">Noch keine Checklistenpunkte.</p>':'')+'</section>';
  const checklistFirst=!projectAnchor(i)&&!['stakeholders','budget'].includes(i.type);
  const primary=reviewFields(i,editable,true);
  const sprintClosure=i.type==='sprint'&&i.sprintClosure?'<section class="item-decision item-decision-done"><h3>Sprint abgeschlossen</h3>'+sprintClosureMarkup(i)+sprintClosureHistory(i)+'</section>':'';
  const approval=i.approval?approvalBody(i):i.type==='charter'?'<section class="item-decision"><h3>Sponsor-Freigabe</h3>'+
    (i.sponsorId&&editable?b('Zur Freigabe einreichen','charter-submit','','button'):'<p>Für die Freigabe wird ein Sponsor benötigt.</p>')+'</section>':'';
  const gates=!i.approval&&i.type!=='charter'?relatedApproval(i):'';
  const linkedApproval=gates?'<div class="linked-gates">'+gates+'</div>':'';
  const description=i.description||editable?'<section class="item-description"><label>Beschreibung<textarea name="description" rows="'+(i.description?3:2)+'" maxlength="10000" placeholder="Beschreibung hinzufügen" '+(editable?'':'readonly')+'>'+e(i.description||'')+'</textarea></label>'+descriptionLinks(i.description)+'</section>':'';
  const heading='<div class="item-heading-copy" tabindex="-1" autofocus><div class="item-eyebrow">'+icon(typeIcons[i.type])+e(typeNames[i.type])+'</div>'+
    (editable?'<input class="item-title-input" form="item-form" name="title" aria-label="Item-Titel" required maxlength="180" value="'+e(i.title)+'">':'<div class="item-title-display">'+e(i.title)+'</div>')+'</div>';
  const form='<form id="item-form" class="item-work-form">'+
    (editable?'':'<input type="hidden" name="title" value="'+e(i.title)+'">')+
    (i.type==='work_package'?'<div class="package-block">'+packageTasksDetail(i)+completion+'</div>':'')+storyEpicField(i,editable)+primary+effortFields(i,editable)+
    (i.type==='charter'?charterFields(i,editable):(projectAnchor(i)||i.type==='sprint_goal')?goalFields(i,editable):'')+
    (i.type==='stakeholders'?b('Stakeholdermap öffnen','stakeholder-map','data-id="'+e(i.id)+'"','button'):'')+
    (checklistFirst?checklist:'')+description+
    (checklistFirst?'':'<details class="item-disclosure"><summary>Checkliste'+(checks.length?' ('+checks.length+')':'')+'</summary>'+checklist+'</details>')+
    '<details class="item-disclosure item-plan"><summary>Beziehungen und Planung</summary>'+criticalControl+
      dependencyFields(i,editable&&i.type!=='budget')+reviewFields(i,editable)+'</details></form>';
  const notice=itemConversation(i)+itemActivity(i);
  const tabs='<nav class="nb-tabs" aria-label="Item-Details">'+[['details','Details'],['activity','Aktivität'],['conversation','Kommentare']].map(([key,title])=>stBtn('itemPane',title,key)).join('')+'</nav>';
  const controls=session?.shared&&session.leader!==actor?'<footer class="walk-bar"><span>'+e(session.label)+' ('+(session.index+1)+' / '+session.queue.length+')</span><span>Moderation: '+personLink(session.leader)+'</span></footer>':session?'<footer class="walk-bar"><span>'+e(session.label)+' <strong>'+(session.index+1)+' / '+session.queue.length+'</strong></span><div>'+b(bootstrapIcon('arrow-left')+' Zurück','previous',session.index===0?'disabled':'','button')+b(session.index===session.queue.length-1?'Beenden':'Weiter →','next','','button primary')+'</div>'+b('Ans Ende stellen','defer',session.index===session.queue.length-1?'disabled':'','button')+'</footer>':'';
  const competency=missingCompetencyTags(current.data,i);
  const warning=competency.length?'<p class="warning">Kompetenz prüfen: '+e(competency.map(tag=>tag.name).join(', '))+'</p>':'';
  const showApprovalWithWork=!!linkedApproval;
  const advanced='<details class="item-disclosure item-advanced"><summary>Tags, Kosten und weitere Einstellungen</summary>'+
    itemHeaderTags(i,editable)+costsMarkup(i)+(showApprovalWithWork?'':linkedApproval)+'</details>';
  const footer=editable?'<footer class="item-footer">'+
    (editable?'<span class="item-save-state muted" aria-live="polite"></span><button form="item-form" class="button primary">Details speichern</button>':'')+
    (editable&&canCreateProjectItem(current.data,project(),actor)?b('Archivieren','archive-item','data-id="'+e(i.id)+'"','text-button'):'')+'</footer>':'';
  showModal(i.title,tabs+'<div class="detail-layout"><div class="item-meta" data-item-state="'+e(i.status)+'">'+itemHeaderFields(i,editable,assignmentAllowed)+
    (editable?'':'<p class="muted item-access-note">Details schreibgeschützt</p>')+'</div>'+
    '<div class="detail-main">'+dependencyHint(i)+warning+sprintClosure+approval+
    (i.type==='deliverable'?linkedApproval:'')+
    (i.type==='charter'?charterGateways(i):'')+(i.type==='increment'?incrementDoneTemplate(i,editable):'')+
    form+noteBacklinks(i)+stItem(i)+(['task','work_package'].includes(i.type)&&!project().closedAt?'<details class="item-disclosure item-time"><summary>Zeit buchen</summary>'+b(myTimer()?'Timer anzeigen':'Timer starten','timer-item','data-id="'+e(i.id)+'"','button')+bookingForm('time',i.id)+'</details>':'')+(showApprovalWithWork&&i.type!=='deliverable'?linkedApproval:'')+advanced+'</div>'+notice+'</div>'+footer+controls,true,heading+stBtn('expandItem',icon('arrows-fullscreen'),'','nb-expand','Detailansicht vergrößern'));
  dialog.classList.toggle('nb-expanded',expanded);
  dialog.querySelector('.nb-expand').setAttribute('aria-pressed',String(expanded));
  itemPane(pane);
  installItemBlocks(i,editable);
  [...dialog.querySelectorAll('details')].forEach((section,index)=>{if(openSections[index])section.open=true;});
  paintItemHeaderTags(dialog.querySelector('.item-header-tags'));
  paintItemChecklist();
  if(scroll)dialog.querySelector('.detail-layout').scrollTop=scroll;
}
function scheduleItemStructure(){
 dialog.querySelector('#item-form [name=description]')?.dispatchEvent(new Event('input',{bubbles:true}));
}
function paintItemChecklist(){
  const section=dialog.querySelector('.item-checklist');
  if(!section)return;
  const checks=[...section.querySelectorAll('input[type="checkbox"]')];
  const count=checks.filter(check=>check.checked).length;
  const progress=section.querySelector('progress');
  progress.max=Math.max(1,checks.length);
  progress.value=count;
  progress.parentElement.hidden=!checks.length;
  progress.nextElementSibling.textContent=count+' von '+checks.length+' erledigt';
  const empty=section.querySelector('.item-checklist-empty');
  if(empty)empty.hidden=Boolean(checks.length);
}

let assetTab='project',assetState={folder:null,search:'',progress:''};
function viewingAssets(){return studioPanel==='files'||(project()?section==='files':page==='files');}
function resetAssets(tab){
  clearFilePreview();
  assetTab=tab;
  assetState={folder:null,search:'',progress:''};
}
function activeLibrary(){
  const libraries=assetLibraries(current.data,projectId);
  return libraries.find(lib=>lib.id===assetTab)||libraries[0];
}
function projectFilesMarkup(resultsOnly=false){
  const library=activeLibrary();
  return assetBrowser({data:current.data,library,state:assetState,resultsOnly,
    manageable:!library.external&&companyCan(current.data,actor,library.id==='project'?'projectAssets':'sharedAssets'),
    editable:!library.external&&(library.id==='project'||companyCan(current.data,actor,'sharedAssets')),
    e,b,icon,preview:filePreview?filePreviewMarkup():'',previewId:filePreview?.id,person:name});
}
function fileQuery(asset){
  const params=libraryQuery(localLibrary(asset),asset.projectId);
  params.set('id',asset.id);
  return params;
}
let assetDrag=null;
function assetSelection(row){
  const {assetKind:kind,assetId:id}=row.dataset;
  const {id:library,projectId:project}=activeLibrary();
  const tree=assetTree(current.data,library,project,kind,id);
  if(!tree)return null;
  return {tree,kind,id,library,project,revision:current.revision,person:actor};
}
function openAssetMenu(button){
  const selection=assetSelection(button.closest('[data-asset-id]'));
  if(!selection)return;
  const menu=document.createElement('div');
  menu.className='asset-menu';
  menu.setAttribute('popover','auto');
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label',selection.tree.title);
  menu.innerHTML=[['rename','pencil','Umbenennen'],['move','moveFolder','Verschieben'],['delete','trash','Löschen']]
    .map(([op,symbol,label])=>'<button type="button" role="menuitem" data-operation="'+op+'">'+icon(symbol)+label+'</button>').join('');
  app.append(menu);
  button.setAttribute('aria-expanded','true');
  menu.addEventListener('toggle',event=>{
    if(event.newState==='closed'){
      button.setAttribute('aria-expanded','false');
      menu.remove();
    }
  });
  menu.addEventListener('click',event=>{
    const action=event.target.closest('button')?.dataset.operation;
    if(!action)return;
    menu.hidePopover();
    assetEditDialog(selection,action);
  });
  menu.addEventListener('keydown',event=>{
    if(event.key==='Escape'){menu.hidePopover();button.focus();}
    if(event.key==='Tab'){menu.hidePopover();return;}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
    event.preventDefault();
    const choices=[...menu.children];
    const index=choices.indexOf(document.activeElement);
    choices[event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowDown'?1:2))%3].focus();
  });
  menu.showPopover();
  const rect=button.getBoundingClientRect();
  menu.style.left=Math.max(6,rect.right-menu.offsetWidth)+'px';
  menu.style.top=Math.max(6,rect.bottom+menu.offsetHeight+6>innerHeight?rect.top-menu.offsetHeight-4:rect.bottom+4)+'px';
  menu.firstElementChild.focus({preventScroll:true});
  const close=()=>menu.hidePopover();
  const controller=new AbortController();
  menu.addEventListener('beforetoggle',ev=>{if(ev.newState==='closed')controller.abort();});
  window.addEventListener('resize',close,{signal:controller.signal});
  document.addEventListener('scroll',close,{capture:true,signal:controller.signal});
}
function assetEditDialog(selection,action){
  const {tree,kind}=selection;
  const folder=kind==='folder';
  const label={rename:'Umbenennen',move:'Verschieben',delete:'Löschen'}[action];
  const heading=(folder?'Ordner':'Datei')+' '+label.toLowerCase();
  let body='';
  if(action==='rename'){
    body='<label>Neuer Name<input name="name" maxlength="'+(folder?120:200)+'" value="'+e(tree.title)+'" required autofocus></label>';
  }else if(action==='move'){
    const byId=new Map(tree.folders.map(f=>[f.id,f]));
    const targets=[{id:null,name:activeLibrary().title},...tree.folders.filter(f=>!tree.subtree.has(f.id)).map(f=>{
      const path=[f.name];
      for(let p=byId.get(f.parentId);p;p=byId.get(p.parentId))path.unshift(p.name);
      return {id:f.id,name:path.join(' / ')};
    }).sort((a,b)=>a.name.localeCompare(b.name,'de'))].filter(f=>f.id!==tree.parent);
    if(!targets.length)return notify('Lege zuerst einen weiteren Zielordner an.');
    body='<p>'+e(tree.title)+'</p><label>Zielordner<select name="folder" autofocus>'+
      targets.map(f=>'<option value="'+e(f.id||'')+'">'+e(f.name)+'</option>').join('')+'</select></label>';
  }else{
    const count=tree.roots.size;
    const contents=[count===1?'eine Datei':count+' Dateien',(tree.subtree.size-1)+' Unterordner'];
    const details=folder?(count||tree.subtree.size>1?'Das betrifft '+contents.filter((_,i)=>i?tree.subtree.size>1:count).join(' und ')+(count?' einschließlich aller Dateiversionen.':'.'):'Der Ordner ist leer.'):
      tree.versions.length>1?'Alle '+tree.versions.length+' Versionen werden gelöscht.':'';
    body='<p>„'+e(tree.title)+'“ endgültig löschen?</p>'+(details?'<p>'+details+'</p>':'');
  }
  clearFilePreview();paintFilePreview();
  modal={kind:'asset-edit',selection,action};
  showModal(heading,'<form id="asset-edit-form" class="panel-body">'+body+'<div class="button-row">'+
    b('Abbrechen','close',action==='delete'?'autofocus':'','button')+'<button type="submit" class="button '+(action==='delete'?'asset-danger':'primary')+'">'+label+'</button></div></form>');
  if(action==='rename'){
    const input=dialog.querySelector('[name=name]');
    const dot=input.value.lastIndexOf('.');
    input.setSelectionRange(0,!folder&&dot>0?dot:input.value.length);
  }
}
async function editAsset(selection,action,fields,form){
  const {person,revision,kind,id,library,project}=selection;
  try{
    if(person!==actor||!current)return;
    const response=await workspaceFetch('/api/project-file?'+libraryQuery(library,project),{
      method:'PATCH',headers:{'Content-Type':'application/json','x-demo-person':person},
      body:JSON.stringify({action,kind,id,revision,...fields})
    });
    const data=await response.json();
    if(person!==actor||!current)return;
    if(!response.ok)return notify(data.error);
    if(data.revision>=current.revision)current=data;
    if(form?.isConnected&&dialog.open)closeModal();
    clearFilePreview();
    if(action==='rename'&&viewingAssets())assetState.search='';
    render();
    notify({move:'Verschoben.',rename:'Umbenannt.',delete:'Gelöscht.'}[action],'success');
  }catch{notify('Die Änderung konnte nicht gespeichert werden.');}
}
function endAssetDrag(){
  assetDrag=null;
  app.querySelectorAll('.asset-lifted,.asset-target').forEach(el=>el.classList.remove('asset-lifted','asset-target'));
}
app.addEventListener('dragstart',event=>{
  const row=event.target.closest('[data-asset-id][draggable=true]');
  if(!row)return;
  assetDrag=assetSelection(row);
  if(!assetDrag)return;
  event.dataTransfer.effectAllowed='move';
  event.dataTransfer.setData('application/x-gridpm-asset',assetDrag.id);
  row.classList.add('asset-lifted');
});
function assetTarget(event){
  const target=event.target.closest('[data-asset-kind="folder"],.asset-crumb');
  if(!target||!assetDrag)return;
  const id=target.dataset.assetId||target.dataset.id||null;
  if(id===assetDrag.tree.parent||assetDrag.tree.subtree.has(id))return;
  return {target,id};
}
app.addEventListener('dragover',event=>{
  if(!assetDrag)return;
  const dest=assetTarget(event);
  const old=app.querySelector('.asset-target');
  if(old!==dest?.target)old?.classList.remove('asset-target');
  if(!dest)return;
  event.preventDefault();
  event.dataTransfer.dropEffect='move';
  dest.target.classList.add('asset-target');
});
app.addEventListener('drop',event=>{
  if(!assetDrag)return;
  event.preventDefault();
  const dest=assetTarget(event), selection=assetDrag;
  endAssetDrag();
  if(dest)editAsset(selection,'move',{folder:dest.id});
});
document.addEventListener('dragend',()=>{if(assetDrag)endAssetDrag();});
function assetDestination(){
  const library=activeLibrary();
  const params=libraryQuery(library.id,library.projectId);
  if(assetState.folder)params.set('folder',assetState.folder);
  return params;
}
async function saveAsset(params,file,person){
  const response=await workspaceFetch('/api/project-file?'+params,{method:'POST',
    headers:{'Content-Type':file?'application/octet-stream':'application/json','x-demo-person':person},
    body:file||'{}'});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'Speichern fehlgeschlagen.');
  if(current&&actor===person&&data.revision>=current.revision)current=data;
}
async function uploadAssets(files,rootId){
  const state=assetState, person=actor;
  if(!files.length)return;
  if(state.progress)return notify('Ein Upload läuft bereits. Warte, bis er abgeschlossen ist.');
  if(demoSession)return notify('Datei-Uploads sind in der Demo deaktiviert.');
  const params=assetDestination();
  if(rootId){
    const root=current.data.assets.find(a=>a.id===rootId);
    if(!root)return;
    params.set('root',rootId);
    if(root.folderId)params.set('folder',root.folderId);
  }
  const failures=[];
  for(const [index,file] of files.entries()){
    if(!current||actor!==person)break;
    state.progress='Hochladen ('+(index+1)+' von '+files.length+') – '+file.name;
    const progress=app.querySelector('.asset-progress');
    if(state===assetState&&progress)progress.textContent=state.progress;
    try{
      if(!file.size)throw new Error('Die Datei ist leer.');
      if(file.size>10*1024*1024)throw new Error('Die Datei überschreitet 10 MB.');
      params.set('name',file.name);
      await saveAsset(params,file,person);
    }catch(error){failures.push(file.name+' – '+error.message);}
  }
  state.progress='';
  if(!current||actor!==person)return;
  if(state===assetState&&viewingAssets()){
    if(failures.length<files.length)state.search='';
    render();
  }
  if(failures.length)notify(failures.slice(0,3).join(' / ')+(failures.length>3?' und '+(failures.length-3)+' weitere Fehler':''));
  else notify(rootId?'Neue Version gespeichert.':files.length===1?'Datei hochgeladen.':files.length+' Dateien hochgeladen.','success');
}
app.addEventListener('change',event=>{
  if(event.target.id!=='asset-picker')return;
  const input=event.target;
  uploadAssets([...input.files],input.dataset.root);
  input.value='';
});
app.addEventListener('input',event=>{
  if(event.target.id!=='asset-search')return;
  assetState.search=event.target.value;
  app.querySelector('#asset-results').innerHTML=projectFilesMarkup(true);
});
app.addEventListener('dragover',event=>{
  const zone=event.target.closest('.asset-drop');
  if(!zone||!event.dataTransfer.types.includes('Files'))return;
  event.preventDefault();
  event.dataTransfer.dropEffect='copy';
  zone.classList.add('dragging');
});
app.addEventListener('dragleave',event=>{
  const zone=event.target.closest('.asset-drop');
  if(zone&&!zone.contains(event.relatedTarget))zone.classList.remove('dragging');
});
app.addEventListener('drop',event=>{
  const zone=event.target.closest('.asset-drop');
  if(!zone||!event.dataTransfer.types.includes('Files'))return;
  event.preventDefault();
  zone.classList.remove('dragging');
  if([...event.dataTransfer.items].some(i=>i.webkitGetAsEntry?.()?.isDirectory))return notify('Bitte ziehe einzelne Dateien in den Upload-Bereich.');
  uploadAssets([...event.dataTransfer.files]);
});
let filePreview=null;
function clearFilePreview(){
  filePreview?.controller.abort();
  if(filePreview?.url)URL.revokeObjectURL(filePreview.url);
  filePreview=null;
}
function filePreviewMarkup(){
  if(!filePreview)return '<h3>Vorschau</h3><p>Wähle eine Datei aus der Liste aus.</p>';
  const {title,version,status,type,url,content,truncated}=filePreview;
  let body='<p role="status">'+e(status)+'</p>';
  if(type==='text')body='<pre tabindex="0">'+e(content)+'</pre>'+(truncated?'<p>Die Vorschau zeigt nur den Anfang der Datei.</p>':'');
  if(type==='pdf')body='<iframe title="'+e(title)+'" src="'+e(url)+'"></iframe>';
  if(type==='image')body='<img alt="'+e(title)+'" src="'+e(url)+'">';
  return b(icon('closeX'),'asset-close','aria-label="Vorschau schließen"','icon-button asset-close')+'<h3>'+e(title)+'</h3>'+(version?'<p>Version '+e(version)+'</p>':'')+body;
}
function paintFilePreview(){
  const pane=app.querySelector('.file-preview');
  if(!pane)return;
  pane.hidden=!filePreview;
  pane.innerHTML=filePreview?filePreviewMarkup():'';
  app.querySelectorAll('[data-action="preview-project-file"]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.id===filePreview?.id));
  });
}
function filePreviewType(bytes,filename){
  const prefix=String.fromCharCode(...bytes.subarray(0,12));
  if(prefix.startsWith('%PDF-'))return 'application/pdf';
  if(prefix.startsWith('\x89PNG\r\n\x1a\n'))return 'image/png';
  if(prefix.startsWith('\xff\xd8\xff'))return 'image/jpeg';
  if(/^GIF8[79]a/.test(prefix))return 'image/gif';
  if(prefix.startsWith('RIFF')&&prefix.slice(8)==='WEBP')return 'image/webp';
  if(/\.(txt|md|csv|tsv|json|log)$/i.test(filename)&&!bytes.subarray(0,8192).includes(0))return 'text/plain';
  return null;
}
function assetDisplayName(asset){
  const older=asset.rootId&&current.data.assets.some(f=>f.rootId===asset.rootId&&f.version>asset.version);
  return older?asset.filename:asset.baseTitle||asset.filename||asset.title;
}
async function previewProjectFile(id){
  const asset=current.data.assets.find(entry=>entry.id===id);
  if(!asset)return;
  clearFilePreview();
  const controller=new AbortController();
  const preview={id,controller,title:assetDisplayName(asset),version:asset.version,
    status:asset.provider==='upload'?'Vorschau wird geladen …':'Für diesen Eintrag ist keine Datei hinterlegt.'};
  filePreview=preview;
  paintFilePreview();
  if(asset.provider!=='upload')return;
  try{
    const query=fileQuery(asset);
    const response=await workspaceFetch('/api/project-file?'+query,{headers:{'x-demo-person':actor},signal:controller.signal});
    if(!response.ok)throw new Error('Datei nicht verfügbar');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(filePreview!==preview)return;
    const mime=filePreviewType(bytes,asset.filename);
    if(mime==='text/plain'){
      const limit=200000;
      preview.type='text';
      preview.truncated=bytes.length>limit;
      preview.content=new TextDecoder().decode(bytes.subarray(0,limit),{stream:preview.truncated});
    }else if(mime){
      preview.type=mime==='application/pdf'?'pdf':'image';
      preview.url=URL.createObjectURL(new Blob([bytes],{type:mime}));
    }else{
      preview.status='Für dieses Dateiformat gibt es keine Vorschau. Du kannst die Datei herunterladen.';
    }
  }catch{
    if(filePreview!==preview)return;
    preview.status='Die Vorschau konnte nicht geladen werden. Wähle die Datei erneut aus.';
  }
  paintFilePreview();
}
async function downloadProjectFile(id) {
  const asset=current.data.assets.find(entry=>entry.id===id);
  if(!asset)return;
  try{
    const query=fileQuery(asset);
    const response=await workspaceFetch('/api/project-file?'+query,{headers:{'x-demo-person':actor}});
    if(!response.ok){notify((await response.json()).error);return;}
    const href=URL.createObjectURL(await response.blob());
    const anchor=document.createElement('a');
    anchor.download=assetDisplayName(asset);
    anchor.href=href;
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
  }catch{notify('Die Datei konnte nicht abgerufen werden.');}
}
function projectLocalInvite() {
  const members=projectPeople(current.data,project());
  modal={kind:'local-invite'};
  showModal('Projektperson einladen','<form id="local-invite-form" class="panel-body"><label>Person<select name="personId" required><option value="">Auswählen</option>'+
    members.filter(person=>person.id!=='lea').map(person=>'<option value="'+e(person.id)+'">'+e(person.name)+'</option>').join('')+
    '</select></label><button class="button primary">Einladungscode erstellen</button><div id="local-invite-result"></div></form>');
}
function showLocalLogin() {
  clearSavedViews();
  noticeActor=null;sideNotices=[];
  current=null;
  closeModal();
  app.className='';
  app.innerHTML='<main class="panel-body local-login"><img class="on-light" src="/brand/gridpm_wordm_dark.svg" alt="gridPM" width="140"><img class="on-dark" src="/brand/gridpm_wordm_light.svg" alt="gridPM" width="140"><h1>Anmelden</h1>'+
    '<form id="local-login-form"><label>Einladungscode<input name="code" type="password" autocomplete="one-time-code" autofocus required></label>'+
    '<button class="button primary">Anmelden</button></form></main>';
}
function openSection(id,selectedWorkflow=null,fromRail=false){
  if(!fromRail&&section!==id)activeBlock='';
  if(project()&&!fromRail&&studioTypes[id]){
    const matches=stModules().filter(m=>m.type===id);
    const target=matches.find(m=>m.id===studioId)||matches.find(m=>!moduleScope(m))||matches[0];
    if(section!==id&&target&&moduleScope(target)&&!['requirements','risks'].includes(id))stUnscope=target.id;
    studioId=target?.id||'';
    previewModule=target&&paperTypes.has(id)&&!pageViews(target).includes('native')?target.id:'';
    if(target&&section!==id){
      stStore('visits',[target.id,...stPref('visits').filter(k=>k!==target.id)].slice(0,8));
      if(target.folder)stStore('closed',stClosed().filter(k=>k!==target.folder));
    }
  }
  if(dialog.open)closeModal();
  if(studioPanel===id)studioPanel='';
  if(id==='files')resetAssets('project');
  if(section!==id){calcView=null;subTab='';clearFilePreview();
    if(id==='artifacts')itemListFilters.category='all';
  }
  section=id;
  selectedFlow=selectedWorkflow;
  render();
}
let watchState={},watchBusy=false;
function watch(){
 const user=[current.data.company.id,actor,demoSession?'demo':'app'].join('/');
 if(watchState.user!==user){
  let saved;
  try{saved=JSON.parse(sessionStorage.getItem('gridpm-clock/'+user))}catch{}
  watchState={user,open:!!saved?.open,choice:'',edit:saved?.edit,review:saved?.review,list:false};
 }
 return watchState;
}
function storeWatch(){
 const {user,open,edit,review}=watch();
 try{sessionStorage.setItem('gridpm-clock/'+user,JSON.stringify({open,edit,review}))}catch{}
}
const tracking=t=>!!t&&!t.pausedAt&&!t.stopped;
const timerMinutes=t=>Math.max(1,Math.round(timerElapsed(t)/60000));
function watchButton(){
 if(demoPreview)return '';
 const t=myTimer(),running=tracking(t);
 const title=t?.restUntil?(Date.now()<t.restUntil?'Pomodoro-Pause':'Nächste Runde starten'):running?'Zeiterfassung läuft':t?.pausedAt?'Zeiterfassung pausiert':t?.stopped?'Zeit zur Buchung prüfen':'Zeiterfassung';
 return '<button type="button" class="icon-button watch-toggle'+(running?' recording':t?.restUntil?' resting':'')+'" data-watch="toggle" aria-expanded="'+watch().open+'" aria-controls="quick-clock" aria-label="'+title+'" title="'+title+'">'+icon('stopwatch')+'</button>';
}
function assignedChoices(){
 return visibleProjects().sort((a,b)=>Number(b.id===projectId)-Number(a.id===projectId))
  .flatMap(p=>timerChoices(p,actor).map(item=>({p,item,key:JSON.stringify([p.id,item.id])})));
}
function watchPicker(selected,choices){
 const groups=new Map();
 for(const {p,item,key} of choices){
  if(!groups.has(p))groups.set(p,[]);
  groups.get(p).push('<option value="'+e(key)+'" '+(key===selected?'selected':'')+'>'+e(item.title)+'</option>');
 }
 return '<select aria-label="Arbeitspaket oder Aufgabe" name="choice"><option value="">Später zuweisen</option>'+
 [...groups].map(([p,options])=>'<optgroup label="'+e(p.title)+'">'+options.join('')+'</optgroup>').join('')+'</select>';
}
function watchControl(op,symbol,label,enabled=true){
 return '<button type="button" data-watch="'+op+'" aria-label="'+label+'" title="'+label+'" '+(!enabled||watchBusy?'disabled':'')+'>'+icon(symbol)+'</button>';
}
function watchList(choices){
 const w=watch(),rows=[...(current.data.pendingTimes||[]),...ledgerRows(null).filter(x=>x.personId===actor&&x.minutes&&!x.voidAt)]
  .sort((a,b)=>Number(!a.projectId)-Number(!b.projectId)||a.day.localeCompare(b.day)||a.at.localeCompare(b.at)).reverse();
 const day=w.day||berlinDateTime(new Date().toISOString()).slice(0,10);
 return '<form id="quick-time-form" class="watch-entry"><label>Datum<input required name="day" type="date" value="'+e(day)+'"></label>'+
 '<label>Item'+watchPicker(w.entry||'',choices)+'</label><label>Minuten<input type="number" min="1" max="1440" name="minutes" required value="'+e(w.minutes||'')+'"></label>'+
 '<button class="watch-book" '+(watchBusy?'disabled':'')+'>Speichern</button></form>'+
 '<div class="watch-rows">'+(rows.length?table(['Datum','Item','Dauer'],rows.map(row=>{
  const p=current.data.projects.find(p=>p.id===row.projectId);
  const title=!row.projectId?'<button type="button" class="watch-link watch-assign" data-watch="assign" data-entry="'+e(row.id)+'">Später zuweisen '+icon('chevron-down')+'</button>':
    e(p?.items.find(i=>i.id===row.itemId)?.title||'Gesamtes Projekt')+'<small>'+e(p?.title)+'</small>';
  return [e(formatDate(row.day)),title+(row.note?'<small class="watch-note">'+e(row.note)+'</small>':''),durationText(row.minutes)];
 })):'<p class="muted">Noch keine Zeiten erfasst.</p>')+'</div>';
}
const openTime=()=>current.data.pendingTimes?.find(x=>x.id===watch().edit);
function reviewState(row){
 const w=watch();
 if(w.review?.id!==row.id)w.review={id:row.id,note:row.note||'',minutes:row.minutes??timerMinutes(row),choice:''};
 return w.review;
}
function watchReview(row,choices,pending){
 const data=reviewState(row);
 const heading=pending?'<div class="watch-target">'+watchPicker(data.choice,choices)+'</div>':'';
 return '<form id="quick-review" data-entry="'+e(row.id)+'">'+heading+
 '<div class="watch-facts"><span>'+e(formatDate(row.day||berlinDateTime(row.started).slice(0,10)))+'</span><label><input aria-label="Minuten" name="reviewMinutes" type="number" min="1" max="1440" required value="'+e(data.minutes)+'"> Min.</label></div>'+
 '<textarea name="note" aria-label="Kommentar" maxlength="500" rows="2" placeholder="Woran hast du gearbeitet?">'+e(data.note)+'</textarea>'+
 '<div class="watch-buttons"><button type="button" data-watch="discard" class="watch-link">Verwerfen</button><button class="watch-book" '+(watchBusy?'disabled':'')+'>'+(pending?'Speichern':'Zeit buchen')+'</button></div></form>';
}
function focusDisplay(t,now=Date.now()){
 const rest=t?.restUntil>now;
 const left=rest?t.restUntil-now:t?.restUntil||!t?focusMs:t.focusUntil-(t.pausedAt?Date.parse(t.pausedAt):now);
 const seconds=Math.max(0,Math.ceil(left/1000));
 const clock=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 const phase=rest?'Pause':t?.restUntil?'Bereit':t?.pausedAt?'Pausiert':'Fokus';
 return '<strong>'+clock+'</strong><span class="'+(tracking(t)?'watch-live':'')+'">'+phase+'</span>';
}
function watchMarkup(){
 const w=watch();
 if(!w.open||demoPreview)return '';
 const t=myTimer(),running=tracking(t),paused=!!t?.pausedAt,stopped=!!t?.stopped;
 const choices=assignedChoices(),target=choices.find(c=>c.key===w.choice);
 const p=t?current.data.projects.find(p=>p.id===t.projectId):target?.p;
 const label=t?p?.items.find(i=>i.id===t.itemId)?.title||(t.itemId?'Item nicht verfügbar':p?'Gesamtes Projekt':'Später zuweisen'):'';
 const pending=openTime(),count=current.data.pendingTimes?.length||0;
 const focus=t?!!t.focusUntil:!!w.focus;
 const switcher=!t&&!pending&&!w.list?'<button type="button" data-watch="focus" aria-pressed="'+focus+'" title="Pomodoro · 25 Min. Fokus, 5 Min. Pause" aria-label="Pomodoro, 25 Minuten Fokus und 5 Minuten Pause">'+icon('hourglass-split')+'</button>':'';
 const face=focus?'<div class="watch-face" data-focus-clock>'+focusDisplay(t)+'</div>':'<div class="watch-face"><strong data-elapsed>'+elapsedTime(t)+'</strong>'+
 (running?'<span class="watch-live" role="status" aria-label="Zeiterfassung aktiv"></span>':paused?'<span>Pausiert</span>':'')+'</div>';
 const controls='<div class="watch-keys" role="group" aria-label="Stoppuhr">'+watchControl(paused?'resume':'start','play-fill',t?.restUntil?'Nächste Runde':paused?'Fortsetzen':'Start',paused||!t)+
 watchControl('pause','pause-fill','Pause',running)+watchControl('stop','stop-fill','Stopp',running||paused)+'</div>';
 const targetLine='<div class="watch-target">'+(t?'<strong>'+e(label)+'</strong>':watchPicker(w.choice,choices))+(p?'<small>'+e(p.title)+'</small>':'')+'</div>';
 const body=w.list?watchList(choices):pending?watchReview(pending,choices,true):targetLine+(stopped?watchReview(t,choices,false):face+controls);
 return '<aside id="quick-clock" class="'+(w.list?'watch-list':'')+'" aria-label="Zeiterfassung"><header>'+icon(w.list?'table':'stopwatch')+'<strong>'+(w.list?'Meine Zeiten':'Zeiterfassung')+'</strong>'+
 switcher+watchControl('min','dash-lg','Minimieren')+'</header>'+body+
 '<footer><button type="button" class="watch-link" data-watch="list">'+icon(w.list?'stopwatch':'table')+(w.list?'Zur Stoppuhr':'Listenerfassung'+(count?' ('+count+')':''))+'</button>'+
 ((w.list||pending||focus)&&t?'<span title="Arbeitszeit" data-elapsed>'+elapsedTime(t)+'</span>':'')+'</footer></aside>';
}
function paintWatch(){
 const top=app.querySelector('.watch-toggle');
 if(!top)return;
 top.outerHTML=watchButton();
 app.querySelector('#quick-clock')?.remove();
 app.insertAdjacentHTML('beforeend',watchMarkup());
}
function watchInput(ev){
 const field=ev.target;
 if(!field.closest('#quick-clock'))return;
 const w=watch();
 if(field.form?.id==='quick-review'){
  const row=openTime()||myTimer();
  if(!row||row.id!==field.form.dataset.entry)return;
  const draft=reviewState(row);
  if(field.name==='reviewMinutes')draft.minutes=field.value;
  if(field.name==='note')draft.note=field.value;
  if(field.name==='choice')draft.choice=field.value;
  storeWatch();
 }else if(field.name==='choice'){
  if(w.list)w.entry=field.value;
  else if(w.choice!==field.value){w.choice=field.value;storeWatch();paintWatch();app.querySelector('#quick-clock select')?.focus({preventScroll:true})}
 }else if(['minutes','day'].includes(field.name))w[field.name]=field.value;
}
document.addEventListener('change',watchInput);
document.addEventListener('input',ev=>{if(ev.target.matches('input,textarea'))watchInput(ev)});
function watchConfirm(message,action,accept){
 const form=app.querySelector('#quick-review,#quick-time-form');
 if(!form||app.querySelector('.ux-watch-check'))return;
 const box=document.createElement('div'),previous=document.activeElement;
 box.className='ux-watch-check';box.setAttribute('role','group');
 box.innerHTML='<span>'+e(message)+'</span><div class="watch-buttons"><button class="watch-link">Abbrechen</button><button class="watch-book">'+e(action)+'</button></div>';
 form.inert=true;form.after(box);
 const close=()=>{box.remove();form.inert=false;previous?.focus()};
 const [cancel,ok]=box.querySelectorAll('button');
 cancel.onclick=close;ok.onclick=()=>{close();accept()};
 box.onkeydown=ev=>{if(ev.key==='Escape'){ev.stopPropagation();close()}};
 cancel.focus();
}
async function watchSave(command){
 if(watchBusy)return;
 watchBusy=true;
 const w=watch();
 const host=app.querySelector('#quick-clock');
 if(host)host.inert=true;
 try{
  await briefQueue;await stFlush();
  if(w!==watch()||!await update(command,current.revision,false))return;
  const {action}=command;
  if(action==='timer_stop'&&!command.projectId)w.edit=command.timerId;
  if(action==='booking_add'||action==='time_save'&&!command.entryId){w.minutes='';w.entry=''}
  if(['time_assign','time_discard','time_save'].includes(action)){
   w.list=true;w.edit=null;w.review=null;
  }
  if(['timer_book','timer_cancel','timer_stop'].includes(action)){w.choice='';w.review=null}
  storeWatch();
  watchBusy=false;
  if(app.querySelector('.time-page,.st-desk')||(!project()&&page==='timebook'))render();
  else{
   paintWatch();
   if(!myTimer())app.querySelectorAll('[data-st=timer]').forEach(b=>b.remove());
   else app.querySelectorAll('[data-elapsed]').forEach(el=>el.textContent=elapsedTime(myTimer()));
  }
  if(action==='timer_stop')app.querySelector('#quick-review textarea')?.focus({preventScroll:true});
  if(['time_assign','timer_book','booking_add'].includes(action))notify('Zeit gebucht.','success');
 }finally{if(watchBusy){watchBusy=false;if(host&&!host.isConnected)paintWatch()}if(host)host.inert=false}
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-watch]');if(!btn||btn.disabled||watchBusy)return;
 const op=btn.dataset.watch,w=watch(),t=myTimer();
 if(op==='focus'&&!t){w.focus=!w.focus;paintWatch();return}
 if(['toggle','min','list','assign'].includes(op)){
  if(op==='list'){w.list=!w.list;w.edit=null}
  else if(op==='assign'){w.list=false;w.edit=btn.dataset.entry}
  else w.open=op==='toggle'&&!w.open;
  storeWatch();paintWatch();return;
 }
 if(op==='start'&&!t){
  const c=assignedChoices().find(c=>c.key===w.choice);
  return watchSave({action:'timer_start',projectId:c?.p.id??null,itemId:c?.item.id??null,assignedOnly:!!c,note:'',focus:!!w.focus});
 }
 if(op==='discard'){
  const cmd=openTime()?{action:'time_discard',entryId:w.edit,projectId:null}:t&&{action:'timer_cancel',projectId:t.projectId,timerId:t.id};
  if(cmd)return watchConfirm('Diese Zeit verwerfen?','Verwerfen',()=>watchSave(cmd));
  return;
 }
 if(!t)return;
 if(['resume','pause','stop'].includes(op))return watchSave({action:'timer_'+op,projectId:t.projectId,timerId:t.id});
});
document.addEventListener('submit',ev=>{
 const form=ev.target;
 if(!form.matches('#quick-review,#quick-time-form'))return;
 ev.preventDefault();ev.stopImmediatePropagation();
 const fields=new FormData(form),t=myTimer(),pending=openTime();
 const key=fields.get('choice'),c=assignedChoices().find(c=>c.key===key);
 if(key&&!c)return notify('Bitte die Zuordnung prüfen.');
 const target={projectId:c?.p.id??null,itemId:c?.item.id??null};
 let command;
 if(form.id==='quick-review'){
  if(form.dataset.entry!==(pending||t)?.id)return;
  const values={minutes:Number(fields.get('reviewMinutes')),note:fields.get('note')};
  if(pending)command={action:c?'time_assign':'time_save',entryId:pending.id,...target,day:pending.day,...values};
  else if(t?.stopped)command={action:'timer_book',timerId:t.id,projectId:t.projectId,itemId:t.itemId,day:berlinDateTime(t.started).slice(0,10),...values};
  else return;
 }else{
  command={action:c?'booking_add':'time_save',costTypeId:'labor',...target,minutes:Number(fields.get('minutes')),day:fields.get('day'),note:''};
 }
 if(command.action!=='time_save'&&needsTimeCheck(current.data,actor,command.day,false))
  return watchConfirm('Es gibt bereits Kalenderbuchungen. '+command.minutes+' Minuten zusätzlich buchen?','Zusätzlich buchen',()=>watchSave({...command,confirmSeparate:true}));
 watchSave(command);
},true);


function myTimer(){return focusTimer(current?.data.workTimers?.find(t=>t.personId===actor))}
function timeVisible(){return preferences.getItem('gridpm-time-'+actor+'-'+projectId)!=='off'||!!myTimer()}
function elapsedTime(t){
  const n=Math.floor(timerElapsed(t)/1000);
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':');
}
function tickWatch(){
  const t=myTimer();
  if(!t)return;
  if(t.focusUntil){
    const button=app.querySelector('.watch-toggle');
    if(t.restUntil&&button?.classList.contains('recording')){
      if(app.querySelector('#time-clock'))render();else paintWatch();
      notify('Fokuszeit beendet. Die Zeiterfassung pausiert.','success');
    }
    const clock=app.querySelector('[data-focus-clock]');
    if(clock)clock.innerHTML=focusDisplay(t);
    if(t.restUntil&&Date.now()>=t.restUntil&&button?.title==='Pomodoro-Pause'){
      button.outerHTML=watchButton();
      notify('Pause beendet. Du kannst die nächste Runde starten.','success');
    }
  }
  if(tracking(t)||t.restUntil)document.querySelectorAll('[data-elapsed]').forEach(el=>el.textContent=elapsedTime(t));
}
setInterval(tickWatch,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickWatch()});
function durationText(n){return Math.floor(n/60)+' h '+String(n%60).padStart(2,'0')+' min'}
function timePage(){
  const t=myTimer(), stopped=!!t?.stopped;
  const today=berlinDateTime(new Date().toISOString()).slice(0,10);
  const own=ledgerRows().filter(x=>x.personId===actor&&x.minutes&&!x.voidAt).sort((a,b)=>b.day.localeCompare(a.day)||b.at.localeCompare(a.at));
  const sum=own.reduce((n,x)=>n+(x.day===today?x.minutes:0),0);
  const choices=items().filter(i=>['work_package','task'].includes(i.type));
  const picker='<label>Arbeitspaket oder Aufgabe<select name="itemId"><option value="">Gesamtes Projekt</option>'+
    ['work_package','task'].map(k=>'<optgroup label="'+(k==='task'?'Aufgaben':'Arbeitspakete')+'">'+choices.filter(i=>i.type===k).map(i=>'<option value="'+e(i.id)+'" '+(t?.itemId===i.id?'selected':'')+'>'+e(i.title)+'</option>').join('')+'</optgroup>').join('')+'</select></label>';
  let controls='';
  if(t&&t.projectId!==projectId){
    controls=b(icon('clock')+' '+e(current.data.projects.find(p=>p.id===t.projectId)?.title||'Später zuweisen')+' / '+elapsedTime(t)+' anzeigen','timer-open','','button');
  }else if(t||!project().closedAt){
    const minutes=stopped?timerMinutes(t):0;
    const running=t&&!stopped;
    const item=choices.find(i=>i.id===t?.itemId);
    controls='<form id="time-clock"><div class="time-controls"><div class="time-readout"><small>'+(t?.pausedAt?'Pausiert':running?'Läuft seit '+berlinDateTime(t.started).slice(11,16)+' Uhr':stopped?'Gestoppt':'Timer')+'</small><strong data-elapsed>'+(t?elapsedTime(t):'00:00:00')+'</strong></div>'+
      (running?'<div class="time-target"><strong>'+e(item?.title||(t.itemId?'Item nicht verfügbar':'Gesamtes Projekt'))+'</strong><small>'+e(t.note)+'</small></div>':
        picker+'<label>Tätigkeit<input name="note" maxlength="500" placeholder="Optional" value="'+e(t?.note)+'"></label>')+
      (running?watchControl(t.pausedAt?'resume':'pause',t.pausedAt?'play-fill':'pause-fill',t.pausedAt?'Fortsetzen':'Pause'):'')+
      (!stopped?'<button class="button primary '+(running?'time-stop':'')+'">'+(running?icon('stop-fill')+' Stopp':icon('play-fill')+' Start')+'</button>':'')+'</div>'+
      (stopped?'<div class="time-review"><label>Buchungstag<input type="date" name="day" required value="'+berlinDateTime(t.started).slice(0,10)+'"></label><label>Minuten<input type="number" min="1" max="1440" name="minutes" required value="'+minutes+'"></label><label class="check"><input type="checkbox" name="billable"> Extern verrechenbar</label>'+
        b('Verwerfen','timer-cancel','','text-button')+'<button class="button primary">Zeit buchen</button></div>'+
        (t.itemId&&!item?'<p>Das Item ist nicht mehr verfügbar. Bitte prüfe die Zuordnung.</p>':'')+
        (project().closedAt?'<p>Das Projekt ist abgeschlossen. Zum Buchen muss es wieder geöffnet werden.</p>':''):'')+'</form>';
  }
  return '<section class="section-inner time-page">'+controls+
    (!project().closedAt?'<details class="ledger"><summary>+ Zeit nachtragen</summary>'+bookingForm('time')+'</details>':'')+
    '<div class="time-list-head"><strong>Meine Buchungen</strong><span>Heute im Projekt　'+durationText(sum)+'</span></div>'+
    (own.length?table(['Datum','Zuordnung','Tätigkeit','Dauer',''],own.map(x=>{
      const item=project().items.find(i=>i.id===x.itemId);
      return [formatDate(x.day),item&&!item.archivedAt?entityLink(item.title,{projectId,itemId:item.id}):e(item?.title||(x.itemId?'Archiviertes Item':'Gesamtes Projekt')),e(x.note)||'—',durationText(x.minutes),project().closedAt?'':b('Stornieren','booking_void','data-id="'+e(x.id)+'"','text-button')];
    })):'<p class="muted">Du hast in diesem Projekt noch keine Zeit gebucht.</p>')+'</section>';
}

function sectionContent(id){
  if(id==='time')return timePage();
  const titles=Object.fromEntries(projectNav.map(([id,,name])=>[id,name]));
  let body='';
  if (id==='artifacts') body='<div class="page-action button-row">'+b('Archiv ('+archivedItems().length+')','panel','data-id="item-archive"','button')+
    (canCreateProjectItem(current.data,project(),actor)?b(bootstrapIcon('plus-lg')+' Neues Item','new-item','data-type="task"','button primary'):'')+'</div>'+listView();
  if(id==='item-archive')body='<div class="page-action">'+b(bootstrapIcon('arrow-left')+' Zu den Items','panel','data-id="artifacts"','button')+'</div>'+
    (archivedItems().length?table(['Item','Typ','Archiviert am',''],archivedItems().map(item=>[
      e(item.title),e(typeNames[item.type]),e(formatDate(item.archivedAt)),
      canCreateProjectItem(current.data,project(),actor)?b('Wiederherstellen','restore-item','data-id="'+e(item.id)+'"','button'):''
    ])):'<p class="muted">Das Archiv ist leer.</p>');
  if (id==='resources') body='<div class="page-action button-row">'+b('Organigramme','panel','data-id="org-builder"','button')+
    (current.identity&&actor==='lea'?b('Projektperson einladen','local-invite','','button primary'):'')+'</div>'+resourceTable();


  if (id==='finances')body='<div class="ledger"><p class="muted">'+e(project().projectNumber)+' / '+projectLink(projectId)+'</p>'+financeMarkup()+'</div>';
  if(id==='files')body=projectFilesMarkup();
  if (id==='calendar') {
    calendarDay??=bandDate;
    calendarMonth??=calendarDay.slice(0,7);
    body=calendarMarkup({...planningContext(),month:calendarMonth,day:calendarDay,suggestions:calendarSuggestions(calendarDay)});
  }
  if (id==='settings') body='<div class="nb-settings"><h3>Projektdaten</h3><dl><div><dt>Projektname</dt><dd>'+(mayRename()?'<button type="button" class="jp-name" data-rename>'+e(project().title)+icon('pencil')+'</button>':e(project().title))+'</dd></div><div><dt>Projektmethode</dt><dd>'+(project().method==='classic'?'Classic':'Agile')+'</dd></div><div><dt>Projekt-Deadline</dt><dd>'+formatDate(project().deadline)+'</dd></div><div><dt>Projektleitung</dt><dd>'+personLink(items().find(i=>i.type==='charter')?.projectLead)+'</dd></div></dl>';
  if(id==='settings'&&project().method==='agile'){
    const allowed=actor==='lea'||charterItem()?.projectLead===actor;
    body+='<label class="check"><input id="scrum-gantt-enabled" type="checkbox" '+(project().scrumGantt?'checked ':'')+
      (allowed?'':'disabled')+'> Gantt in diesem Agile-Projekt anzeigen</label>';
  }
  if(id==='settings')body+='<h3>Teilprojekte</h3>'+stParts().map(t=>stBtn('part',e(t.title),t.id)).join('')+(stEdit()?stBtn('part',icon('plus-lg')+' Teilprojekt'):'')+'<label class="check"><input type="checkbox" id="time-visible" '+(timeVisible()?'checked ':'')+(myTimer()?'disabled':'')+'> Zeiterfassung in meiner Projektleiste anzeigen</label><h3>Projektmenü</h3>'+
    (stEdit()?stBtn('library',icon('plus-lg')+' Modul')+stBtn('group',icon('plus-lg')+' Gruppe'):'')+
    stModules().filter(m=>stAllowed(m.type)).map(m=>'<div class="nb-module">'+icon(studioTypes[m.type][1])+'<span>'+e(m.title)+'</span><small>'+e(stModules().find(g=>g.id===m.folder)?.title||studioTypes[m.type][0])+'</small>'+(stEdit()?stBtn('edit','Bearbeiten',m.id):'')+'</div>').join('')+'</div>';
  if(id==='settings')body+='<section class="nb-settings"><h3>Slack</h3>'+slackLink()+
   ((actor==='lea'||charterItem()?.projectLead===actor)&&!project().closedAt?stForm('slack',stText('Kanal-ID oder Link zum Projektkanal','channel',project().slackChannel||'','placeholder="C0123456789"')+'<small>Leer speichern, um die Verknüpfung zu entfernen. Es werden keine Nachrichten automatisch versendet.</small>','Verknüpfung speichern'):'')+'</section>';
  const title=titles[id]||({'org-builder':'Organigramme','item-archive':'Item-Archiv'}[id]||'Projekt');
  return '<section class="section-inner"><h1>'+title+'</h1>'+body+'</section>';
}
function formatChatBody(message,entries,focus=projectId){
  const words=message.body.split(/((?:^|\s)[#@][a-z0-9-]+(?=$|[\s.,!?;:]))/gi);
  return words.map(word=>{
    const token=word.match(/^(\s*)([#@])([a-z0-9-]+)$/i);
    if(!token)return linkedText(word,focus);
    const [,space,marker,id]=token;
    const label=marker==='#'
      ? message.itemRefs?.includes(id)&&entries.find(item=>item.id===id)?.title
      : message.mentions?.includes(id.toLowerCase())&&current.data.people.find(person=>person.id===id.toLowerCase())?.name;
    return label?e(space)+'<span class="chat-hashtag">'+entityLink(marker+label,marker==='#'?{projectId:focus,itemId:id}:{personId:id.toLowerCase()})+'</span>':e(word);
  }).join('');
}
function chatScope(){return !dialog.open?app:dialog;}
function chatProject(){
  if(project())return project();
  const active=current.data.channels.find(entry=>entry.id===companyChatChannel);
  return current.data.projects.find(entry=>entry.id===active?.projectId);
}
let directPeer='', chatOwner='', chatPresence=[], directCounts={};
function chatPeople(){
  const people=[...current.data.people].sort((a,b)=>a.name.localeCompare(b.name,'de'));
  return [true,false].map(status=>{
    const group=people.filter(p=>chatPresence.includes(p.id)===status);
    return '<h3>'+(status?'Online':'Offline')+' <span>'+group.length+'</span></h3>'+group.map(({id})=>
      b(avatar(id)+'<span>'+e(name(id))+(id===actor?' (Du)':'')+'</span>'+(directCounts[id]?'<strong>'+directCounts[id]+'</strong>':''),
        'direct-peer','data-id="'+e(id)+'" aria-pressed="'+(directPeer===id)+'" '+(id===actor?'disabled':''),'contact'+(status?' available':''))).join('');
  }).join('');
}
function directChat(){
  return '<h3 class="chat-channel">'+e(name(directPeer))+' <small>Direktnachricht</small></h3>'+
    '<div class="chat-history" role="log" data-peer="'+e(directPeer)+'" aria-label="Direktnachrichten"><p class="muted">Verlauf wird geladen …</p></div>'+
    '<form class="chat-composer" id="direct-form"><textarea aria-label="Direktnachricht" name="text" rows="2" placeholder="Nachricht an '+e(name(directPeer))+'" maxlength="4000" required></textarea><button class="button primary">Senden</button></form>';
}
async function refreshDirect(text){
  const panel=app.querySelector('.chat-people')||app;
  if(!current||demoPreview||(!text&&(document.hidden||panel.busy)))return;
  const log=app.querySelector('.chat-history[data-peer]');
  const peer=log?.dataset.peer, person=actor;
  const bottom=log&&log.scrollHeight-log.scrollTop-log.clientHeight<30;
  const request=(panel.sequence||0)+1;
  panel.sequence=request;
  panel.busy=true;
  try{
    const response=await workspaceFetch('/api/direct',{method:'POST',headers:{'Content-Type':'application/json','x-demo-person':person},
      body:JSON.stringify({peer,text,after:log?.dataset.after||'0',read:bottom&&document.hasFocus()})});
    const result=await response.json();
    if(!response.ok)throw Error(result.error);
    if(!current||!panel.isConnected||panel.sequence!==request||actor!==person||result.actor!==person||panel===app&&app.querySelector('.chat-people'))return;
    chatPresence=result.online;
    receiveDirectCounts(result.counts,peer);
    if(panel===app)return;
    directCounts=result.counts;
    const html=chatPeople();
    if(panel.contentKey!==html){
      const focused=panel.contains(document.activeElement)&&document.activeElement.dataset.id;
      panel.innerHTML=html;
      panel.contentKey=html;
      if(focused)panel.querySelector('[data-id="'+CSS.escape(focused)+'"]')?.focus({preventScroll:true});
    }
    const badge=app.querySelector('.people-toggle span');
    badge.textContent=Object.values(directCounts).reduce((a,b)=>a+b,0)||'';
    if(log){
      if(!log.dataset.after)log.innerHTML=result.messages.length?'':'<p class="muted">Schreibe die erste Nachricht an '+e(name(peer))+'.</p>';
      if(result.messages.length){
        log.insertAdjacentHTML('beforeend',result.messages.map(m=>'<div class="message">'+personAvatar(m.sender)+'<div><strong>'+personLink(m.sender)+'</strong> <time>'+new Date(m.sent_at).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})+'</time><p>'+linkedText(m.body,null)+'</p></div></div>').join(''));
        log.dataset.after=result.messages.at(-1).id;
        if(log.restoreTop!=null){log.scrollTop=log.restoreTop;delete log.restoreTop;}
        else if(bottom||text)log.scrollTop=log.scrollHeight;
      }
    }
    return true;
  }catch(error){
    if(text)notify(error.message||'Senden fehlgeschlagen.');
    else if(log&&!log.dataset.after)log.textContent='Verbindung wird wiederhergestellt …';
  }finally{if(panel.sequence===request)panel.busy=false;}
}
document.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.target.matches('#direct-form textarea')){
    event.preventDefault();event.target.form.requestSubmit();
  }
});
setInterval(()=>{if(app.querySelector('.chat-people'))refreshDirect();},1000);
setInterval(()=>{if(!app.querySelector('.chat-people'))refreshDirect();},5000);
function openDirectChat(id){
  if(id===actor||!current.data.people.some(p=>p.id===id))return false;
  if(dialog.open)closeModal();
  hideChatMatches();
  chatFocus=null;
  initChatOwner();
  directPeer=id;
  if(project())openSection('chat');
  else {page='chat';render();}
  app.querySelector('#direct-form textarea')?.focus();
  return true;
}
function initChatOwner(){
  if(chatOwner!==actor){
    chatOwner=actor;directPeer='';chatPresence=[actor];directCounts={};
  }
}
function chatContent(company=false) {
  initChatOwner();
  if(!current.data.people.some(p=>p.id===directPeer))directPeer='';
  const available=current.data.channels.filter(entry=>company||entry.projectId===projectId);
  const projects=[...current.data.projects].sort((a,b)=>a.title.localeCompare(b.title,'de'));
  const sortChannels=(a,b)=>a.name.localeCompare(b.name,'de');
  const channels=company?projects.flatMap(entry=>available.filter(c=>c.projectId===entry.id).sort(sortChannels)):available;
  const active=channels.find(c=>c.id===(company?companyChatChannel:channel))||channels[0];
  if(company)companyChatChannel=active?.id;
  else channel=active?.id;
  const activeProject=chatProject();
  const entries=activeProject?.items||[];
  const link=c=>b('# '+e(c.name),company?'company-chat-channel':'channel','data-id="'+e(c.id)+'" '+(!directPeer&&c===active?'aria-current="true"':''),!directPeer&&c===active?'nav-link selected':'nav-link');
  const links=company?projects.map(entry=>{
    const group=channels.filter(c=>c.projectId===entry.id);
    return group.length?'<section class="chat-project-group"><h2>'+projectLink(entry.id)+'</h2>'+group.map(link).join('')+'</section>':'';
  }).join(''):channels.map(link).join('');
  const messages=active?current.data.messages.filter(message=>message.channelId===active.id):[];
  const messagesById=new Map(messages.map(message=>[message.id,message]));
  const history=messages.map(message=>'<div class="message'+(chatFocus?.messageId===message.id?' message-highlight':'')+'" data-message-id="'+e(message.id)+'" tabindex="-1">'+personAvatar(message.authorId)+'<div><strong>'+personLink(message.authorId)+'</strong>'+
    (messagesById.has(message.replyToId)?'<small class="chat-reply-context">Antwort auf '+personLink(messagesById.get(message.replyToId).authorId)+'</small>':'')+'<p>'+formatChatBody(message,entries,activeProject?.id)+'</p>'+
    (message.itemRefs||[]).map(ref=>b('# '+e(entries.find(item=>item.id===ref)?.title),company?'project-item':'item','data-project="'+e(activeProject?.id)+'" data-id="'+e(ref)+'"','text-button')).join('')+'</div></div>').join('');
  const conversation=active?
    '<h3 class="chat-channel">'+(company?'<small>'+projectLink(activeProject?.id)+'</small>':'')+'# '+e(active.name)+'</h3><div class="chat-history" data-channel="'+e(active.id)+'" role="log" aria-label="Nachrichtenverlauf" tabindex="0">'+
    (history||'<p class="muted">Hier gibt es noch keine Nachrichten.</p>')+
    '</div><form id="chat-form" class="chat-composer" data-project="'+e(active.projectId)+'" data-channel="'+e(active.id)+'"><label class="sr-only" for="chat-message">Nachricht</label><textarea id="chat-message" name="text" rows="2" aria-autocomplete="list" aria-controls="chat-suggestions" placeholder="Nachricht an #'+e(active.name)+'" maxlength="4000" required></textarea><div id="chat-suggestions" class="chat-suggestions" role="listbox" aria-label="Projektitems" hidden></div><button class="button primary">Senden</button></form>':
    '<div class="chat-history"><p class="muted">'+(company?'Du hast Zugriff auf keine Projekt-Channels.':'Für dieses Projekt sind keine Channels verfügbar.')+'</p></div>';
  return '<div class="chat"><div class="chat-switch">'+b('# Kanäle','chat-drawer','data-id="channels"')+
    b(icon('people')+' Personen <span></span>','chat-drawer','data-id="people"','people-toggle')+'</div>'+
    '<nav class="chat-sidebar" aria-label="Kanäle"><h3>Projektkanäle</h3>'+links+'</nav>'+
    '<section class="chat-conversation" aria-label="Unterhaltung">'+(directPeer?directChat():conversation)+'</section>'+
    '<aside class="chat-people" aria-label="Direktnachrichten">'+chatPeople()+'</aside></div>';
}
function chatScrollState(scope){
  const history=scope.querySelector('.chat-history[data-channel]');
  return history&&history.scrollHeight-history.clientHeight-history.scrollTop>24
    ?{channel:history.dataset.channel,scroll:history.scrollTop}:null;
}
function restoreChatScroll(scope,previous){
  const history=scope.querySelector('.chat-history');
  if(!history)return;
  history.scrollTop=previous?.channel===history.dataset.channel?previous?.scroll??history.scrollHeight:history.scrollHeight;
  if(!chatFocus?.scroll)return;
  const target=history.querySelector('[data-message-id="'+CSS.escape(chatFocus.messageId)+'"]');
  if(target){
    const top=target.getBoundingClientRect().top-history.getBoundingClientRect().top+history.scrollTop;
    history.scrollTop=Math.max(0,top-(history.clientHeight-target.offsetHeight)/2);
    target.focus({preventScroll:true});
    chatFocus.scroll=false;
  }
}
let chatMatches=null;
const chatDraftReferences=new WeakMap();
function hideChatMatches() {
  chatMatches=null;
  const list=chatScope().querySelector('#chat-suggestions'), input=chatScope().querySelector('#chat-message');
  if(list)list.hidden=true;
  input?.removeAttribute('aria-activedescendant');
}
function renderChatMatches() {
  const list=chatScope().querySelector('#chat-suggestions'), input=chatScope().querySelector('#chat-message');
  if(!list||!input)return;
  if(!chatMatches){hideChatMatches();return;}
  const people=chatMatches.marker==='@';
  list.hidden=false;
  list.setAttribute('aria-label',people?'Projektmitglieder':'Projektitems');
  list.innerHTML=chatMatches.items.length?chatMatches.items.map((entry,index)=>
    '<button type="button" class="chat-option" id="chat-match-'+index+'" data-action="chat-select-item" data-index="'+index+'" role="option" aria-selected="'+(index===chatMatches.index)+'"><strong>'+e(people?entry.name:entry.title)+'</strong><small>'+e(people?'@'+entry.id:typeNames[entry.type])+'</small></button>').join(''):
    '<p class="muted">'+(people?'Keine passenden Projektmitglieder.':'Keine passenden Items.')+'</p>';
  const selected=list.querySelector('[aria-selected="true"]');
  if(selected){input.setAttribute('aria-activedescendant',selected.id);selected.scrollIntoView({block:'nearest'});}
  else input.removeAttribute('aria-activedescendant');
}
function suggestChatItems(input) {
  const before=input.value.slice(0,input.selectionStart);
  const match=before.match(/(?:^|\s)([#@])([\p{L}\p{M}\p{N}_.’'-]*)$/u);
  if(!match){hideChatMatches();return;}
  const [,marker,query]=match, search=query.toLocaleLowerCase('de');
  const source=chatProject();
  const active=current.data.channels.find(entry=>entry.id===(project()?channel:companyChatChannel));
  if(!source||!active)return;
  const entries=marker==='@'?projectPeople(current.data,source).filter(person=>canAccessChannel(current.data,source,active,person.id)):source.items;
  const matches=entries.filter(entry=>(marker==='@'?[entry.name,entry.id]:[entry.title,entry.id,typeNames[entry.type]]).some(value=>String(value||'').toLocaleLowerCase('de').includes(search)));
  chatMatches={marker,start:before.length-query.length-1,end:input.selectionEnd,items:matches,index:0};
  renderChatMatches();
}
function chooseChatMatch(index) {
  const input=chatScope().querySelector('#chat-message');
  const entry=chatMatches?.items[index];
  if(!input||!entry)return;
  const label=chatMatches.marker==='#'?entry.title:entry.name;
  const refs=chatDraftReferences.get(input)||new Map();
  const safeLabel=label.replaceAll(']','）').replace(/\s+/g,' ');
  const stem=chatMatches.marker+'['+safeLabel;
  let token=stem+']';
  for(let n=2;refs.has(token)&&refs.get(token)!==entry.id;n++)token=stem+' ('+n+')]';
  refs.set(token,entry.id);
  chatDraftReferences.set(input,refs);
  input.setRangeText(token+' ',chatMatches.start,chatMatches.end,'end');
  hideChatMatches();
  input.focus();
}
document.addEventListener('keydown',event=>{
  if(event.target.id!=='chat-message'||!chatMatches)return;
  if(event.key==='Escape'){event.preventDefault();hideChatMatches();return;}
  if(!chatMatches.items.length)return;
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    const length=chatMatches.items.length;
    chatMatches.index=(chatMatches.index+(event.key==='ArrowDown'?1:-1)+length)%length;
    renderChatMatches();
  }
  if(event.key==='Enter'||event.key==='Tab'){event.preventDefault();chooseChatMatch(chatMatches.index);}
});
document.addEventListener('mousedown',event=>{if(event.target.closest('[data-action="chat-select-item"]'))event.preventDefault();});
const setupSteps=['Start','Team','Projektauftrag','Projektziel','Workflows','Übersicht'];
function startProjectSetup(fields={}) {
  const people=current.data.people;
  const personOptions=(selected='')=>'<option value="">Auswählen</option>'+people.map(person=>'<option value="'+e(person.id)+'"'+(selected===person.id?' selected':'')+'>'+e(person.name)+'</option>').join('');
  const input=(key,label,type='text',attrs='')=>'<label>'+e(label)+'<input name="'+key+'" type="'+type+'" '+attrs+'></label>';
  const area=(key,label)=>'<label>'+e(label)+'<textarea name="'+key+'" rows="3"></textarea></label>';
  const check=(key,value,label)=>'<label class="check"><input type="checkbox" name="'+key+'" value="'+e(value)+'">'+e(label)+'</label>';
  const content=[
    input('title','Projektname','text','required maxlength="180"')+
      '<label>Projektmethode<select name="method"><option value="classic">Klassisch</option><option value="agile">Agil</option></select></label>'+
      '<div class="two-fields">'+input('startsOn','Projektstart','date','required')+input('deadline','Zieldatum (optional)','date')+'</div><p class="setup-field-error" role="alert"></p>'+
      '<label>Projektvorlage<select name="templateId"><option value="">Leeres Projekt</option>'+projectTemplates.map(template=>'<option data-method="'+template.method+'" value="'+template.id+'">'+e(template.title)+'</option>').join('')+'</select></label>',
    '<h3>Wer arbeitet am Projekt?</h3><div class="two-fields"><label>Projektleitung<select name="projectLead">'+personOptions(actor)+'</select></label>'+
      '<label>Sponsor<select name="sponsorId">'+personOptions()+'</select></label></div>'+
      '<details><summary>Projektteilnehmende auswählen</summary><input type="search" data-setup-search="member" aria-label="Projektteilnehmende suchen" placeholder="Name oder E-Mail suchen"><div class="setup-choices">'+
      people.map(person=>'<div data-setup-member="'+e(person.name+' '+person.email)+'">'+check('memberIds',person.id,person.name)+'</div>').join('')+'</div></details>'+
      '<details><summary>Organigramme hinzufügen</summary><div class="setup-choices">'+(current.data.organizationCharts||[]).map(chart=>check('chartIds',chart.id,chart.title)).join('')+'</div></details>'+
      '<div class="button-row">'+b(bootstrapIcon('plus-lg')+' Sponsor anlegen','setup-add-person','data-role="sponsor"','button')+b(bootstrapIcon('plus-lg')+' Person anlegen','setup-add-person','data-role="member"','button')+'</div><div id="setup-new-people"></div>',
    '<h3>Projektauftrag</h3>'+area('charterDescription','Beschreibung')+area('businessNeed','Anlass und Nutzen')+
      '<div class="two-fields">'+['scope','outOfScope','requirements'].map(key=>area(key,charterListFields.find(([field])=>field===key)[1])).join('')+
      input('approvedBudget','Budgetrahmen in EUR','number','min="0" max="1000000000" step="0.01"')+'</div>'+
      '<details><summary>Weitere Angaben</summary><div class="two-fields">'+charterListFields.slice(3).map(([key,label])=>area(key,label)).join('')+
      charterTextFields.slice(1).map(([key,label])=>area(key,label)).join('')+
      '<label>Projektabnahme durch<select name="approverId">'+personOptions()+'</select></label>'+
      '<fieldset><legend>Stakeholder</legend><div class="setup-choices">'+people.map(person=>check('stakeholderIds',person.id,person.name)).join('')+'</div></fieldset>'+
      area('setupMilestones','Wichtige Meilensteine, einer pro Zeile')+area('setupDeliverables','Wichtige Liefergegenstände, einer pro Zeile')+'</div></details>'+
      check('submitCharter','yes','Zur Sponsor-Freigabe einreichen'),
    '<h3>Woran erkennst du den Erfolg?</h3>'+input('goal','Zieltitel','text','maxlength="180"')+area('goalDescription','Beschreibung')+goalFields({},true),
    '<h3>Workflows aus der Bibliothek</h3><input type="search" data-setup-search="workflow" aria-label="Workflows suchen" placeholder="Nach Name filtern">'+
      '<div class="setup-workflows"><div class="setup-choices">'+current.data.workflows.map(workflow=>
        '<div data-workflow-method="'+e(workflow.method)+'" data-setup-workflow="'+e(workflow.title)+'">'+check('workflowIds',workflow.id,workflow.title)+
        b('Vorschau','setup-workflow-preview','data-id="'+e(workflow.id)+'"','text-button')+'</div>').join('')+'</div><div id="setup-workflow-preview"></div></div>',
    '<h3>Projekt prüfen</h3><div id="setup-summary"></div>'
  ];
  modal={kind:'project-setup',step:0};
  showModal('Neues Projekt','<form id="new-project-form" class="project-setup" novalidate><ol class="setup-steps">'+setupSteps.map((label,index)=>
    '<li><button type="button" class="setup-step" data-action="setup-step" data-step="'+index+'"><span>'+(index+1)+'</span>'+e(label)+'</button></li>').join('')+'</ol><div class="setup-body">'+
    content.map((html,index)=>'<section data-setup-page="'+index+'">'+html+'</section>').join('')+'</div>'+
    '<footer class="setup-footer"><small id="setup-progress"></small><div class="button-row">'+b('Zurück','setup-back','','button')+
    b('Direkt zur Prüfung','setup-quick','','text-button')+'<button class="button primary" id="setup-next">Weiter</button></div></footer></form>',true);
  const form=dialog.querySelector('#new-project-form');
  for(const key of ['title','method','startsOn','deadline'])if(fields[key]!=null)form.elements[key].value=fields[key];
  syncSetup(form,0);
}
function setupPersonRow(role) {
  return '<fieldset class="setup-person" data-setup-role="'+role+'"><legend>'+(role==='sponsor'?'Neuer Sponsor':'Neues Projektmitglied')+'</legend>'+
    '<div class="two-fields"><label>Name<input name="setupPersonName" maxlength="120" required></label><label>E-Mail<input type="email" name="setupPersonEmail" required maxlength="254"></label></div>'+
    '<label class="check"><input type="checkbox" name="setupPersonInvite" checked>Einladung vormerken</label>'+
    b('Entfernen','setup-remove-person','','text-button')+'</fieldset>';
}
function setupFilters(form) {
  const method=form.elements.method.value;
  const templates=form.elements.templateId;
  for(const option of templates.options)option.hidden=Boolean(option.dataset.method&&option.dataset.method!==method);
  if(templates.selectedOptions[0]?.hidden)templates.value='';
  const normalize=value=>value.trim().toLocaleLowerCase('de');
  for(const entry of form.querySelectorAll('[data-setup-workflow]')){
    const mismatch=entry.dataset.workflowMethod!==method;
    entry.hidden=mismatch||!normalize(entry.dataset.setupWorkflow).includes(normalize(form.querySelector('[data-setup-search=workflow]').value));
    if(mismatch)entry.querySelector('input').checked=false;
  }
  for(const entry of form.querySelectorAll('[data-setup-member]')){
    entry.hidden=!normalize(entry.dataset.setupMember).includes(normalize(form.querySelector('[data-setup-search=member]').value));
  }
}
function setupPayload(form) {
  const data=new FormData(form);
  const lines=key=>String(data.get(key)||'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  return {
    ...Object.fromEntries(['title','method','startsOn','deadline','templateId','projectLead','sponsorId','goal','goalDescription'].map(key=>[key,data.get(key)])),
    ...Object.fromEntries(['memberIds','chartIds','stakeholderIds','workflowIds'].map(key=>[key,data.getAll(key)])),
    submitCharter:data.has('submitCharter'),milestones:lines('setupMilestones'),deliverables:lines('setupDeliverables'),
    charter:{description:data.get('charterDescription'),approverId:data.get('approverId'),approvedBudget:data.get('approvedBudget'),
      ...Object.fromEntries(charterTextFields.map(([key])=>[key,data.get(key)])),...Object.fromEntries(charterListFields.map(([key])=>[key,lines(key)]))},
    successCriteria:readCriteria(data),
    newPeople:[...form.querySelectorAll('[data-setup-role]')].map(row=>({role:row.dataset.setupRole,name:row.querySelector('[name=setupPersonName]').value,
      email:row.querySelector('[name=setupPersonEmail]').value,invite:row.querySelector('[name=setupPersonInvite]').checked}))
  };
}
function syncSetup(form,step) {
  modal.step=step;
  for(const section of form.querySelectorAll('[data-setup-page]'))section.hidden=Number(section.dataset.setupPage)!==step;
  for(const button of form.querySelectorAll('[data-setup-step], [data-action=setup-step]')){
    const index=Number(button.dataset.step);
    button.disabled=index>step;
    if(index===step)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
  }
  form.querySelector('[data-action=setup-back]').hidden=step===0;
  form.querySelector('[data-action=setup-quick]').hidden=step===5||!!modal.reviewing;
  form.querySelector('#setup-progress').textContent='Schritt '+(step+1)+' von '+setupSteps.length;
  form.querySelector('#setup-next').textContent=step===5?'Projekt anlegen':modal.reviewing?'Zur Prüfung':'Weiter';
  form.querySelector('.setup-body').scrollTop=0;
  setupFilters(form);
  form.querySelector('.setup-step[aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  if(step!==5)return;
  const draft=setupPayload(form);
  const selectedTemplate=projectTemplates.find(template=>template.id===draft.templateId);
  const sponsor=draft.newPeople.find(person=>person.role==='sponsor')?.name||(draft.sponsorId?name(draft.sponsorId):'—');
  const summary=[
    ['Projektname',draft.title,0],['Methode und Vorlage',(draft.method==='classic'?'Klassisch':'Agil')+' / '+(selectedTemplate?.title||'Leeres Projekt'),0],
    ['Zeitraum',draft.deadline?formatDate(draft.startsOn)+' – '+formatDate(draft.deadline):'Ab '+formatDate(draft.startsOn)+', Ende offen',0],['Projektleitung',name(draft.projectLead||actor),1],...(sponsor==='—'?[]:[['Sponsor',sponsor,1]]),
    ['Projektteam',[...draft.memberIds.map(name),...draft.newPeople.map(person=>person.name)].join(', ')||'—',1],
    ['Projektauftrag',draft.submitCharter&&sponsor!=='—'?'Zur Freigabe einreichen':'Als Entwurf speichern',2],
    ['Projektziel',draft.goal||'Später festlegen',3],['Workflows',draft.workflowIds.map(id=>current.data.workflows.find(flow=>flow.id===id)?.title).join(', ')||'—',4]
  ];
  form.querySelector('#setup-summary').innerHTML=table(['Angabe','Auswahl',''],summary.map(([label,value,index])=>[e(label),e(value),
    b('Bearbeiten','setup-step','data-step="'+index+'" aria-label="'+e(label)+' bearbeiten"','text-button')]))+
    (draft.newPeople.some(person=>person.invite)?'<p class="muted">Einladungen werden in der Nutzerverwaltung vorgemerkt.</p>':'');
}
function validateSetupStep(form,step) {
  const section=form.querySelector('[data-setup-page="'+step+'"]');
  if(step===0){
    const target=form.elements.deadline;
    const start=form.elements.startsOn;
    target.setCustomValidity(start.value>target.value&&target.value?'Das Zieldatum muss am oder nach dem Projektstart liegen.':'');
    const error=section.querySelector('.setup-field-error');
    if(error)error.textContent=!start.value?'Wähle einen Projektstart.':target.validationMessage;
  }
  return [...section.querySelectorAll('input,select,textarea')].every(control=>{
    if(control.checkValidity())return true;
    const details=control.closest('details');
    if(details)details.open=true;
    return control.reportValidity();
  });
}
function readCriteria(data) {
  const targets=data.getAll('goalTarget'),units=data.getAll('goalUnit');
  const fields=['baseline','actual','measuredOn','source'].map(key=>[key,data.getAll('goal'+key[0].toUpperCase()+key.slice(1))]);
  return data.getAll('goalMetric').map((metric,index)=>({metric,target:targets[index],unit:units[index],
    ...Object.fromEntries(fields.map(([key,values])=>[key,values[index]]))}));
}

function walkSetup() {
  const running=project().activeWalkthrough;
  if(running){joinWalk(running);return;}
  modal={kind:'setup'};
  showModal('Walkthrough','<form id="walk-form" class="panel-body"><fieldset><legend>Reihenfolge wählen</legend>'+[['critical','Critical first'],['person','By person'],['topic','By competency'],['daily','Daily Stand-up']].map(([id,label],k)=>'<label class="check"><input type="radio" name="mode" value="'+id+'" '+(k===0?'checked':'')+'>'+label+'</label>').join('')+'</fieldset><label class="check"><input type="checkbox" name="shared">Gemeinsam im Projekt durchführen</label><button class="button primary">Öffnen</button></form>');
}
async function beginWalk(mode,shared=false) {
  const labels={critical:'Critical first',person:'By person',topic:'By competency',daily:'Daily Stand-up'};
  const focused=mode==='critical'?current.data.walkthroughs.find(w=>w.projectId===projectId)?.queue:null;
  const open=items().filter(i=>i.status!=='done'&&!['charter','budget','stakeholders'].includes(i.type));
  if (mode==='person') open.sort((a,b)=>name(a.assignee||a.responsible).localeCompare(name(b.assignee||b.responsible)));
  if(mode==='topic'){
    const topics=item=>companyTags(current.data).filter(tag=>tag.kind==='competency'&&entityTagIds(current.data,item).includes(tag.id)).map(tag=>tag.name).sort().join(', ');
    open.sort((a,b)=>topics(a).localeCompare(topics(b),'de'));
  }
  if (mode==='critical') open.sort((a,b)=>Number(Boolean(b.criticalPath))-Number(Boolean(a.criticalPath)));
  const queue=focused ? focused.filter(id=>open.some(i=>i.id===id)) : open.filter(i=>mode!=='daily'||['task','user_story','spike'].includes(i.type)).map(i=>i.id);
  if (!queue.length) return notify('Keine passenden offenen Items.');
  if(shared){
    if(await update({action:'walk_start',queue,label:labels[mode]},current.revision,false)){
      render();
      joinWalk(project().activeWalkthrough);
    }
    return;
  }
  session={label:labels[mode],queue,index:0};
  itemModal(queue[0]);
}
function joinWalk(walk) {
  if(!walk)return;
  session={...walk,shared:true};
  itemModal(session.queue[session.index]);
}
async function navigateSharedWalk(direction) {
  if(await update({action:'walk_navigate',walkId:session.id,direction},current.revision,false)){
    render();
    if(project().activeWalkthrough)joinWalk(project().activeWalkthrough);
    else closeModal();
  }
}
function syncSharedWalk() {
  if(!session?.shared)return;
  const walk=project()?.activeWalkthrough;
  if(!walk||walk.id!==session.id){closeModal();return;}
  if(walk.queue[walk.index]!==modal?.id||walk.index!==session.index)joinWalk(walk);
}
function refreshModal() {
  if(modal?.kind==='tutorial-item')return;
  if(modal?.kind==='broadcast-post')showBroadcastPost(modal.id);
  if (modal?.kind==='item') itemModal(modal.id);

  if (modal?.kind==='stakeholders') showStakeholders(modal.id,chosenStakeholder);
  if (modal?.kind==='project-budget') showProjectBudget(modal.id);

}
async function update(command, revision=current.revision, repaint=true) {
  const submitting=pendingForm;
  const draftId=submitting&&recoveryKey(submitting),savedAt=draftId&&readLocal(draftId)?.at;
  try {
    const response=await workspaceFetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json','x-demo-person':actor},body:JSON.stringify({projectId,itemId:modal?.id,revision,...(['create_item','workflow_insert'].includes(command.action)?{subprojectId:stScope()}:{}),...command})});
    const result=await response.json();
    if (!response.ok) {
      notify(result.error?.replace('die Canvas an dieser Stelle','das Grid an dieser Stelle')
        .replace('auf diese Canvas','auf dieses Grid').replace('Canvas-','Grid-'));
      return false;
    }
    receiveSideNotices(current,result);
    if(draftId&&readLocal(draftId)?.at===savedAt&&!(command.action==='studio'&&command.op==='part'&&submitting.dataset.stform!=='part')){
      dropLocal(draftId);submitting.querySelector('.rp-draft')?.remove();
    }
    current=result; paintCanvasUndo(); if(repaint){render();syncSharedWalk();refreshModal();} return true;
  } catch { notify('Verbindung unterbrochen. Versuche es erneut.'); return false; }
}
function selectProject(id,close=true,initialView='charter',record=true) {
  if(!canSeeProject(current.data.projects.find(entry=>entry.id===id))){
    notify('Du hast keinen Zugriff auf dieses Projekt.');
    return false;
  }
  section='project';subTab='';
  calcView=null;activeBlock=previewModule=studioPanel=studioPick=studioTab=studioId=stUnscope='';chosenStakeholder=null;
  kanbanMine=false;kanbanDue='';dashboardEditing=false;dashboardType='';dashboardStatus='';canvasBacklogTitle='';canvasBacklogType=canvasBacklogTypes[0];
  scheduleBaselineVersion=null;
  ganttLinkMode=false;ganttLinkSource=null;
  clearFilePreview();
  canvasItemDraft=null;linkSource=null;selectedLink=null;linkEnd=null;Object.assign(itemListFilters,{category:'all',sort:'default',status:'',due:'',person:'',attention:false});Object.keys(itemListMultiLabels).forEach(key=>itemListFilters[key].clear());projectId=id;mobileCompanyOpen=false;sideCollapsed=innerWidth<850||stPref('collapsed',false);view=projectViews(project()).includes(initialView)?initialView:'Canvas';scrumSprint=null;scrumExpandedSprints.clear();kanbanSprintFilter=null;kanbanScrumLevel='stories';canvasBacklogOpen=false;layer=2;calendarMonth=null;calendarDay=null;noteDraft=null;insertion=null;mode='select';chatFocus=null;
  studioFilter=stPref('filter',{});
  if(initialView==='charter'||!stModules().some(m=>m.type===initialView)){section='charter';studioId='charter';if(record)recordModuleVisit('charter')}
  else studioId=stModules().find(x=>x.type===initialView)?.id||'';
  if(close)closeModal();
  render();
}
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  const picker=event.target.closest('.kanban-sprint-picker[open]');
  if(!picker)return;
  event.preventDefault();
  picker.open=false;
  picker.querySelector('summary').focus();
});
document.addEventListener('click', event=>{
  const picker=app.querySelector('.kanban-sprint-picker[open]');
  if(picker&&!picker.contains(event.target))picker.open=false;
  if(!event.target.closest('.project-switcher'))document.querySelector('.project-switcher[open]')?.removeAttribute('open');
  if(!event.target.closest('#canvas-item-picker,[data-action=scrum-structure],[data-action=canvas-item-picker],[data-action=canvas-item-near],[data-action=gantt-item-picker],[data-action=kanban-item-picker]'))document.querySelector('#canvas-item-picker')?.remove();
  if(event.target.closest('#canvas .grid-core')){
    const field=event.target.closest('input[type=date]');
    if(field&&field.showPicker)try{field.showPicker()}catch{}
    return;
  }
  const hit=event.target.closest('#canvas .link-hit');
  if(hit&&['select','link'].includes(mode)&&!skipClick){if(mode!=='link')setMode('link');selectCanvasLink(hit.parentElement);return;}

  const ref=event.target.closest('.entity-link');
  const org=!ref&&event.target.closest('.org-viewport');
  if(org&&orgPlacement&&orgPlacement!=='frame'&&!orgSkipClick){
    const bounds=org.getBoundingClientRect();
    const c=orgCamera(org);
    const position={x:orgGridCoordinate((event.clientX-bounds.left-c.x)/c.zoom),y:orgGridCoordinate((event.clientY-bounds.top-c.y)/c.zoom)};
    const kind=orgPlacement;
    setOrgPlacement(null);
    typeOrg(org,kind,position);
    return;
  }
  const el=!ref&&event.target.closest('#canvas');
  if(el&&mode==='note'&&!skipClick&&!event.target.closest('.frame-button,.sticky-trash,.gateway-button,#inline-note,.canvas-item-near,#canvas-item-draft')){
    noteEditor(el,event.clientX,event.clientY);return;
  }
  if(el&&insertion&&!skipClick&&!event.target.closest('.frame-bar')){
    insertAt(el,event.clientX,event.clientY);return;
  }
  const button=event.target.closest('[data-action]');
  if (!button || skipClick) return;
  const {action,id}=button.dataset;
  if(['home','page','project','account','notifications','panel'].includes(action))studioPanel='';
  if(button.matches('a.entity-link')){
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(!dialog.open&&app.querySelector('.chat-composer textarea')?.value.trim()&&!confirm('Ungesendete Nachricht verwerfen?'))return;
    if(modal?.kind==='item'&&!mayLeaveItem())return;
    if(action==='project-item'&&button.dataset.project===projectId){
      rememberItemOpener(button);
      return itemModal(id);
    }
  }
  if(!dialog.open&&['flow-select','flow-library','workflow-new','workflow-return','workflow-import','panel','page','project','account','notifications','home'].includes(action)){
    const host=app.querySelector('.flow-host .workflow-builder');
    if(host?.hasChanges?.()&&!confirm('Ungespeicherte Workflow-Änderungen verwerfen?'))return;
    if(host&&['workflow-return','panel','page'].includes(action))host.parentElement.remove();
  }
  if (action==='select-mode'||action==='pan-mode'||action==='frame-mode') {insertion=null;setMode(action.split('-')[0]);}
  if (action==='note-mode') {
    insertion=null;
    if(notesHidden()){preferences.removeItem('offspan-notes:'+projectId);render();}
    setMode('note');
    document.querySelector('#canvas')?.focus();
    notify('Klicke ins Grid oder auf ein Item, um eine Notiz zu platzieren.');
  }
  if (action==='notes-toggle') {
    preferences.setItem('offspan-notes:'+projectId,notesHidden()?'visible':'hidden');
    if(mode==='note')mode='select';
    render();
    document.querySelector('[data-action="notes-toggle"]')?.focus();
  }
  if (action==='note-cancel') {noteDraft=null;render();}
  if (action==='note-delete') {
    if(noteDraft?.id===id)noteDraft=null;
    update({action:'note_delete',noteId:id});
  }
  if (action==='note-edit'&&mode==='select') {
    const note=visibleNotes().find(note=>note.id===id);
    if(note)noteEditor(el,0,0,note);
  }
  if (action==='frame-save') saveFrameDialog(id);
  if (action==='frame-rename') {
    const frame=frameById(id);
    if(frame){
      modal={kind:'frame-rename',id};
      showModal('Gruppe umbenennen','<form id="frame-rename-form" class="panel-body"><label>Name<input name="title" value="'+e(frame.title)+'" maxlength="120" required autofocus></label><button class="button primary">Speichern</button></form>');
    }
  }
  if (action==='frame-remove') update({action:'frame_remove',frameId:id});
  if (action==='workflow-picker') workflowPicker();
  if(action==='workflow-edit')workflowEditor(id);
  if(action==='flow-select'||action==='flow-library'||action==='workflow-new'){
    if(dialog.open||!inWorkflows()){workflowEditor();return;}
    flowMode=action==='flow-library'?'library':action==='workflow-new'?'new':'view';
    if(action==='flow-select'){
      if(project())selectedFlow=id;
      else companyWorkflowId=id;
    }
    app.querySelector('.flow-host')?.remove();
    render();
    app.querySelector(flowMode==='new'?'[name="workflow-title"]':'.chart-navigation [aria-pressed=true]')?.focus({preventScroll:true});
    return;
  }
  if(action==='workflow-import')newWorkflowDialog();
  if(action==='workflow-return')returnToWorkflows();
  if(action.startsWith('workflow-zoom-')){
    const viewport=(dialog.open?dialog:app).querySelector('.workflow-preview-window');
    const scale=Number(viewport.dataset.zoom);
    if(action==='workflow-zoom-fit'){
      paintWorkflowPreview();
      viewport.scrollTo(0,0);
    }else{
      const next=Math.max(.08,Math.min(3,scale*(action==='workflow-zoom-in'?1.25:.8)));
      const centerX=(viewport.scrollLeft+viewport.clientWidth/2)/scale;
      const centerY=(viewport.scrollTop+viewport.clientHeight/2)/scale;
      paintWorkflowPreview(next);
      viewport.scrollTo(centerX*next-viewport.clientWidth/2,centerY*next-viewport.clientHeight/2);
    }
  }
  if (action==='workflow-preview') {
    if(!project()){
      companyWorkflowId=id;
      render();
    }else if(modal?.kind==='workflow-picker')workflowPicker(id);
    else openSection('workflows',id);
    [...(dialog.open?dialog:app).querySelectorAll('.workflow-choice')].find(choice=>choice.dataset.id===id)?.focus();
  }
  if (action==='workflow-place') {
    const workflow=current.data.workflows.find(entry=>entry.id===id);
    if(!workflow)return;
    const source=current.data.projects.find(entry=>entry.id===workflow.sourceProjectId);
    const types=workflow.template?.items.map(item=>item.type)||source?.items.filter(item=>workflow.sourceItemIds.includes(item.id)).map(item=>item.type)||[];
    const hidden=types.some(type=>!visible({type}));
    insertion={id,layer:hidden?3:layer};
    closeModal();setMode('insert');
    document.querySelector('#canvas')?.focus();
    notify('Klicke ins Grid, um den Workflow zu platzieren. Escape bricht ab.');
  }
  if (action==='zoom-in') zoomCanvas(camera().zoom*1.2);
  if (action==='zoom-out') zoomCanvas(camera().zoom/1.2);
  if (action==='zoom-reset') zoomCanvas(1);
  if (action==='fit') fit();

  if(canvasItemDraft?.continuation&&!Object.values(canvasItemDraft.values).some(Boolean)&&['panel','account','notifications','project','home'].includes(action))cancelCanvasItem();
  if(canvasItemDraft&&['panel','account','notifications','project','home'].includes(action)){notify('Speichere oder verwirf zuerst das neue Item.');return;}
  if(action==='notifications'&&project()){section='notifications';studioId='';activeBlock='';render();return}
  if(action==='account'||action==='notifications'){
    closeModal();projectId=null;page=action;render();return;
  }
  if(action==='section-tab'){
    activeBlock='';calcView=null;
    if(section==='artifacts')itemListFilters.category=button.dataset.view;
    else subTab=button.dataset.view;
    clearFilePreview();render();
    app.querySelector('.section-tabs [aria-pressed=true]')?.focus();return;
  }
  if (action==='home') { ganttLinkMode=false;ganttLinkSource=null;projectId=null; page='overview'; closeModal(); render(); }
  if(action==='company-tag-edit')companyTagEditor(button.dataset.kind,id);
  if(action==='cap-mode'){capacityMode=id;render();return;}
  if(action==='cap-date'){
    const {from}=planPeriod();
    capacityDate=id==='0'?(current.data.asOf||scheduleToday()):capacityMode==='week'?scheduleDate(scheduleDay(from)+Number(id)*7):moveMonth(from.slice(0,7),Number(id))+'-01';
    render();return;
  }
  if(action==='bot-context'){
    const list=button.form.querySelector('#bot-context-list'),rect=button.getBoundingClientRect();
    const below=innerHeight-rect.bottom;
    Object.assign(list.style,{left:rect.left+'px',top:below>180?rect.bottom+5+'px':'auto',bottom:below>180?'auto':innerHeight-rect.top+5+'px',maxHeight:Math.min(300,(below>180?below:rect.top)-12)+'px',maxWidth:(innerWidth-rect.left-12)+'px'});
    return;
  }
  if(action==='bot-scope'){
    setBotContext(button.form,button.dataset.id);
    button.closest('[popover]').hidePopover();
    button.form.elements.question.focus();
    return;
  }
  if(action==='entity-targets'){
    if(modal?.kind==='item'&&!mayLeaveItem())return;
    const choices=JSON.parse(button.dataset.refs);
    modal={kind:'entity-targets',origin:captureVisit()};
    showModal('Welchen Eintrag meinst du?','<div class="bot-options">'+choices.map(t=>{
      if(t.personId){
        const person=current.data.people.find(p=>p.id===t.personId);
        return person&&person.id!==actor?entityLink(person.name+' / Direktnachricht ('+person.id+')',t):'';
      }
      const p=current.data.projects.find(p=>p.id===t.projectId);
      const item=p?.items.find(i=>i.id===t.itemId);
      return p?entityLink(p.title+' / '+(item?item.title+' ('+name(item.assignee||item.responsible)+', '+item.id.slice(0,8)+')':'Projekt öffnen'),t):'';
    }).join('')+'</div>');
    return;
  }
  if(action==='bot-edit')return botEdit();
  if(action==='bot-confirm'||action==='bot-cancel')return decideBot(action==='bot-confirm'?'confirm':'cancel',button.dataset.token);
  if(action==='bot-settings')return botSettings();
  if(action==='bot-calc-propose'){
    const form=app.querySelector('#bot-form');
    if(form.elements.question.value.trim()){form.elements.question.focus();return;}
    form.elements.question.value='Schlage eine neue Kalkulationsversion für '+id+' vor.';
    form.requestSubmit();return;
  }
  if(action==='bot-calc-open'){
    if(selectProject(id)===false)return;
    openSection('finances');subTab='calculation';render();return;
  }
  if(action==='bot-budget'){
    const form=app.querySelector('#bot-form');
    if(form.elements.question.value.trim()){form.elements.question.focus();return;}
    setBotContext(form,projectId||'');
    form.elements.question.value='Welche Kompetenzen liegen über Budget?';
    form.requestSubmit();return;
  }
  if(action==='bot-start'){
    const form=app.querySelector('#bot-form');
    if(!form.elements.question.value.trim()){form.elements.question.value=id;form.requestSubmit();}
    else form.elements.question.focus();
    return;
  }
  if(action==='bot-prompt'){
    const input=app.querySelector('#bot-form textarea');
    input.value=button.textContent;input.focus();return;
  }
  if(action==='bot-open'||(['page','panel'].includes(action)&&id==='bot')){
    if(bot.deciding)return;
    if(bot.waiting){notify('Agenten beantwortet gerade deine Frage. Bitte kurz warten.','success');if(project())openSection('bot');else{page='bot';render();}return;}
    return openBot(action==='bot-open'?id:'new');
  }
  if(action==='company-setting-tab'){
    page='settings';settingsTab=id;
    render();
    app.querySelector('[data-action="company-setting-tab"][aria-pressed="true"]')?.focus();
  }
  if (action==='page') { if(id==='organizations')orgCompany='';closeMobileNav();directPeer='';if(id==='files')resetAssets('global');else clearFilePreview(); hideChatMatches();chatFocus=null;page=id;render(); }
  if(action==='dashboard-calendar-day'){
    calendarDay=id;
    calendarMonth=id.slice(0,7);
    openSection('calendar');
    return;
  }
  if(action==='book-calendar'){
    const command={action:'booking_add',calendarId:id,day:button.dataset.day,minutes:Number(button.dataset.minutes),costTypeId:'labor'};
    if(checkSeparateTime(command))update(command);
    return;
  }
  if(action==='booking_void'||action==='booking_price'){
    if(confirm(action==='booking_void'?'Diese Buchung stornieren?':'Mit den aktuell hinterlegten Stundensätzen bewerten?'))
      update({action,entryId:id});
    return;
  }
  if(action==='recent-view')return revisit(Number(id));
  if(action==='side-dismiss'||action==='side-open'){
    const [entry]=sideNotices.splice(Number(id),1);
    paintNotices();
    if(entry&&action==='side-open'){
      if(entry.peer)return openDirectChat(entry.peer);
      notificationInbox.openEvent(entry);
    }
    return;
  }
  if(action==='broadcast-thread'){
    if(broadcastThreads.has(id))broadcastThreads.delete(id);
    else broadcastThreads.add(id);
    render();
    app.querySelector('[data-broadcast="'+CSS.escape(id)+'"] [data-action="broadcast-thread"]')?.focus({preventScroll:true});
    return;
  }
  if(action==='broadcast-like'){
    button.disabled=true;
    submitBroadcastInteraction({action:'project_broadcast_like',broadcastId:id,liked:button.getAttribute('aria-pressed')!=='true'})
      .then(ok=>{if(!ok&&button.isConnected)button.disabled=false;});
    return;
  }
  if(action==='broadcast-file'){openSection('files');previewProjectFile(id);return;}
  if(action==='dashboard-broadcast')dashboardBroadcastDialog();
  if(action==='dashboard-edit'){dashboardEditing=!dashboardEditing;render();return;}
  if(action==='project-lifecycle'){
    const p=project(), blockers=projectCloseBlockers(p);
    modal={kind:'project-lifecycle'};
    showModal(p.closedAt?'Projekt wieder öffnen':'Projekt abschließen','<div class="panel-body">'+
      (p.closedAt?'<p>Das Projekt erscheint wieder unter den laufenden Projekten.</p>':
        blockers.length?'<p>Erledige zuerst die folgenden offenen Arbeiten und Freigaben.</p><ul class="dashboard-list">'+
          blockers.map(item=>'<li>'+dashboardItem(item)+status(item)+'</li>').join('')+'</ul>':
          '<p>Das Projekt wird als abgeschlossen markiert. Du kannst es später wieder öffnen.</p>')+
      (p.closedAt||!blockers.length?b(p.closedAt?'Projekt wieder öffnen':'Abschluss bestätigen','project-lifecycle-confirm','','button primary'):'')+'</div>');
    return;
  }
  if(action==='project-lifecycle-confirm'){
    button.disabled=true;
    update({action:project().closedAt?'project_reopen':'project_close'},current.revision,false).then(ok=>{
      if(ok){closeModal();render();notify('Projektstatus gespeichert.','success');}
      else button.disabled=false;
    });
    return;
  }
  if(action==='item-due'||action==='item-mine'){
    if(action==='item-due')itemListFilters.due=itemListFilters.due===id?'':id;
    else {
      itemListFilters.person=itemListFilters.person===actor?'':actor;
      button.closest('.item-list').querySelector('[data-item-list-setting="person"]').value=itemListFilters.person;
    }
    refreshItemList();
    return;
  }
  if(['my-items','project-attention','unassigned-items'].includes(action)){
    if(action==='project-attention'){
      if(selectProject(id,true,'Liste')===false)return;
      if(section!=='project'){section='project';view='Liste';studioId=''}
      studioFilter={attention:true};
    }else if(action==='my-items'||action==='unassigned-items'){
      const target=stModules().find(m=>m.type==='Liste'&&!moduleScope(m))||stModules().find(m=>m.type==='Liste');
      if(target)stGo(target.id);else{section='project';view='Liste';studioId=''}
      studioFilter={user:action==='my-items'?'me':'unassigned'};
      Object.keys(itemListMultiLabels).forEach(key=>itemListFilters[key].clear());
    }
    Object.assign(itemListFilters,{category:'all',status:'',due:'',attention:false,person:''});
    stStore('filter',studioFilter);
    render();
    if(dialog.open)refreshModal();
    return;
  }
  if(action==='kanban-mine'||action==='kanban-due'){
    if(action==='kanban-mine')kanbanMine=!kanbanMine;
    else kanbanDue=kanbanDue===id?'':id;
    render();
    app.querySelector('[data-action="'+action+'"][data-id="'+id+'"]')?.focus({preventScroll:true});
    return;
  }
  if(action==='dashboard-reset'){changeDashboardLayout(Object.keys(dashboardLabels));return;}
  if(action==='dashboard-remove'){changeDashboardLayout(dashboardLayout().filter(entry=>entry!==id));return;}
  if(action==='dashboard-order'){
    const layout=dashboardLayout(), from=layout.indexOf(id), to=from+Number(button.dataset.direction);
    if(from>=0&&layout[to]){
      [layout[from],layout[to]]=[layout[to],layout[from]];
      changeDashboardLayout(layout);
    }
    return;
  }
  if(action==='dashboard-status'){dashboardStatus=dashboardStatus===id?'':id;render();return;}
  if(action==='kanban-sprint'||action==='kanban-level'){
    const fromPicker=button.closest('.kanban-sprint-picker');
    if(action==='kanban-sprint')kanbanSprintFilter=id;
    else kanbanScrumLevel=id;
    render();
    app.querySelector(fromPicker?'.kanban-sprint-picker summary':'[data-action="'+action+'"][aria-pressed="true"]')?.focus({preventScroll:true});
    return;
  }
  if(action==='scrum-close')sprintCloseDialog(id);
  if(action==='scrum-rank-adjacent'){
    saveScrumBoard({action:'scrum_rank',itemId:id,targetId:button.dataset.target,placement:button.dataset.placement});
  }
  if(action==='scrum-card-plan'){
    saveScrumBoard({action:'scrum_plan',itemId:id,sprintId:button.dataset.sprint||null});
  }
  if(action==='scrum-sprint-select'){
    scrumSprint=id;
    render();
  }
  if(action==='schedule-baseline')scheduleBaselineDialog();
  if(action==='gantt-link-mode'||action==='gantt-select-mode'){
    ganttLinkMode=action==='gantt-link-mode'&&!ganttLinkMode;
    ganttLinkSource=null;
    paintGanttLinkMode();
  }
  if(action==='item'&&ganttLinkMode&&button.closest('.gantt')){
    pickGanttLink(id);
    return;
  }
  if(action==='gantt-add-link')ganttDependencyDialog();
  if(action==='gantt-list-links')ganttLinksDialog();
  if(action==='gantt-edit-link')ganttDependencyDialog({source:button.dataset.source,target:button.dataset.target,type:'blocks'});
  if(action==='gantt-remove-link'&&modal?.link){
    const previous=modal.link;
    saveGanttDependency({action:'dependency_edit',itemId:previous.target,previous,remove:true});
  }
  if(action==='project'){
    const fromSwitcher=Boolean(button.closest('.project-switcher'));
    selectProject(id);
    if(fromSwitcher)app.querySelector('.project-switcher summary')?.focus();
  }
  if(action==='project-item'&&selectProject(button.dataset.project)!==false)itemModal(id);
  if (action==='sidebar') { if(project()){sideCollapsed=!sideCollapsed;if(innerWidth>=850)stStore('collapsed',sideCollapsed)}else if(innerWidth<900)mobileCompanyOpen=!mobileCompanyOpen;else stStore('company-collapse',!companyCollapsed()); render(); document.querySelector('[data-action=sidebar]')?.focus(); }
  if(action==='link-change-end'&&selectedLink){
    linkEnd=button.dataset.end;
    paintLinkPorts(document.querySelector('#canvas'));
    document.querySelector('#link-selection-tools [aria-pressed=true]')?.focus({preventScroll:true});
    notify(linkEnd==='source'?'Wähle die neue Startkarte.':'Wähle die neue Zielkarte.','success');
  }
  if(action==='link-remove')editCanvasLink(null,null,true);
  if(action==='item-list-clear-multi'||action==='item-list-clear'){
    const scope=button.closest('.item-list');
    const groups=action==='item-list-clear'?Object.keys(itemListMultiLabels):[id];
    for(const key of groups)itemListFilters[key].clear();
    for(const checkbox of scope.querySelectorAll('[data-item-list-multi]')){
      if(groups.includes(checkbox.dataset.itemListMulti))checkbox.checked=false;
    }
    if(action==='item-list-clear'){
      Object.assign(itemListFilters,{category:'all',status:'',due:'',person:''});
      for(const select of scope.querySelectorAll('[data-item-list-setting]:not([data-item-list-setting="sort"])'))select.value='';
    }
    refreshItemList();
  }
  if(action==='item-list-filter'){
    itemListFilters.category=id;
    refreshItemList();
    (dialog.open?dialog:app).querySelector('[data-action="item-list-filter"][aria-pressed=true]')?.focus({preventScroll:true});
  }
  if(action==='link-mode'){insertion=null;setMode(mode==='link'?'select':'link');}
  if(action==='link-port'||(action==='item'&&mode==='link'&&button.closest('#canvas'))){
    if(mode!=='link')setMode('link');
    pickLinkItem(button.dataset.linkPort||id);
  }
  if(action==='item'&&(!button.closest('#canvas')||mode==='select')){
    if(modal?.kind==='item'&&modal.id!==id&&!mayLeaveItem())return;
    rememberItemOpener(button);
    itemModal(id);
  }
  if(action==='timer-open'){
    if(myTimer()?.projectId===null){watch().open=true;watch().list=false;storeWatch();return paintWatch()}
    if(myTimer()&&myTimer().projectId!==projectId&&selectProject(myTimer().projectId)===false)return;
    return openSection('time');
  }
  if(action==='timer-cancel'&&myTimer()&&confirm('Gestoppte Zeit ohne Buchung verwerfen?'))return update({action:'timer_cancel',timerId:myTimer().id});
  if(action==='timer-item'){
    if(dialog.querySelector('#item-form[data-dirty]')||dialog.querySelector('.item-chat-reply-form textarea')?.value.trim())return notify('Bitte zuerst die Änderungen am Item speichern.');
    const show=()=>{if(dialog.open)closeModal();watch().open=true;watch().list=false;storeWatch();render()};
    if(!myTimer())return update({action:'timer_start',itemId:id,note:''},current.revision,false).then(ok=>{if(ok)show()});
    return show();
  }
  if (action==='panel') {
    if(id==='org-builder')orgPlacement=null;
    if(id==='chat'){directPeer='';chatFocus=null;}
    openSection(id);
    app.querySelector('.project-rail .selected')?.focus({preventScroll:true});
  }
  if(action==='chat-drawer'){
    const chat=button.closest('.chat');
    chat.dataset.drawer=chat.dataset.drawer===id?'':id;
  }
  if(action==='entity-peer')return openDirectChat(id);
  if(action==='direct-peer'){
    hideChatMatches();chatFocus=null;directPeer=id;render();
    app.querySelector('#direct-form textarea')?.focus();
  }
  if(['channel','mention','company-chat-channel'].includes(action))directPeer='';
  if(action==='company-chat-channel'){
    hideChatMatches();
    chatFocus=null;
    companyChatChannel=id;
    render();
    app.querySelector('.chat-sidebar [aria-current]')?.focus();
  }
  if(action==='channel'&&studioPanel==='chat'){directPeer='';channel=id;chatFocus=null;render();return}
  if (action==='channel'||action==='mention') { hideChatMatches();chatFocus=button.dataset.message?{messageId:button.dataset.message,scroll:true}:null;channel=id; session=null; openSection('chat'); }
  if (action==='chat-select-item') chooseChatMatch(Number(button.dataset.index));
  if(action==='project-view'){
    const next=button.dataset.view;
    if(next===view||!projectViews(project()).includes(next))return;
    if(canvasItemDraft){notify('Speichere oder verwirf zuerst das neue Item.');return;}
    const sprint=view==='Backlog'&&next==='Canvas'?pendingCanvasSprints.get(projectId):null;
    noteDraft=null;
    insertion=null;
    mode='select';
    view=next;
    render();
    if(sprint){
      pendingCanvasSprints.delete(projectId);
      revealSprint(sprint);
    }
    app.querySelector('.view-tab[aria-pressed=true]')?.focus({preventScroll:true});
    return;
  }
  if (action==='walkthrough') walkSetup();
  if (action==='stakeholder-map') showStakeholders(id);
  if (action==='project-budget') showProjectBudget(id);
  if (action==='stakeholder-select'){if(!dialog.open&&section==='stakeholders'){chosenStakeholder=button.dataset.person;render()}else showStakeholders(modal.id,button.dataset.person)}
  if (action==='calendar-new'||action==='calendar-edit') calendarEditor(id);
  if (action==='calendar-day') {calendarDay=id;calendarMonth=id.slice(0,7);openSection('calendar');}
  if (action==='calendar-prev'||action==='calendar-next') {
    calendarMonth=moveMonth(calendarMonth,action==='calendar-next'?1:-1);
    calendarDay=calendarMonth+'-01';
    openSection('calendar');
  }
  if(action==='org-select'){
    if(!project())orgCompany=companyOf(current.data.organizationCharts.find(c=>c.id===id));
    activeOrgChart=id;
    showOrgCanvas();
    app.querySelector('.chart-navigation [aria-pressed=true]')?.focus({preventScroll:true});
    return;
  }
  if (action==='org-new') {
    inlineChart(orgCompany||current.data.company.name);
  }
  if (action==='org-team'&&!orgSkipClick&&!orgHand) orgEditor(button.dataset.chart,id);
  if(action==='org-frame-edit'&&!orgSkipClick){
    const chart=current.data.organizationCharts.find(entry=>entry.id===orgViewport()?.dataset.chart);
    const frame=chart?.frames?.find(entry=>entry.id===id);
    if(frame)orgTeamFrameEditor(chart.id,frame,frame);
  }
  if(action==='org-frame-remove'&&!orgSkipClick){
    const chartId=orgViewport()?.dataset.chart;
    if(chartId)update({action:'org_frame',chartId,frameId:id,remove:true},current.revision,false).then(ok=>{if(ok)showOrgCanvas();});
  }
  if(action==='org-resource-remove-confirm'&&modal?.kind==='org-resource-remove'){
    const {chartId,id:teamId}=modal;
    button.disabled=true;
    update({action:'org_resource_remove',chartId,teamId},current.revision,false).then(ok=>{
      if(ok)showOrgCanvas();
      else if(button.isConnected)button.disabled=false;
    });
  }
  if(action==='org-return')showOrgCanvas();
  if(action==='org-snap'){
    snapToOrgGrid=!snapToOrgGrid;
    preferences.setItem('suprgrid-org-snap',snapToOrgGrid?'on':'off');
    button.setAttribute('aria-pressed',String(snapToOrgGrid));
    button.innerHTML=bootstrapIcon(snapToOrgGrid?'magnet-fill':'magnet');
  }
  if(action==='org-hand'){orgHand=!orgHand;setOrgPlacement(null);}
  if(action==='org-placement')setOrgPlacement(orgPlacement===id?null:id);
  if(action==='org-zoom-in'||action==='org-zoom-out'){
    const viewport=orgViewport();
    zoomOrg(viewport,orgCamera(viewport).zoom*(action==='org-zoom-in'?1.25:.8));
  }
  if(action==='org-layout'){
    const chartId=orgViewport()?.dataset.chart;
    orgCameras.delete(chartId);
    update({action:'org_layout',chartId});
  }
  if (action==='approval-config'||action==='approval-template'||action==='work-package-approval-add') approvalEditor(action,id);
  if (action==='approval-step-add') document.querySelector('#approval-step-list')?.insertAdjacentHTML('beforeend',stepMarkup());
  if (action==='approval-step-remove') button.closest('.approval-step-row')?.remove();

  if(action==='new-project')return startJourney();
  if(action==='resource-new'){
    newResourceDialog();
  }
  if(action==='resource-profile'&&!orgSkipClick)resourceProfile(id,null);
  if(action==='resource-project')selectProject(id);
  if(action==='resource-edit')resourceEditor(id,modal?.kind==='resource-profile'?modal.returnTo:null);
  if(action.startsWith('setup-')){
    const form=button.closest('#new-project-form');
    if(!form)return;
    if(action==='setup-step'){
      modal.quick=false;
      modal.reviewing=modal.step===5;
      syncSetup(form,Number(button.dataset.step));
    }
    if(action==='setup-back'){
      const step=modal.quick?modal.quickFrom??0:modal.step-1;
      modal.quick=false;modal.reviewing=false;
      syncSetup(form,step);
    }
    if(action==='setup-quick'&&validateSetupStep(form,modal.step)){
      modal.quickFrom=modal.step;
      modal.quick=true;
      syncSetup(form,5);
    }

    if(action==='setup-add-person'){
      const role=button.dataset.role;
      if(role==='sponsor'&&form.querySelector('[data-setup-role=sponsor]'))return form.querySelector('[data-setup-role=sponsor] input').focus();
      const list=form.querySelector('#setup-new-people');
      list.insertAdjacentHTML('beforeend',setupPersonRow(role));
      list.lastElementChild.querySelector('input').focus();
    }
    if(action==='setup-remove-person')button.closest('[data-setup-role]').remove();
    if(action==='setup-workflow-preview'){
      const workflow=current.data.workflows.find(entry=>entry.id===id);
      form.querySelector('#setup-workflow-preview').innerHTML=workflowPreview(workflow);
      paintWorkflowPreview();
    }
  }
  if(['review-check-add','review-check-remove','review-reorder','approval-step-add','approval-step-remove','setup-remove-person','setup-add-person'].includes(action)&&button.form)
    button.form.dataset.dirty='1';
  if(action==='review-check-add'){
    const list=button.closest('[data-review-checks]').querySelector('.review-check-items');
    list.insertAdjacentHTML('beforeend',reviewCheckRow({title:'',done:false},true));
    list.lastElementChild.querySelector('.checklist-title').focus();
  }
  if(action==='review-check-remove'){button.closest('.review-check-row').remove();scheduleItemStructure()}
  if(action==='review-reorder'){
    const select=dialog.querySelector('[name="review:'+button.dataset.field+'"]');
    const options=[...select.options];
    const indexes=options.flatMap((option,index)=>option.selected?[index]:[]);
    if(Number(button.dataset.direction)>0)indexes.reverse();
    for(const index of indexes){
      const option=options[index],neighbor=options[index+Number(button.dataset.direction)];
      if(!neighbor||neighbor.selected)continue;
      if(Number(button.dataset.direction)<0)neighbor.before(option);
      else neighbor.after(option);
    }
    select.focus();
  }
  if(action==='done-template-edit')doneTemplateEditor(id);
  if(action==='charter-submit')update({action:'charter_submit'});
  if(action==='package-task-new')createItemDialog('task',id);
  if(action==='asset-menu'){openAssetMenu(button);return;}
  if(action==='asset-tab'){
    resetAssets(id);render();
    app.querySelector('.section-tabs [aria-pressed=true]')?.focus({preventScroll:true});
    return;
  }
  if(action==='asset-folder'){
    clearFilePreview();assetState.folder=id||null;assetState.search='';render();
    app.querySelector('.asset-crumb:last-child')?.focus({preventScroll:true});
    return;
  }
  if(action==='asset-close'){clearFilePreview();paintFilePreview();return;}
  if(action==='asset-pick'||action==='asset-version'){
    const input=app.querySelector('#asset-picker');
    if(!input||assetState.progress)return;
    input.multiple=action==='asset-pick';
    input.dataset.root=input.multiple?'':id;
    input.click();return;
  }
  if(action==='asset-new-folder'){
    if(filePreview){clearFilePreview();paintFilePreview();}
    if(demoSession)return notify('In der Demo können keine Ordner angelegt werden.');
    newFolderDialog();
    return;
  }
  if(action==='preview-project-file')previewProjectFile(id);
  if(action==='download-project-file')downloadProjectFile(id);
  if(action==='local-invite')projectLocalInvite();
  if(action==='local-logout'){
    workspaceFetch('/api/local-logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(response=>{
      if(!response.ok){notify('Abmelden fehlgeschlagen.');return;}
      projectId=null;
      showLocalLogin();
    }).catch(()=>notify('Abmelden fehlgeschlagen.'));
  }
  if(action==='canvas-snap'){
    snapToCanvasGrid=!snapToCanvasGrid;
    preferences.setItem('suprgrid-canvas-snap',snapToCanvasGrid?'on':'off');
    button.setAttribute('aria-pressed',String(snapToCanvasGrid));
    button.innerHTML=bootstrapIcon(snapToCanvasGrid?'magnet-fill':'magnet');
  }
  if(action==='scrum-frame-rename'){
    const sprint=items().find(item=>item.id===id&&item.type==='sprint');
    if(!sprint)return;
    modal={kind:'scrum-frame-rename',id};
    showModal('Sprint umbenennen','<form id="scrum-frame-rename-form" class="panel-body"><label>Name<input name="title" value="'+
      e(sprint.title)+'" maxlength="180" required autofocus></label><button class="button primary">Speichern</button></form>');
    return;
  }
  if(action==='scrum-frame-align'){
    const frame=button.closest('[data-scrum-frame]');
    if(!frame||savingPosition)return;
    const gesture={...scrumFrameDraft(frame),resize:true};
    applyScrumFrameGesture(gesture,0,0);
    const box=Object.fromEntries(Object.entries(gesture.next).map(([key,value])=>[key,Math.round(value)]));
    const points=gesture.reflow.map(({id,x,y})=>({id,x:Math.round(x),y:Math.round(y)}));
    savingPosition=true;
    update({action:'scrum_frame_resize',itemId:id,layer,box,points},gesture.revision,false).finally(()=>{
      savingPosition=false;
      if(projectId===gesture.projectId)render();
    });
    return;
  }
  if(action==='scrum-frame-kanban'){
    kanbanSprintFilter=id;
    kanbanScrumLevel='stories';
    view='Kanban';
    render();
    return;
  }
  if(action==='scrum-start'){
    const sprint=items().find(item=>item.id===id);
    const goal=sprint&&items().find(item=>item.id===sprint.sprintGoalId||item.type==='sprint_goal'&&item.sprintId===id);
    const missingDates=sprint&&(!sprint.startsOn||!(sprint.dueOn||sprint.endsOn));
    const missingGoal=!goal||goal.title==='Sprint-Ziel festlegen';
    if(missingDates||missingGoal){
      modal={kind:'sprint-readiness'};
      showModal('Sprint vorbereiten','<div class="panel-body"><p>Ergänze die fehlenden Angaben oder starte den Sprint mit offenen Planungspunkten.</p>'+
        (missingDates?'<p>'+b('Sprintzeitraum ergänzen','item','data-id="'+e(id)+'"','button')+'</p>':'')+
        (missingGoal?'<p>'+(goal?b('Sprint-Ziel bearbeiten','item','data-id="'+e(goal.id)+'"','button'):'Ein Sprint-Ziel fehlt.')+'</p>':'')+
        b('Trotzdem starten','scrum-start-confirm','data-id="'+e(id)+'"','button')+'</div>');
      return;
    }
  }
  if(['scrum-start','scrum-start-confirm','scrum-reopen'].includes(action)){
    button.disabled=true;
    update({action:action==='scrum-reopen'?'scrum_reopen':'scrum_start',itemId:id}).then(ok=>{
      if(ok&&action==='scrum-start-confirm')closeModal();
      if(!ok&&button.isConnected)button.disabled=false;
    });
    return;
  }
  if(action==='canvas-backlog-detail'){
    createItemDialog(canvasBacklogType,null,false,null,true);
    return;
  }
  if(action==='tutorial-toggle'){
    tutorialMode=!tutorialMode;
    render();
    app.querySelector('[data-action="tutorial-toggle"]')?.focus({preventScroll:true});
    return;
  }
  if(action==='tutorial-item'){
    showTutorialItem(id);
    return;
  }
  if(action==='canvas-backlog-toggle'){
    canvasBacklogOpen=!canvasBacklogOpen;
    render();
    const focus=canvasBacklogOpen?(app.querySelector('#canvas-backlog input')||app.querySelector('#canvas-backlog header button')):
      app.querySelector('.canvas-bottom [data-action="canvas-backlog-toggle"]');
    focus?.focus({preventScroll:true});
    return;
  }
  if(action==='first-grid')return startCanvasItem(project().method==='classic'?'work_package':'epic',null,null);
  if(action==='canvas-undo')undoCanvasAction();
  if(action==='scrum-structure'||action==='canvas-item-picker'||action==='canvas-item-near')canvasItemPicker(button,action==='canvas-item-near'?id:null);
  if(action==='kanban-item-picker'&&kanbanStatuses.includes(id))createItemDialog(project().method==='classic'?'task':'user_story',null,false,id);
  if(action==='gantt-item-picker')createItemDialog(project().method==='classic'?'work_package':'task',null,true);
  if(action==='canvas-item-type'){
    const {trigger,side}=button.closest('#canvas-item-picker').dataset;
    startCanvasItem(button.dataset.type,trigger,side);
  }
  if(action==='canvas-item-cancel'&&!savingPosition)cancelCanvasItem();
  if (action==='new-item'){button.closest('#canvas-item-picker')?.remove();createItemDialog(button.dataset.type)}
  if (action==='criterion-add'||action==='criterion-remove'){
    const form=button.closest('#item-form, #new-project-form');
    if(!form)return;
    form.dataset.dirty='1';
    if(action==='criterion-add'){
      const list=form.querySelector('#goal-criteria');
      list.insertAdjacentHTML('beforeend',criterionRow({},true));
      list.lastElementChild.querySelector('input').focus();
    }else{
      button.closest('.criterion-row').remove();
      form.querySelector('[data-action="criterion-add"]').focus();
    }
  }
  if (action==='check-add'||action==='check-remove') {
    const form=button.closest('#item-form');
    if(!form)return;
    form.dataset.revision ||= String(current.revision);
    form.dataset.dirty='1';
    if(action==='check-add'){
      const list=form.querySelector('#checklist-items');
      list.insertAdjacentHTML('beforeend',checklistRow({title:'',done:false},true));
      list.lastElementChild.querySelector('.checklist-title').focus();
    }else{
      button.closest('.checklist-row').remove();scheduleItemStructure();
      form.querySelector('[data-action="check-add"]').focus();
    }
    paintItemChecklist();
  }


  if(action==='archive-item')archiveCanvasItem(id,false);
  if(action==='restore-item')update({action:'restore_item',itemId:id}).then(ok=>{
    if(ok)notify('Item wiederhergestellt.','success');
  });
  if(action==='complete-work-package'){
    const form=dialog.querySelector('#item-form');
    if(form?.dataset.dirty){
      form.elements.status.value='done';
      form.requestSubmit();
    }else{
      button.disabled=true;
      update({action:'set_item_status',status:'done'}).then(ok=>{
        if(ok)notify('Arbeitspaket als erledigt gespeichert.','success');
        else if(button.isConnected)button.disabled=false;
      });
    }
  }
  if(action==='item-chat-reply')openItemReply(button);
  if(action==='item-chat-cancel')closeItemReply(button.closest('form'));
  if(action==='item-approval-file'){
    openSection('files');
    previewProjectFile(id);
  }
  if(action==='close'){if(modal?.kind==='item')return leaveItemCard();if(mayLeaveItem())dismissDialog()}
  if(session?.shared&&['previous','next','defer'].includes(action)){
    navigateSharedWalk(action==='next'&&session.index===session.queue.length-1?'end':action);
    return;
  }
  if (action==='previous'&&session) itemModal(session.queue[--session.index]);
  if (action==='next'&&session) { if(session.index===session.queue.length-1) closeModal(); else itemModal(session.queue[++session.index]); }
  if (action==='defer'&&session) { session.queue.push(...session.queue.splice(session.index,1)); itemModal(session.queue[session.index]); }
});
document.addEventListener('change', event=>{
  if(event.target.id==='schedule-baseline'){
    scheduleBaselineVersion=Number(event.target.value);
    const previous=app.querySelector('.gantt-scroll');
    const scroll=[previous.scrollLeft,previous.scrollTop];
    render();
    app.querySelector('.gantt-scroll')?.scrollTo(...scroll);
    app.querySelector('#schedule-baseline')?.focus();
    return;
  }
  const el=event.target;
  if(el.closest('#stakeholder-form')&&el.name==='personId'){if(!dialog.open&&section==='stakeholders'){chosenStakeholder=el.value;render()}else showStakeholders(modal.id,el.value)}
  if(el.closest('#approval-editor')&&el.name==='override'){
    const group=document.querySelector('#approval-override');
    group.hidden=!el.checked;
    group.disabled=!el.checked;
  }
  if(el.closest('#approval-editor')&&el.name==='workflowId'){
    const workflow=workflowsFor(current.data).find(flow=>flow.id===el.value);
    document.querySelector('#approval-step-list').innerHTML=workflow.steps.map(stepMarkup).join('');
  }
  if(el.name==='sourceProjectId'&&el.form?.id==='workflow-form'){
    const source=current.data.projects.find(entry=>entry.id===el.value);
    el.form.querySelector('.workflow-source-items').innerHTML=workflowSourceItems(source);
  }
  if(el.id==='dashboard-add'&&Object.hasOwn(dashboardLabels,el.value)){
    changeDashboardLayout([...dashboardLayout(),el.value]);
    app.querySelector('#dashboard-add')?.focus();
    return;
  }
  if(el.id==='dashboard-type'){
    dashboardType=el.value;
    dashboardStatus='';
    render();
    app.querySelector('#dashboard-type')?.focus();
    return;
  }
  if(el.matches('.canvas-backlog-sprint')&&el.value){
    const entry=items().find(item=>item.id===el.dataset.id);
    if(entry)assignCanvasBacklog(entry,el.value,current.revision);
    el.value='';
    return;
  }
  if(el.id==='scrum-gantt-enabled'){
    el.disabled=true;
    update({action:'scrum_gantt',enabled:el.checked}).then(ok=>{if(!ok)openSection('settings');});
    return;
  }
  if(el.matches('.project-open-view')&&el.value){
    if(selectProject(el.dataset.projectId)!==false)stGo(el.value);
    app.querySelector('.view-tab[aria-pressed=true]')?.focus();
    return;
  }
  if(el.type==='checkbox'&&el.form?.id==='company-role-matrix'){
    const [role,right,level]=el.name.split(':');
    const paired=el.form.elements.namedItem(role+':'+right+':'+(level==='edit'?'view':'edit'));
    if(paired&&((level==='edit'&&el.checked)||(level==='view'&&!el.checked)))paired.checked=el.checked;
    return;
  }
  if (el.id==='actor') {
    const fromDesk=!!el.closest('.nb-desk');
    if(fromDesk){page='desk';studioPanel=''}
    companyChatChannel=null;
    current.data.channels=[];
    current.data.messages=[];
    actor=el.value;
    clearSavedViews();
    if(project()&&!canSeeProject(project())){
      projectId=null;
      page='projects';
      closeModal();
    }
    if(!demoSession)preferences.setItem('offspan-person',actor);
    current.notifications=[];current.inbox={};current.inboxRevision=0;
    if(fromDesk)app.innerHTML='<p class="loading">Arbeitsplatz wird geladen …</p>';
    else render();
    pull(true).catch(()=>{if(fromDesk){projectId=null;page='account';render()}notify('Profil konnte nicht geladen werden.')});
  }

});
document.addEventListener('keydown',event=>{
  const switcher=document.querySelector('.project-switcher[open]');
  if(event.key==='Escape'&&switcher){
    switcher.open=false;
    switcher.querySelector('summary').focus();
    return;
  }
  if(event.key==='Escape'&&!dialog.open&&view==='Gantt'&&ganttLinkMode){
    ganttLinkMode=false;
    ganttLinkSource=null;
    paintGanttLinkMode();
    return;
  }
  if(event.key==='Escape'&&orgPlacement){
    event.preventDefault();
    setOrgPlacement(null);
    return;
  }
  if(event.key==='Escape'&&!event.defaultPrevented&&dialog.open&&dialog.classList.contains('menu-dialog')){
    event.preventDefault();
    dismissDialog();
  }
});
function outsideItem(ev){
 if(ev.target!==dialog||modal?.kind!=='item')return false;
 const rect=dialog.getBoundingClientRect();
 return ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom;
}
let itemBackdrop=false;
dialog.addEventListener('pointerdown',ev=>{
 itemBackdrop=outsideItem(ev)&&ev.button===0;
 const menu=dialog.querySelector('.item-block-menu[open]');
 if(menu&&!menu.contains(ev.target))menu.open=false;
});
async function leaveItemCard(){
 const form=dialog.querySelector('#item-form');
 if(!form||!dialog.open)return;
 while(form.isConnected&&(itemCoreSaving||dialog.querySelector('[data-saving-record]')||form.dataset.autobusy))await new Promise(resolve=>setTimeout(resolve,35));
 if(!form.isConnected||!dialog.open)return;
 const cost=dialog.querySelector('#item-cost-form[data-dirty]');
 if(cost){
  if(!cost.reportValidity())return;
  clearTimeout(editTimers.get(cost));
  const command=autosaveCommand(cost);
  if(!command)return notify('Bitte prüfe die Kostenfelder.');
  if(!await update(command,Number(cost.dataset.revision||current.revision),false))return;
  delete cost.dataset.dirty;dropLocal(recoveryKey(cost));
  form.dataset.revision=String(current.revision);render();
 }
 if(form.dataset.dirty&&form.querySelector('[name=description]')&&dialog.querySelector('[form=item-form].primary')){
  if(!form.reportValidity())return;
  clearTimeout(stAuto);
  form.dataset.saving=form.dataset.sequence||'0';
  form.dataset.sequence=form.dataset.saving;
  form.dataset.autosave='1';
  form.requestSubmit();
  while(form.isConnected&&form.dataset.autobusy)await new Promise(resolve=>setTimeout(resolve,35));
  if(!form.isConnected||form.dataset.dirty)return;
 }
 if(dialog.open&&mayLeaveItem())dismissDialog();
}
dialog.addEventListener('click',ev=>{
 if(itemBackdrop&&outsideItem(ev))leaveItemCard();
 itemBackdrop=false;
});
dialog.addEventListener('cancel',event=>{
  event.preventDefault();
  if(modal?.kind==='item')return leaveItemCard();
  if(mayLeaveItem())dismissDialog();
});
dialog.addEventListener('close',()=>{ if(!dialog.open){clearFilePreview();modal=null;session=null;syncMenuBackground();restoreItemOpener();} });
document.addEventListener('submit',async event=>{
  if(event.target.matches('.dashboard-broadcast-comment')){
    event.preventDefault();
    const form=event.target, button=form.querySelector('button');
    if(button.disabled)return;
    const text=form.elements.text.value.trim();
    if(!text)return;
    button.disabled=true;
    if(!await submitBroadcastInteraction({action:'project_broadcast_comment',broadcastId:form.dataset.id,text})&&button.isConnected)button.disabled=false;
    return;
  }
  if(!event.target.id&&!event.target.matches('.item-chat-reply-form'))return;
  event.preventDefault();
  const form=event.target;
  const data=new FormData(form);
  if(form.id==='time-clock'){
    const t=myTimer(),command={...Object.fromEntries(data),action:!t?'timer_start':t.stopped?'timer_book':'timer_stop',timerId:t?.id};
    if(t?.stopped){
      command.minutes=Number(command.minutes);command.billable=data.has('billable');
      if(!checkSeparateTime(command))return;
    }
    if(event.submitter)event.submitter.disabled=true;
    try{if(await update(command)&&t?.stopped)notify('Zeit gebucht.','success');}
    finally{if(event.submitter)event.submitter.disabled=false;}
    return;
  }
  if(form.dataset.budgetAction){
    const command=form.id==='calc-editor'?calcPayload(form):Object.fromEntries(data);
    if(form.id==='skill-rate'&&current.data.competencyRates?.some(r=>r.id===command.skill&&r.date===command.date)&&
      !confirm('Den Satz für diesen Stichtag ersetzen? Bereits freigegebene Kalkulationen bleiben unverändert.'))return;
    if(event.submitter)event.submitter.disabled=true;
    try{
      if(await update({...command,action:form.dataset.budgetAction},current.revision,false)){
        calcView=null;render();notify('Gespeichert.','success');
      }
    }finally{if(event.submitter)event.submitter.disabled=false;}
    return;
  }
  if(form.id==='cost-type'||form.hasAttribute('data-rate')||['booking-time','booking-item','booking-expense'].includes(form.id)){
    const command=Object.fromEntries(data);
    if(form.id==='cost-type')command.action='cost_type';
    else if(form.hasAttribute('data-rate'))Object.assign(command,{action:'rate_save',personId:form.dataset.rate});
    else Object.assign(command,{action:'booking_add',minutes:Number(data.get('hours'))*60+Number(data.get('part')),billable:data.has('billable')});
    if(modal?.kind==='item'&&dialog.querySelector('#item-form[data-dirty]'))return notify('Speichere zuerst die Änderungen am Item.');
    if(['booking-item','booking-time'].includes(form.id)&&!checkSeparateTime(command))return;
    if(form.id==='booking-item'&&dialog.querySelector('.item-chat-reply-form textarea')?.value.trim())
      return notify('Bitte schließe zuerst deine Antwort im Chat ab.');
    if(event.submitter)event.submitter.disabled=true;
    try{
      if(await update(command))notify(command.action==='booking_add'?'Buchung gespeichert.':'Gespeichert.','success');
    }finally{if(event.submitter)event.submitter.disabled=false;}
    return;
  }
  if(form.id==='bot-edit')return decideBot('revise',form.dataset.token,{...Object.fromEntries(data),memberIds:data.getAll('memberIds')});
  if(form.id==='bot-form')return askBot(form);
  if(form.id==='bot-settings'){
    try{await botApi('save',{model:data.get('model')});closeModal();notify('Modell gespeichert','success');}
    catch(err){notify(err.message);}
    return;
  }
  if(form.id==='gantt-dependency-form'){
    const previous=modal?.link;
    const sourceId=data.get('source');
    const targetId=data.get('target');
    if(sourceId&&targetId)await saveGanttDependency(previous?
      {action:'dependency_edit',itemId:previous.target,previous,sourceId,targetId}:
      {action:'dependency_add',itemId:targetId,sourceId});
    return;
  }
  if(form.id==='schedule-baseline-form'){
    const submit=form.querySelector('button[type="submit"],button:not([type])');
    submit.disabled=true;
    if(await update({action:'save_schedule_baseline',reason:data.get('reason')||''},current.revision,false)){
      scheduleBaselineVersion=null;
      closeModal();
      render();
    }else if(submit.isConnected)submit.disabled=false;
    return;
  }
  if(form.id==='new-project-form') {
    if(!validateSetupStep(form,modal.step))return;
    if(modal.step<5){const next=modal.reviewing?5:modal.step+1;modal.reviewing=false;syncSetup(form,next);return;}
    const submit=form.querySelector('#setup-next');
    if(submit.disabled)return;
    submit.disabled=true;
    if(await update({action:'create_project',...setupPayload(form)},current.revision,false))selectProject(current.data.projects.at(-1).id);
    else submit.disabled=false;
    return;
  }
  if(form.id==='inline-note') {
    if(!noteDraft)return;
    const draft=noteDraft;
    const ok=await update({action:draft.id?'note_edit':'note_create',noteId:draft.id,layer:draft.layer,anchorId:draft.anchorId,
      x:draft.x,y:draft.y,text:data.get('text')},draft.revision,false);
    if(ok){noteDraft=null;render();}
    return;
  }
  if(form.id==='canvas-item-draft'){
    const draft=canvasItemDraft;
    if(!draft||savingPosition)return;
    const type=draft.type;
    const unplanned=project().method==='agile'&&['epic','user_story','task','spike'].includes(type);
    const layoutLayer=unplanned?Math.max(layer,type==='task'?3:2):visible({type})?layer:['task','spike'].includes(type)?3:2;
    const canvasPosition={layer:layoutLayer,x:Math.round(draft.point.x),y:Math.round(draft.point.y)};
    const sameCamera={...camera()};
    const existingSprints=type==='sprint'?new Set(items().map(item=>item.id)):null;
    savingPosition=true;
    const next=draft.next,known=new Set(items().map(i=>i.id));
    const saved=await update({action:'create_item',...Object.fromEntries(data),type,...draft.owner,predecessor:draft.predecessor,canvasPosition},current.revision,false);
    savingPosition=false;
    if(saved&&canvasItemDraft===draft){
      canvasItemDraft=null;
      if(unplanned)canvasBacklogOpen=true;
      if(layer!==layoutLayer){layer=layoutLayer;Object.assign(camera(),sameCamera);}
      render();
      const sprint=existingSprints&&items().find(item=>item.type==='sprint'&&!existingSprints.has(item.id));
      if(sprint)revealSprint(sprint.id);
      const created=items().find(i=>!known.has(i.id)&&i.type===type);
      if(next&&created){
        const child=next==='child',classic=type==='work_package';
        const owner=child?(classic?{parentId:created.id}:{epicId:created.id}):draft.owner;
        startCanvasItem(child?(classic?'task':'user_story'):type,null,null,
          {x:draft.point.x+(child?draft.point.width+32:0),y:draft.point.y+(child?0:185)},owner);
        if(canvasItemDraft)canvasItemDraft.continuation=true;
        return;
      }
      notify('Item angelegt.','success');
    }
    return;
  }
  if(form.id==='canvas-backlog-quick'){
    const title=String(data.get('title')||'').trim();
    const type=data.get('type');
    if(!title||!canvasBacklogTypes.includes(type)||canvasBacklogSaving)return;
    const before=projectId;
    canvasBacklogSaving=true;
    form.elements.title.readOnly=true;
    const saved=await update({action:'create_item',type,title},current.revision,false);
    canvasBacklogSaving=false;
    if(projectId!==before)return;
    if(!saved){form.elements.title.readOnly=false;return;}
    canvasBacklogTitle='';
    render();
    app.querySelector('#canvas-backlog-quick input')?.focus({preventScroll:true});
    return;
  }
  if(form.id==='scrum-frame-rename-form'){
    if(await update({action:'scrum_frame_rename',itemId:modal.id,title:data.get('title')},current.revision,false)){
      closeModal();
      render();
    }
    return;
  }
  if(form.id==='dashboard-broadcast-form'){
    const submit=form.querySelector('button.primary');
    if(submit.disabled)return;
    submit.disabled=true;
    if(await update({action:'project_broadcast',title:data.get('title'),text:data.get('text'),references:[...(broadcastReferences.get(form.elements.text)?.values()||[])].filter(ref=>data.get('text').includes(ref.token))},current.revision,false)){
      closeModal();
      render();
      notify('Project Broadcast veröffentlicht.','success');
    }else if(submit.isConnected)submit.disabled=false;
    return;
  }
  if(form.id==='sprint-close-form'){
    const id=modal.id, nextSprintId=data.get('nextSprintId')||null;
    const submit=form.querySelector('button.primary');
    if(submit.disabled)return;
    submit.disabled=true;
    if(await update({action:'scrum_close',itemId:id,nextSprintId},current.revision,false)){
      closeModal();
      scrumExpandedSprints.add(id);
      scrumSprint=id;
      render();
      notify('Sprint abgeschlossen.','success');
    }else if(submit.isConnected)submit.disabled=false;
    return;
  }
  if(form.id==='new-item-form') {
    const {parentId,fromGantt,kanbanStatus,kanbanSprint,fromBacklog,fromCanvasBacklog}=modal;
    const projectBefore=projectId;
    const existing=new Set(items().map(item=>item.id));
    const submit=form.querySelector('button.primary');
    if(submit.disabled)return;
    submit.disabled=true;
    if(!await update({action:'create_item',...Object.fromEntries(data),...effortPayload(form),tagIds:data.getAll('tagId'),parentId,sprintId:kanbanSprint&&['epic','user_story','task','spike','increment'].includes(data.get('type'))?kanbanSprint:undefined,status:kanbanStatus||undefined,criticalPath:data.has('criticalPath')},current.revision,false)){
      if(submit.isConnected)submit.disabled=false;
      return;
    }
    if(projectId!==projectBefore)return;
    const sprint=data.get('type')==='sprint'&&items().find(item=>item.type==='sprint'&&!existing.has(item.id));
    if(fromBacklog&&sprint){
      scrumSprint=sprint.id;
      pendingCanvasSprints.set(projectId,sprint.id);
    }
    if(fromCanvasBacklog)canvasBacklogTitle='';
    if(fromGantt||kanbanStatus||fromBacklog||fromCanvasBacklog||scrumStructure.includes(data.get('type')))closeModal();
    render();
    if(sprint&&section==='project'&&view==='Canvas')revealSprint(sprint.id);
    if(fromGantt||kanbanStatus){
      const added=items().find(item=>!existing.has(item.id));
      const id=added?CSS.escape(added.id):null;
      const card=id?app.querySelector(fromGantt?'[data-gantt-row="'+id+'"] [data-action="item"]':'.kanban-card[data-id="'+id+'"]'):null;
      card?.scrollIntoView({block:'nearest',inline:'nearest'});
      card?.focus({preventScroll:true});
      notify(added&&!stMatch(added)?'Angelegt. Die aktuellen Filter blenden das Item aus.':'Item angelegt.','success');
    }else if(fromCanvasBacklog){
      app.querySelector('#canvas-backlog-quick input')?.focus({preventScroll:true});
      notify('Item im Backlog angelegt.','success');
    }else if(fromBacklog)notify('Item angelegt.','success');
    else if(parentId){itemModal(parentId);notify('Aufgabe zugeordnet.','success');}
    else if(scrumStructure.includes(data.get('type'))){notify('Scrum-Struktur ergänzt.','success')}
    else openSection('artifacts');
    return;
  }
  if(form.id==='stakeholder-form'){
    const ok=await update({action:'stakeholder_save',itemId:modal?.id||stStake()?.id,...Object.fromEntries(data)},Number(form.dataset.revision||current.revision));
    if(ok)notify('Stakeholder gespeichert.');
    return;
  }
  if(form.id==='item-cost-form'||form.id==='budget-plan-form'){
    if(await update({action:form.id==='item-cost-form'?'costs':'budget_plan',...Object.fromEntries(data)}))notify('Budgetwerte gespeichert.');
    return;
  }
  if(form.id==='calendar-form'){
    const startsAt=localToIso(data.get('start')),endsAt=localToIso(data.get('end'));
    if(!startsAt||!endsAt)return notify('Gib einen gültigen Beginn und ein gültiges Ende ein.');
    if(await update({action:'calendar_save',eventId:modal.id,title:data.get('title'),startsAt,endsAt,frequency:data.get('frequency'),until:data.get('until'),attendeeIds:data.getAll('attendee')})){
      calendarDay=data.get('start').slice(0,10);calendarMonth=calendarDay.slice(0,7);openSection('calendar');
    }
    return;
  }
  if(form.id==='org-frame-form'){
    const {chartId,id:frameId,box}=modal;
    if(await update({action:'org_frame',chartId,frameId,box,title:data.get('title')},current.revision,false))showOrgCanvas();
    return;
  }
  if(form.id==='org-chart-form'){
    const charts=new Set(current.data.organizationCharts.map(chart=>chart.id));
    if(await update({action:'org_chart',title:data.get('title')})){
      activeOrgChart=current.data.organizationCharts.find(chart=>!charts.has(chart.id))?.id||activeOrgChart;
      showOrgCanvas();
    }
    return;
  }
  if(form.id==='org-team-form'){
    const {chartId,id,orgKind,position}=modal;
    if(await update({action:'org_team',chartId,teamId:id,orgKind,position,memberIds:data.getAll('member'),...Object.fromEntries(data),tagIds:data.getAll('tagId')})){
      activeOrgChart=chartId;
      showOrgCanvas();
    }
    return;
  }
  if(form.id==='approval-resubmit-form'){
    await update({action:'approval_resubmit',assetId:data.get('assetId')});
    return;
  }
  if(form.id==='done-template-form'){
    if(await update({action:'done_template_save',templateId:modal.id,name:data.get('name'),criteria:data.get('criteria')})){
      closeModal();
      if(project())openSection('workflows');
      notify('Vorlage gespeichert.','success');
    }
    return;
  }
  if(form.id==='done-template-apply'){
    const item=items().find(entry=>entry.id===modal.id);
    if(item?.definitionOfDone?.length&&!window.confirm('Prüfpunkte aus der gewählten Vorlage übernehmen? Gleichlautende Häkchen bleiben erhalten.'))return;
    if(await update({action:'done_template_apply',templateId:data.get('templateId')}))notify('Definition of Done übernommen.','success');
    return;
  }
  if(form.id==='approval-editor'){
    const parallel=modal.kind==='work-package-approval-add';
    const config=parallel||modal.kind==='approval-config';
    const id=modal.id;
    const steps=data.getAll('stepLabel').map((label,index)=>({label,personId:data.getAll('stepPerson')[index]}));
    const ok=await update(config?{action:parallel?'work_package_approval_add':'approval_config',itemId:id,deliverableId:data.get('deliverableId'),workflowId:data.get('workflowId'),steps:data.has('override')?steps:null,fileRequired:data.has('fileRequired'),assetId:data.get('assetId')}:
      {action:'approval_template',workflowId:id,title:data.get('title'),steps});
    if(ok){if(config)itemModal(id);else closeModal();}
    return;
  }
  if(form.id==='walk-form') return beginWalk(data.get('mode'),data.has('shared'));
  if(form.id==='approval-form') return update({action:'approval',decision:event.submitter.value,note:data.get('note')},Number(form.dataset.revision||current.revision));
  if(form.id==='item-form') {
    if(itemCoreSaving||form.dataset.autobusy)return;
    const auto=form.dataset.autosave==='1';clearTimeout(stAuto);
    delete form.dataset.autosave;
    const i=items().find(i=>i.id===modal.id);
    const charter=i.type==='charter'?Object.fromEntries([
      ...charterTextFields.map(([key])=>[key,data.get(key)]),
      ...charterListFields.map(([key])=>[key,String(data.get(key)||'').split('\n').map(line=>line.trim()).filter(Boolean)]),
      ...['sponsorId','approverId','goalId','projectLead','startsOn','deadline','approvedBudget'].filter(key=>data.has(key)).map(key=>[key,data.get(key)])
    ]):undefined;
    const changed=charter&&charterNeedsReview(i,charter);
    if(changed&&auto){
      dialog.querySelector('.item-save-state').textContent='Entwurf gesichert / Freigabe erforderlich';
      return;
    }
    if(changed&&!window.confirm('Die Änderung schickt den Projektauftrag erneut zur Sponsor-Freigabe und setzt alle weiteren Items auf Überprüfung.'))return;
    const successCriteria=form.querySelector('[data-goal-criteria]')?readCriteria(data):undefined;
    const assignee=data.get('assignee');
    const dueOn=data.get('dueOn'), startsOn=data.get('startsOn');
    const checklist=[...form.querySelectorAll('#checklist-items .checklist-row')].map(row=>({
      title:row.querySelector('.checklist-title').value,done:row.querySelector('[type=checkbox]').checked
    })).filter(point=>point.title.trim());
    if(auto){form.dataset.autobusy='1';dialog.querySelector('.item-save-state').textContent='Speichert …'}
    const ok=await update({action:'edit',...effortPayload(form),title:data.get('title'),description:data.get('description'),reviewFields:readReviewFields(form,data,i),tagIds:data.getAll('tagId'),charter,successCriteria,status:data.get('status'),checklist,...(!projectAnchor(i)?{criticalPath:data.has('criticalPath')}:{}),...(assignee!==null?{assignee}:{}),...(dueOn!==null?{dueOn}:{}),...(startsOn!==null&&i.type!=='charter'?{startsOn}:{}),...(form.querySelector('[name=dependencies]')?{dependencies:data.getAll('dependencies')}:{}),confirmScope:changed},Number(form.dataset.revision||current.revision),!auto);
    if(auto){
      if(form.isConnected&&ok){
        form.dataset.revision=String(current.revision);
        if(form.dataset.sequence===form.dataset.saving){
          delete form.dataset.dirty;
          markDefaults(form);
          form.querySelector('.rp-draft')?.remove();
          const item=items().find(row=>row.id===i.id);
          if(item)dialog.querySelector('.nb-activity').outerHTML=itemActivity(item);
          render();
        }
        const feedback=dialog.querySelector('.item-save-state');
        if(feedback)feedback.textContent=form.dataset.dirty?'Speichert …':'Gespeichert';
      }
      if(form.isConnected&&!ok)dialog.querySelector('.item-save-state').textContent='Nicht synchronisiert / Entwurf prüfen';
      delete form.dataset.autobusy;
      return;
    }
    if(ok)notify(i.type==='work_package'&&data.get('status')==='done'?'Arbeitspaket als erledigt gespeichert.':'Gespeichert','success');
  }
  if(form.id==='local-login-form'||form.id==='local-invite-form'){
    const button=form.querySelector('button');
    if(button.disabled)return;
    const login=form.id==='local-login-form';
    button.disabled=true;
    try{
      const response=await workspaceFetch(login?'/api/local-login':'/api/local-invite',{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(login?{code:String(data.get('code')).trim()}:{projectId,personId:data.get('personId')})});
      const result=await response.json();
      if(!response.ok){notify(result.error);return;}
      if(login){
        page='overview';
        await pull(true);
      }else{
        document.querySelector('#local-invite-result').innerHTML='<label>Code einmalig weitergeben<input readonly value="'+e(result.invite)+'"></label><p class="muted">24 Stunden gültig.</p>';
        document.querySelector('#local-invite-result input').select();
      }
    }catch{notify('Verbindung unterbrochen. Versuche es erneut.');}
    finally{button.disabled=false;}
    return;
  }
  if(form.id==='asset-edit-form'){
    const submit=form.querySelector('button[type=submit]');
    if(submit.disabled)return;
    submit.disabled=true;
    const {selection,action}=modal;
    await editAsset(selection,action,{name:data.get('name'),folder:data.get('folder')||null},form);
    submit.disabled=false;
    return;
  }
  if(form.id==='asset-folder-form'){
    const button=form.querySelector('button');
    if(button.disabled)return;
    button.disabled=true;
    const params=modal.destination;
    params.set('kind','folder');params.set('name',data.get('name'));
    try{
      await saveAsset(params,null,actor);
      if(form.isConnected&&dialog.open)closeModal();
      assetState.search='';render();
    }catch(error){notify(error.message);button.disabled=false;}
    return;
  }
  if(form.id==='resource-create-form'){
    if(await update({...Object.fromEntries(data),action:'company_resource_create'})){
      closeModal();
      notify('Mitarbeiter angelegt.','success');
      app.querySelector('[data-action="resource-new"]')?.focus();
    }
    return;
  }
  if(form.id==='resource-form'){
    const {id,returnTo}=modal;
    if(await update(resourceCommand(data,id),Number(form.dataset.revision||current.revision),false)){
      closeModal();
      render();
      resourceProfile(id,returnTo);
      notify('Ressource gespeichert.','success');
    }
    return;
  }
  if(form.id==='company-tag-form'){
    if(await update({...Object.fromEntries(data),action:'company_tag'},Number(form.dataset.revision||current.revision))){
      closeModal();
      notify('Tag gespeichert.','success');
      const buttons=[...app.querySelectorAll('[data-action="company-tag-edit"]')];
      const edited=buttons.find(button=>data.get('tagId')&&button.dataset.id===data.get('tagId'));
      (edited||buttons.find(button=>!button.dataset.id&&button.dataset.kind===data.get('kind')))?.focus({preventScroll:true});
    }
    return;
  }
  if(form.dataset.companyAction){
    const command={...Object.fromEntries(data),action:form.dataset.companyAction,licensed:data.has('licensed')};
    if(command.action==='company_role_matrix'){
      command.matrix=Object.fromEntries(Object.keys(companyRoles).filter(role=>role!=='admin').map(role=>[
        role,Object.fromEntries(Object.keys(companyRights).flatMap(right=>{
          const level=data.has(role+':'+right+':edit')?'edit':data.has(role+':'+right+':view')?'view':null;
          return level?[[right,level]]:[];
        }))
      ]));
      for(const field of data.keys())delete command[field];
    }
    const submit=form.querySelector('button.primary');
    if(submit?.disabled)return;
    if(submit)submit.disabled=true;
    if(await update(command,Number(form.dataset.revision||current.revision)))notify('Gespeichert','success');
    if(submit?.isConnected)submit.disabled=false;
    return;
  }
  if(form.matches('.item-chat-reply-form')){
    const submit=form.querySelector('button.primary');
    const text=String(data.get('text')||'').trim();
    if(submit.disabled||!text)return;
    const itemId=modal?.id;
    const replyToId=form.dataset.message;
    const revision=current.revision;
    submit.disabled=true;
    const command=replyToId?{action:'message',itemId,channelId:form.dataset.channel,text,replyToId}:{action:'studio',op:'comment',itemId,body:text};
    if(await update(command,revision,false)){
      if(!form.isConnected||modal?.id!==itemId)return;
      const item=items().find(entry=>entry.id===itemId);
      if(!item)return;
      const details=dialog.querySelector('#item-form');
      if(details?.dataset.revision===String(revision))details.dataset.revision=String(current.revision);
      const conversation=form.closest('.item-conversation');
      const scroll=conversation.scrollTop;
      const drafts=[...conversation.querySelectorAll('.item-chat-reply-form')].filter(draft=>draft!==form);
      conversation.outerHTML=itemConversation(item);
      const next=dialog.querySelector('.item-conversation');
      for(const draft of drafts){
        if(draft.classList.contains('nb-comment')){next.querySelector('.nb-comment')?.replaceWith(draft);continue}
        const row=next.querySelector('[data-item-message="'+CSS.escape(draft.dataset.message)+'"]');
        row?.append(draft);
        row?.querySelector('[data-action="item-chat-reply"]')?.setAttribute('aria-expanded','true');
      }
      next.scrollTop=scroll;
      next.querySelector('[data-item-message="'+CSS.escape(replyToId)+'"] [data-action="item-chat-reply"]')?.focus({preventScroll:true});
      notify(replyToId?'Antwort gesendet.':'Kommentar gespeichert.','success');
    }else if(submit.isConnected)submit.disabled=false;
    return;
  }
  if(form.id==='direct-form'){
    const input=form.elements.text;
    if(input.readOnly||!input.value.trim())return;
    input.readOnly=true;
    if(await refreshDirect(input.value)){input.value='';delete form.dataset.dirty;}
    input.readOnly=false;
    input.focus();
    return;
  }
  if(form.id==='chat-form') {
    const refs=chatDraftReferences.get(form.querySelector('#chat-message'));
    const text=String(data.get('text')||'').replace(/([#@])\[([^\]\n]+)\]/g,(token,marker)=>
      refs?.has(token)?marker+refs.get(token):token);
    if(await update({action:'message',projectId:form.dataset.project,channelId:form.dataset.channel,text})){
      const history=chatScope().querySelector('.chat-history');
      if(history)history.scrollTop=history.scrollHeight;
      chatScope().querySelector('#chat-message')?.focus();
    }
    return;
  }
  if(form.id==='frame-rename-form'){
    if(await update({action:'frame_rename',frameId:modal.id,title:data.get('title')}))closeModal();
    return;
  }
  if(form.id==='frame-form'){
    const ok=await update({action:'workflow',frameId:modal.id,title:data.get('title'),checklists:data.has('checklists'),assignees:data.has('assignees')});
    if(ok){closeModal();notify('Workflow gespeichert.');}
    return;
  }
  if(form.id==='workflow-form'){
    const itemIds=data.getAll('item');
    if(!itemIds.length)return notify('Wähle mindestens ein Item aus.');
    const previousIds=new Set(current.data.workflows.map(entry=>entry.id));
    if(await update({action:'workflow',sourceProjectId:data.get('sourceProjectId'),title:data.get('title'),itemIds,checklists:data.has('checklists'),assignees:data.has('assignees')})){
      const created=current.data.workflows.find(entry=>!previousIds.has(entry.id))?.id;
      if(inWorkflows())returnToWorkflows(created);else workflowEditor(created);
      notify('Workflow erstellt.','success');
    }
    return;
  }
});
async function pull(force=false) {
  const person=actor;
  const response=await workspaceFetch('/api/workspace',{headers:{'x-demo-person':person}});
  if(response.status===401){
    if(!app.querySelector('#local-login-form'))showLocalLogin();
    return;
  }
  if(response.status===410&&demoSession){location.replace('/');return;}
  if (!response.ok) throw new Error('Das Projekt konnte nicht geladen werden.');
  const next=await response.json();
  if(current&&next.identity&&actor!==next.identity){location.reload();return;}
  if(!current&&next.identity)actor=next.identity;
  if((current&&person!==actor)||noteDraft||canvasItemDraft||document.querySelector('#canvas-item-picker')||drag||scrumFrameGesture||canvasBacklogDrag||canvasBacklogSaving||dashboardDrag||scrumDrag||scrumSaving||kanbanDrag||kanbanSaving||ganttDrag||ganttRowDrag||ganttSaving||orgDrag||orgPlacement||orgFrameSaving||savingPosition||itemCoreSaving||(current&&(next.revision<current.revision||(!force&&next.revision===current.revision&&(next.inboxRevision||0)===(current.inboxRevision||0)))))return;
  const initial=!current;
  if(current&&(next.inboxRevision||0)<(current.inboxRevision||0))return;
  const search=app.querySelector('.inbox-search input:focus');
  const caret=search&&[search.selectionStart,search.selectionEnd];
  const editing=!!app.querySelector('.ux-note-form,#jp-form,.jp-org-form,.jp-rename')||watchBusy||paperChanging||!!paperDrag||!!document.querySelector('#paper-actions,#nb-menu,#company-details[data-dirty],form[data-saving-record],#st-popup[open],.paper-text:focus,[data-brief]:focus,.st-filter[open],#stakeholder-form:focus-within,#time-clock:focus-within')||assetDrag||app.querySelector('.asset-menu:popover-open')||app.querySelector('.flow-host .workflow-builder')?.hasChanges?.()||dialog.querySelector('input:focus,textarea:focus,select:focus') || (dialog.open&&dialog.querySelector('form[data-dirty]')) || (!force&&app.querySelector('#calc-editor[data-dirty], .ledger-form[data-dirty], .ledger input:focus, #asset-search:focus, #chat-form[data-dirty], #direct-form[data-dirty], .dashboard-broadcast-comment textarea:focus, #canvas-backlog-quick input:focus'));
  const previousClock=JSON.stringify(myTimer());
  receiveSideNotices(current,next);
  current=next;
  if(editing&&!watchBusy&&previousClock!==JSON.stringify(myTimer()))paintWatch();
  bandDate=current.data.asOf;
  if(projectId&&!project()){
    projectId=null;
    page='projects';
    closeModal();
  }
  if(initial){
    refreshDirect();
    const saved=loadViews();
    if(saved){
      try{await resumeView(saved);return;}
      catch{clearSavedViews();closeModal();projectId=null;page='overview';}
    }
  }
  const query = new URLSearchParams(location.search);
  if(initial&&demoSession&&!demoPreview&&!query.has('project')&&!query.has('peer')){
    if(query.get('setup')==='1')startJourney();
    else{page='demoStart';render()}
    return;
  }
  if(initial&&query.has('peer')){
    const target=current.data.projects.find(p=>p.id===query.get('project'));
    if(target&&canSeeProject(target)){projectId=target.id;sideCollapsed=true;}
    if(openDirectChat(query.get('peer')))return;
  }
  if (initial && demoPreview) {
    const [target, screen] = (query.get('ansicht') || 'launch/Canvas').replace(/^portal-agile\//,'portal-scrum/').split('/');
    if (['organizations','resources','workflows','chat'].includes(target)) {
      page = target;
      render();
    } else if (['launch','portal-scrum'].includes(target)) {
      selectProject(target, true, screen === 'chat' ? 'Dashboard' : screen);
      if (screen === 'chat') openSection('chat');
    }
    return;
  }
  if(demoSession&&query.get('project')==='portal-agile')query.set('project','portal-scrum');
  const directProject=initial&&current.data.projects.find(p=>p.id===query.get('project'));
  if(directProject&&selectProject(directProject.id,true,
    projectViews(directProject).includes(query.get('view'))?query.get('view'):'charter',false)!==false){
    const item=query.get('item');
    const mid=query.get('module'),block=query.get('block'),tab=query.get('budgetTab');
    const m=stModules().find(row=>row.id===mid&&row.type!=='group'&&stAllowed(row.type))||stActive();
    if(m){
      const valid=block&&(!mid||mid===m.id)&&moduleChildren(m).some(row=>row.key===block);
      if(valid)goBlock(m.id,block);
      else if(mid===m.id)stGo(m.id);
      else recordModuleVisit(m.id);
      if(m.type==='finances'&&tab&&[...app.querySelectorAll('.section-tab')].some(btn=>btn.dataset.view===tab)){
        subTab=tab;render();
      }
    }
    if(item&&items().some(i=>i.id===item))itemModal(item);
    return;
  }
  if (!editing) {
    render();
    if(caret){
      const field=app.querySelector('.inbox-search input');
      field?.focus({preventScroll:true});field?.setSelectionRange(...caret);
    }
    syncSharedWalk();
    refreshModal();
    for(const form of dialog.querySelectorAll('form')) form.dataset.revision=String(current.revision);
  }else paintBell();
}
document.addEventListener('input',event=>{
  if(event.target.form?.id==='canvas-backlog-quick'){
    if(event.target.name==='title')canvasBacklogTitle=event.target.value;
    if(event.target.name==='type')canvasBacklogType=event.target.value;
  }
  if(event.target.form?.matches('.dashboard-broadcast-comment')){
    broadcastDrafts.set(event.target.form.dataset.id,event.target.value);
  }
  if(event.target.form?.id==='canvas-item-draft'&&canvasItemDraft){canvasItemDraft.values[event.target.name]=event.target.value;return;}
  if(event.target.closest('#direct-form'))event.target.form.dataset.dirty='true';
  if(!dialog.contains(event.target)&&event.target.id!=='chat-message'&&!event.target.closest('.ledger-form'))return;
  const form=event.target.form||event.target.closest('form');
  if(event.target.matches('.item-tag-control input'))paintItemHeaderTags(event.target.closest('.item-header-tags'));
  if(form?.id==='new-item-form')paintItemPreview();
  if(event.target.id==='chat-message')suggestChatItems(event.target);
  if(form?.id==='dashboard-broadcast-form'&&event.target.name==='text')suggestBroadcastReferences(event.target);
  if (form&&event.target.matches('input:not([type=radio]),textarea,select')) {
    form.dataset.revision ||= String(current.revision);
    form.dataset.dirty='1';
    if(form.id==='item-form'){
      clearTimeout(stAuto);
      form.dataset.sequence=String(Number(form.dataset.sequence||0)+1);
      const item=items().find(i=>i.id===modal?.id);
      if(item&&!event.target.matches('[data-item-core]')&&form.querySelector('[name=description]')&&dialog.querySelector('[form=item-form].primary')){
        const seq=form.dataset.sequence;
        const save=()=>{
          if(!form.isConnected||!form.dataset.dirty||seq!==form.dataset.sequence||!form.checkValidity())return;
          if(itemCoreSaving||form.dataset.autobusy||stSaving||dialog.querySelector('[data-saving-record]')){stAuto=setTimeout(save,250);return}
          form.dataset.saving=seq;form.dataset.autosave='1';form.requestSubmit();
        };
        stAuto=setTimeout(save,800);
      }
      const indicator=dialog.querySelector('.item-save-state');if(indicator)indicator.textContent='Ungespeicherte Details';}
  }
});
setInterval(()=>{
  const clock=app.querySelector('[data-dashboard-clock]');
  if(clock)clock.textContent=dashboardClockFormat.format(new Date());
},15000);
// The browser owns the stack. Keep private UI state (drafts, filters and bot
// messages) in this tab only, never in URLs or serialized browser history.
const navigationActions=new Set([
  'home','page','panel','account','notifications','project','project-view','section-tab',
  'project-item','item','entity-peer','resource-project','resource-profile','direct-peer',
  'channel','company-chat-channel','mention','bot-open','dashboard-calendar-day',
  'recent-view','side-open','broadcast-file','stakeholder-map','project-budget','org-select',
  'flow-select','flow-library','company-setting-tab','asset-tab','asset-folder'
]);
const returnDialogs=new Set(['item','resource-profile','broadcast-post','stakeholders','project-budget']);
const visits=new Map();
let visitId=null, pendingVisit=null, restoringVisit=false, returningTo=null, dismissingTo=null;
let visitSequence=0;
const tabPrefix=crypto.getRandomValues(new Uint32Array(2)).join('-');
function nextVisitId(){return tabPrefix+'-'+(++visitSequence);}
function newResourceDialog(){
    modal={kind:'resource-create'};
    showModal('Mitarbeiter anlegen','<form id="resource-create-form" class="panel-body">'+
      '<label>Name<input name="name" required maxlength="120" autocomplete="off"></label>'+
      resourceContactFields() +
      '<label>Unternehmen<input name="company" maxlength="160" value="'+e(current.data.company.name)+'"></label>'+
      '<button class="button primary">Mitarbeiter anlegen</button></form>');
}
function newOrgDialog(){
    modal={kind:'org-new'};
    showModal('Neues Organigramm','<form id="org-chart-form" class="panel-body"><label>Name<input name="title" required></label><button class="button primary">Organigramm anlegen</button></form>');
}
function newFolderDialog(){
    modal={kind:'asset-folder',destination:assetDestination()};
    showModal('Neuer Ordner','<form id="asset-folder-form" class="panel-body"><label>Ordnername<input name="name" required maxlength="120" autofocus></label><button class="button primary">Ordner anlegen</button></form>');
}
// Reload recovery is scoped to the currently open entry, not to the entire
// back/forward stack. Only explicitly supported forms may write drafts.
const draftForms=new Set([
  'booking-time','booking-item','booking-expense','cost-type',
  'item-form','new-item-form','new-project-form','calendar-form','chat-form','direct-form',
  'bot-form','bot-edit','inline-note','canvas-item-draft','canvas-backlog-quick',
  'dashboard-broadcast-form','approval-form','approval-resubmit-form','approval-editor',
  'resource-form','resource-create-form','org-team-form','org-frame-form','org-chart-form',
  'stakeholder-form','budget-plan-form','item-cost-form','done-template-form','workflow-form',
  'schedule-baseline-form','gantt-dependency-form','frame-form','asset-folder-form'
]);
// Immediate, tab-local recovery for forms whose submit is a business action.
const fieldKeys=new WeakMap();
let pendingForm;
function recoveryKey(form){
 if(fieldKeys.has(form))return fieldKeys.get(form);
 const type=form.dataset.stform||draftKey(form)||(form.dataset.companyAction&&!['company_billing','company_seats'].includes(form.dataset.companyAction)?form.id:null)||(['calc-editor','time-clock','budget-policy','skill-rate','company-tag-form','frame-rename-form','scrum-frame-rename-form'].includes(form.id)?form.id:null);
 if(!type||!current||demoPreview)return;
 const key='gridpm:edit:'+JSON.stringify([current.data.company.id,actor,demoSession?'sandbox':'local',projectId,type,
   form.dataset.key,...(form.querySelector('.block-context')?[form.querySelector('.block-context').dataset.source]:[]),form.dataset.number,form.dataset.channel,form.dataset.peer,...(type==='partBudget'?[form.elements.scope.value]:[]),
   dialog.contains(form)||form.closest('#st-popup')?modal?.id:null,
   type==='company-tag-form'?[form.elements.tagId.value,form.elements.kind.value]:type==='module'?form.elements.type?.value:null,type==='booking-item'?modal?.id:null,type==='risk'?form.elements.itemId?.querySelector('[selected]')?.value:null,
   type==='stakeholder-form'?form.elements.personId?.value:null,
   type==='time-clock'?myTimer()?.id:null,type==='direct-form'?directPeer:null,
   type==='bot-form'?bot.thread?.id:null,type==='new-item-form'?[modal?.parentId,form.elements.type.value]:null]);
 fieldKeys.set(form,key);return key;
}
function readLocal(k){try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}}
function dropLocal(k){if(k)try{sessionStorage.removeItem(k)}catch{}}
function writeLocal(k,v){
 try{sessionStorage.setItem(k,JSON.stringify(v));return true}
 catch{return false}
}
function saveLocal(form){
 const k=recoveryKey(form);if(!k)return;
 const fields=[];
 for(const [id,{field,toggle}] of draftControls(form)){
  if(!field.name&& !field.closest('.checklist-row,.review-check-items'))continue;
  if(field.type==='search'||field.autocomplete==='one-time-code'||field.multiple)continue;
  const initial=toggle?field.defaultChecked:field.options?([...field.options].find(x=>x.defaultSelected)||field.options[0])?.value:field.defaultValue;
  const value=toggle?field.checked:field.value;
  if(value!==initial||form.id==='calc-editor'||form.dataset.savingRecord||form.dataset.autobusy)fields.push([id,value]);
 }
 const data={fields,at:Date.now(),version:current.revision};
 if(form.menuRows)data.menuRows=form.menuRows;
 if(form.id==='calc-editor')data.lines=calcPayload(form).lines.map(x=>x.kind);
 if(!data.menuRows&&!fields.length&&!form.dataset.savingRecord&&!form.dataset.autobusy){dropLocal(k);form.querySelector('.rp-draft')?.remove();return}
 if(writeLocal(k,data))draftStatus(form,'Entwurf in diesem Tab gesichert');
 else draftStatus(form,'Entwurf konnte nicht gesichert werden');
}
function draftStatus(form,text,offer=false){
 if(form.id==='item-form'&&!offer&&text==='Entwurf in diesem Tab gesichert')return;
 if(!form.matches('[data-stform],#calc-editor,#time-clock,#stakeholder-form,.ledger-form,#item-form,#new-item-form,#calendar-form,#company-details,#company-tag-form,#resource-form,#org-team-form,#org-frame-form,#org-chart-form,#new-project-form,#budget-plan-form,#item-cost-form')&&!offer)return;
 let bar=form.querySelector('.rp-draft');
 if(!bar){
  bar=document.createElement('div');bar.className='rp-draft';bar.setAttribute('role','status');
  form.prepend(bar);
 }
 if(bar.dataset.msg===text)return;
 bar.dataset.msg=text;
 bar.innerHTML='<span>'+e(text)+'</span>'+(offer?stBtn('recoverFields','Laden')+stBtn('dropFields','Verwerfen'):'');
}
function restoreFieldValues(form,row){
 if(row.menuRows&&form.restoreMenu)form.restoreMenu(row.menuRows);
 if(form.id==='calc-editor'&&row.lines){
  for(const kind of ['skill','expense']){
   const host=form.querySelector('[data-lines="'+kind+'"]');
   if(host)host.innerHTML=row.lines.filter(x=>x===kind).map(()=>calcRow(kind)).join('');
  }
 }
 const controls=draftControls(form);
 for(const [key,value] of row.fields){
  const pair=controls.get(key);if(!pair)continue;
  const {field,toggle}=pair;
  if(toggle)field.checked=value;
  else if(!field.options||[...field.options].some(o=>o.value===value))field.value=value;
 }
 if(form.id==='calc-editor')previewCalc(form);
 if(form.id==='new-item-form')paintItemPreview();
 if(form.id==='item-form')paintItemChecklist();
 if(form.dataset.stform){
  const field=form.elements.period||form.elements.scope;
  if(field)field.dispatchEvent(new Event('change',{bubbles:true}));
 }
 form.dataset.dirty='1';
 draftStatus(form,'Entwurf wiederhergestellt');
}
function offerDrafts(root){
 for(const form of root.querySelectorAll('form')){
  if(!form.isConnected||form.dataset.dirty)continue;
  const key=recoveryKey(form),row=key&&readLocal(key);
  if((!row?.fields?.length&&!row?.menuRows)||(form.dataset.stform==='compose'&&!form.restoreMenu))continue;
  if(Date.now()-row.at>7*86400000){dropLocal(key);continue}
  if(form.dataset.stform&&row.version===current.revision&&!(['job','report'].includes(form.dataset.stform)&&!form.dataset.key))restoreFieldValues(form,row);
  else draftStatus(form,row.version===current.revision?'Gesicherter Entwurf':'Älterer Entwurf verfügbar',true);
 }
}
function checkpoint(){
 if(!visitId||restoringVisit||demoPreview)return;
 try{
  const draft=activeDrafts();
  if(draft)sessionStorage.setItem(draftStorageKey,JSON.stringify({id:visitId,actor,company:current.data.company.id,draft}));
  else clearDraftStorage();
 }catch{}
}
// Existing records can be saved without creating a new record or sending a message.
const editTimers=new WeakMap();
function markDefaults(form){
 for(const {field,toggle} of draftControls(form).values()){
  if(toggle)field.defaultChecked=field.checked;
  else if(field.options){for(const opt of field.options)opt.defaultSelected=opt.selected}
  else field.defaultValue=field.value;
 }
}
function resourceCommand(data,id){
 const tagIds=companyCan(current.data,actor,'tags')?data.getAll('tagId'):undefined;
 const details=companyCan(current.data,actor,'organizations')?Object.fromEntries(
   ['name','email','phone','weeklyHours','plannedWeeklyHours'].map(key=>[key,data.get(key)])):{};
 return {action:'company_resource',personId:id,company:data.get('company'),tagIds,...details};
}
function autosaveCommand(form){
 const values=new FormData(form),fields=Object.fromEntries(values);
 const {stform:op,key:id}=form.dataset;
 if(op==='requirement'&&id)return {action:'studio',op,id,...fields,ids:values.getAll('ids')};
 if(op==='part'&&id)return {action:'studio',op,id,title:fields.title};
 if(form.id==='stakeholder-form'){
  const item=dialog.contains(form)?items().find(i=>i.id===modal?.id):stStake();
  if(item?.stakeholderIds?.includes(fields.personId)||item?.stakeholderProfiles?.[fields.personId]?.contactName)return {action:'stakeholder_save',...fields,itemId:item.id};
 }
 if(op==='partBudget')return {action:'studio',op,scope:fields.scope,planned:fields.planned};
 if(form.id==='budget-plan-form'&&modal?.id)return {action:'budget_plan',itemId:modal.id,planned:fields.planned};
 if(form.id==='item-cost-form'&&modal?.id&&fields.actual!==''&&fields.target!=='')return {action:'costs',itemId:modal.id,...fields};
 if(form.id==='company-details')return {...fields,action:'company_details'};
 if(form.id==='resource-form'&&modal?.id)return resourceCommand(values,modal.id);
 if(form.id==='company-tag-form'&&fields.tagId)return {...fields,action:'company_tag'};
 if(form.id==='org-frame-form'&&modal?.id)return {action:'org_frame',chartId:modal.chartId,frameId:modal.id,box:modal.box,title:fields.title};
}

function queueRecordSave(form){
 const command=autosaveCommand(form);
 if(!command){
  if(editTimers.has(form))form.dataset.saveSeq=String(Number(form.dataset.saveSeq||0)+1);
  clearTimeout(editTimers.get(form));
  return;
 }
 const req=command.op==='requirement',stakeholder=form.id==='stakeholder-form';
 form.dataset.dirty='1';
 const seq=form.dataset.saveSeq=String(Number(form.dataset.saveSeq||0)+1);
 const revision=Number(form.dataset.revision||current.revision);
 form.dataset.revision=String(revision);
 clearTimeout(editTimers.get(form));
 const k=recoveryKey(form),stamp=readLocal(k)?.at;
 const projectAtStart=projectId,who=actor;
 const persist=async()=>{
  if(who!==actor||seq!==form.dataset.saveSeq||!form.checkValidity())return;
  if((!form.isConnected||dialog.contains(form)&&!dialog.open)&&command.op!=='partBudget'&&!['company_details','stakeholder_save','budget_plan','costs'].includes(command.action))return;
  if(form.dataset.savingRecord){editTimers.set(form,setTimeout(persist,250));return}
  form.dataset.savingRecord='1';
  draftStatus(form,'Speichert …');
  const submit=form.querySelector('button.primary,button.st-solid');
  if(submit)submit.disabled=true;
  const ok=await update({...command,projectId:projectAtStart},Number(form.dataset.revision),false);
  delete form.dataset.savingRecord;
  if(submit)submit.disabled=false;
  if(!ok){draftStatus(form,'Nicht synchronisiert. Bitte aktualisieren und Entwurf prüfen.');return}
  form.dataset.revision=String(current.revision);
  if(seq===form.dataset.saveSeq&&stamp===readLocal(k)?.at){
   dropLocal(k);
   delete form.dataset.dirty;
   draftStatus(form,'Gespeichert');
   markDefaults(form);
   if(command.op==='partBudget'&&form.isConnected){
    const summary=form.parentElement;
    summary.querySelector('.nb-plan-value strong').textContent=command.planned===''?'—':money(Number(command.planned));
    summary.querySelector('.nb-plan-left strong').textContent=command.planned===''?'—':money(Number(command.planned)-scopeBudget().actual);
   }
   if(stakeholder&&form.isConnected){
    const map=form.closest('.stakeholder-layout');
    const target=map.querySelector('[data-stance="'+command.stance+'"][data-influence="'+command.influence+'"]');
    const chip=map.querySelector('.map-person[data-person="'+CSS.escape(command.personId)+'"]');
    if(target&&chip&&!target.contains(chip))target.append(chip);
   }
   if(command.action==='budget_plan'&&form.isConnected){
    const value=dialog.querySelector('.nb-plan-value strong');
    if(value)value.textContent=command.planned===''?'—':money(Number(command.planned));
   }
   if(!dialog.open&&!project()&&form.id==='company-details'){
    for(const node of app.querySelectorAll('.company-switch-title,.st-crumb>span'))node.textContent=current.data.company.name;
   }
   if(dialog.contains(form)&&['resource-form','company-tag-form'].includes(form.id))render();
  }
  if(form.isConnected&&seq===form.dataset.saveSeq&&((req&&section==='requirements')||command.op==='part'))render();
  if(form.isConnected&&stakeholder&&!dialog.open&&section==='stakeholders'){
    const map=app.querySelector('.st-map .stakeholder-map');
    if(map&&!form.contains(document.activeElement))render();
  }
 };
 editTimers.set(form,setTimeout(persist,650));
}


let checkpointTimer;
document.addEventListener('input',ev=>{
 const field=ev.target,form=field.form;
 if(!current||!form||form.menuRows||!recoveryKey(form)||field.matches('[data-item-core],input[type=search]')||form.id==='stakeholder-form'&&field.name==='personId')return;
 saveLocal(form);queueRecordSave(form);
 clearTimeout(checkpointTimer);checkpointTimer=setTimeout(()=>{saveViews();checkpoint()},350);
},true);
window.addEventListener('submit',ev=>{
 const form=ev.target;
 if(!current||!recoveryKey(form))return;
 clearTimeout(editTimers.get(form));
 pendingForm=form;
 setTimeout(()=>{if(pendingForm===form)pendingForm=null},0);
},true);
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-st="recoverFields"],[data-st="dropFields"]');if(!btn)return;
 const form=btn.form,k=recoveryKey(form),row=readLocal(k);
 if(btn.dataset.st==='recoverFields'&&row)restoreFieldValues(form,row);
 else{dropLocal(k);btn.closest('.rp-draft')?.remove()}
});


function draftKey(form){
  if(form.matches('.item-chat-reply-form'))return 'reply:'+(form.dataset.message||modal?.id);
  if(form.matches('.dashboard-broadcast-comment'))return 'comment:'+form.dataset.id;
  return draftForms.has(form.id)?form.id:null;
}
function draftControls(form){
  const counts=new Map();
  const fields=new Map();
  for(const field of form.elements){
    if(!field.matches('textarea,select,input')||field.matches(':disabled,[readonly],[data-item-core]')||
      ['hidden','file','password','submit','button'].includes(field.type)||
      /password|secret|token|api.?key|credential/i.test(field.name))continue;
    const toggle=field.matches('[type=checkbox],[type=radio]');
    const key=JSON.stringify([field.name,field.type,toggle?field.value:null]);
    const n=counts.get(key)||0;
    counts.set(key,n+1);
    fields.set(key+n,{field,toggle});
  }
  return fields;
}
function activeDrafts(){
  const forms=[];
  for(const form of document.forms){
    const key=draftKey(form);
    const inside=dialog.contains(form);
    if(!key||inside&&!dialog.open)continue;
    const fields=[];
    for(const [id,{field,toggle}] of draftControls(form)){
      if(field.multiple&&field.options){
        const options=[...field.options];
        if(form.dataset.dirty||options.some(o=>o.selected!==o.defaultSelected))
          fields.push([id,options.map(o=>[o.value,o.selected])]);
        continue;
      }
      const value=toggle?field.checked:field.value;
      const initial=toggle?field.defaultChecked:field.options?
        ([...field.options].find(o=>o.defaultSelected)||field.options[0])?.value:field.defaultValue;
      const row=field.closest('#checklist-items,.review-check-items,#goal-criteria,#approval-step-list,#setup-new-people');
      if(value!==initial||row&&form.dataset.dirty||value&&field.matches('#inline-note-text,#canvas-backlog-quick [name=title],#canvas-item-draft input,.dashboard-broadcast-comment textarea')){
        fields.push([id,value]);
      }
    }
    if(!fields.length&&!form.dataset.dirty)continue;
    if(['chat-form','direct-form','bot-form'].includes(key)&&!form.querySelector('textarea').value)continue;
    const text=form.elements.namedItem('text');
    const refs=chatDraftReferences.get(text)||broadcastReferences.get(text);
    forms.push({key,inside,fields,refs:refs&&[...refs],revision:form.dataset.revision,
      channel:form.dataset.channel,peer:key==='direct-form'?directPeer:null,
      scope:key==='bot-form'?form.elements.scope.value:null,
      thread:inBot()&&(key==='bot-form'||key==='bot-edit')?bot.thread?.id:null,
      people:[...form.querySelectorAll('[data-setup-role]')].map(el=>el.dataset.setupRole),
      reviews:[...form.querySelectorAll('.review-check-items')].map(host=>host.childElementCount),
      override:form.querySelector('[name=override]')?.checked,
      checks:form.querySelector('#checklist-items')?.childElementCount,
      criteria:form.querySelector('#goal-criteria')?.childElementCount,
      steps:form.querySelector('#approval-step-list')?.childElementCount});
  }
  const workflow=(dialog.open?dialog:app).querySelector('.workflow-builder')?.reloadDraft?.();
  if(!forms.length&&!workflow)return null;
  const m=dialog.open&&(workflow||forms.some(f=>f.inside))?modal:null;
  return {forms,workflow,noteDraft,canvasItemDraft,editor:m&&{
    kind:m.kind,id:m.id,step:m.step,quick:m.quick,parentId:m.parentId,fromGantt:m.fromGantt,
    kanbanStatus:m.kanbanStatus,fromCanvasBacklog:m.fromCanvasBacklog,chartId:m.chartId,
    position:m.position,orgKind:m.orgKind,box:m.box,link:m.link,
    type:dialog.querySelector('#new-item-form [name=type]')?.value
  }};
}
function reopenEditor(m){
  if(!m||dialog.open)return;
  switch(m.kind){
    case 'new-item':return createItemDialog(m.type,m.parentId,m.fromGantt,m.kanbanStatus,m.fromCanvasBacklog);
    case 'project-setup':return startProjectSetup();
    case 'calendar-editor':return calendarEditor(m.id);
    case 'dashboard-broadcast':return dashboardBroadcastDialog();
    case 'resource-editor':return resourceEditor(m.id);
    case 'org-editor':return orgEditor(m.chartId,m.id,m.orgKind,m.position);
    case 'org-frame':return orgTeamFrameEditor(m.chartId,current.data.organizationCharts.find(c=>c.id===m.chartId)?.frames?.find(f=>f.id===m.id),m.box);
    case 'done-template-editor':return doneTemplateEditor(m.id);
    case 'workflow-new':return newWorkflowDialog();
    case 'workflow-editor':return workflowEditor(m.id);
    case 'frame-save':return saveFrameDialog(m.id);
    case 'schedule-baseline':return scheduleBaselineDialog();
    case 'gantt-dependency':return ganttDependencyDialog(m.link);
    case 'approval-template':case 'approval-config':case 'work-package-approval-add':return approvalEditor(m.kind,m.id);
    case 'bot-edit':if(bot.thread?.pending)botEdit();return;
    case 'resource-create':return newResourceDialog();
    case 'org-new':return newOrgDialog();
    case 'asset-folder':if(!demoSession)newFolderDialog();return;
  }
}
function recoverDrafts(draft){
  reopenEditor(draft.editor);
  let restored=0,stale=false;
  if(draft.workflow){
    const builder=(dialog.open?dialog:app).querySelector('.workflow-builder');
    if(builder?.restoreDraft?.(draft.workflow))restored++;
    else notify('Der Workflow wurde zwischenzeitlich geändert. Der Entwurf wurde nicht übernommen.');
  }
  for(const d of draft.forms){
    if(d.key.startsWith('reply:')){
      const button=[...dialog.querySelectorAll('[data-action=item-chat-reply]')].find(b=>b.dataset.id===d.key.slice(6));
      if(button)openItemReply(button);
    }
    const root=d.inside?dialog:app;
    const form=[...root.querySelectorAll('form')].find(f=>draftKey(f)===d.key);
    if(!form||d.inside&&!dialog.open||d.peer&&d.peer!==directPeer||d.channel!==form.dataset.channel||
      d.thread&&d.thread!==bot.thread?.id)continue;
    const group=form.querySelector('#approval-override');
    if(group&&d.override!=null)group.hidden=group.disabled=!d.override;
    form.querySelectorAll('.review-check-items').forEach((host,i)=>{
      if(host.parentElement.querySelector('[data-action=review-check-add]')&&d.reviews[i]!==host.childElementCount)
        host.innerHTML=Array.from({length:d.reviews[i]},()=>reviewCheckRow({},true)).join('');
    });
    const list=form.querySelector('#setup-new-people');
    if(list)list.innerHTML=d.people.filter(role=>['member','sponsor'].includes(role)).map(setupPersonRow).join('');
    for(const [selector,count,row] of [['#checklist-items',d.checks,checklistRow],['#goal-criteria',d.criteria,criterionRow],['#approval-step-list',d.steps,stepMarkup]]){
      const host=form.querySelector(selector);
      if(host&&count!=null&&host.childElementCount!==count&&host.parentElement.querySelector('[data-action$="-add"]')){
        host.innerHTML=Array.from({length:count},()=>row({},true)).join('');
      }
    }
    const controls=draftControls(form);
    for(const [id,value] of d.fields){
      const entry=controls.get(id);
      if(!entry)continue;
      const {field,toggle}=entry;
      if(field.multiple&&field.options){
        const options=new Map([...field.options].map(o=>[o.value,o]));
        for(const [key,selected] of value){
          const option=options.get(key);
          if(option){field.append(option);option.selected=selected;}
        }
      }else if(toggle)field.checked=value;
      else if(field.name==='method'&&value==='scrum')field.value='agile';
      else if(!field.options||[...field.options].some(o=>o.value===value))field.value=value;
    }
    if(d.refs)(d.key==='chat-form'?chatDraftReferences:broadcastReferences).set(form.elements.text,new Map(d.refs));
    if(d.key==='bot-form'&&(!inBot()||!bot.thread))setBotContext(form,d.scope);
    if(d.key==='new-item-form')paintItemPreview();
    if(d.key==='new-project-form'){modal.quick=draft.editor.quick;syncSetup(form,draft.editor.step);}
    if(d.key==='canvas-backlog-quick'){canvasBacklogTitle=form.elements.title.value;canvasBacklogType=form.elements.type.value;}
    if(d.key.startsWith('comment:'))broadcastDrafts.set(form.dataset.id,form.elements.text.value);
    if(d.key==='item-form'){
      paintItemChecklist();
      paintItemHeaderTags(dialog.querySelector('.item-header-tags'));
      const status=dialog.querySelector('.item-save-state');
      if(status)status.textContent='Entwurf wiederhergestellt';
    }
    form.dataset.dirty='1';
    if(d.revision){
      form.dataset.revision=d.revision;
      if(d.key==='item-form'&&Number(d.revision)!==current.revision)stale=true;
    }
    restored++;
  }
  if(stale)notify('Entwurf wiederhergestellt. Die Projektdaten haben sich inzwischen geändert. Bitte prüfe deine Eingaben.');
  else if(restored)notify('Entwurf wiederhergestellt. Noch nicht gespeichert oder gesendet.','success');
}

const resumeKey='gridpm:views:v1';
const draftStorageKey='gridpm:reload-draft:v1';
function clearDraftStorage(){
  try{sessionStorage.removeItem(draftStorageKey);}catch{}
}
function clearSavedViews(){
  clearDraftStorage();
  recentViews=[];visits.clear();visitId=null;pendingVisit=null;
  try{sessionStorage.removeItem(resumeKey);}catch{}
}
function portableVisit(saved){
  const {bot,draft,recover,modal,filters,...viewState}=saved;
  return {...viewState,
    filters:Object.fromEntries(Object.entries(filters).map(([k,v])=>[k,v instanceof Set?[...v]:v])),
    modal:modal&&{kind:modal.kind,id:modal.id},
    bot:{actor:saved.actor,scope:bot.scope,history:bot.history,resumeThread:bot.thread?.id||bot.resumeThread}
  };
}
function saveViews(){
  if(!current||!visitId||restoringVisit||demoPreview||history.state?.gridVisit!==visitId)return;
  try{
    visits.set(visitId,captureVisit());
    const entries=[...visits].filter(([,v])=>v.actor===actor).map(([id,v])=>[id,portableVisit(v)]);
    const state={actor,company:current.data.company.id,path:location.pathname,entries,recent:recentViews.map(portableVisit),
      cameras:[...cameras],orgCameras:[...orgCameras]};
    try{sessionStorage.setItem(resumeKey,JSON.stringify(state));}
    catch{
      state.entries=entries.filter(([id])=>id===visitId);
      sessionStorage.setItem(resumeKey,JSON.stringify(state));
    }
  }catch{ /* Storage is optional in private browsing. */ }
}
window.addEventListener('pagehide',()=>{
  saveViews();
  if(!current||!visitId||restoringVisit||demoPreview||history.state?.gridVisit!==visitId)return;
  clearDraftStorage();
  try{
    const draft=activeDrafts();
    if(draft)sessionStorage.setItem(draftStorageKey,JSON.stringify({id:visitId,actor,company:current.data.company.id,draft}));
  }catch{ /* Never block leaving the page if tab storage is unavailable. */ }
});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden')saveViews();
});
function loadViews(){
  if(demoPreview)return null;
  history.scrollRestoration='manual';
  const id=history.state?.gridVisit;
  if(id){
    try{
      const data=JSON.parse(sessionStorage.getItem(resumeKey));
      if(data?.actor===actor&&data.company===current.data.company.id&&data.path===location.pathname&&
          data.entries.some(([key])=>key===id)){
        recentViews=data.recent||[];
        for(const v of recentViews)for(const k of Object.keys(itemListMultiLabels))v.filters[k]=new Set(v.filters[k]);
        for(const [key,v] of data.entries){
          for(const k of Object.keys(itemListMultiLabels))v.filters[k]=new Set(v.filters[k]);
          visits.set(key,v);
        }
        for(const [key,value] of data.cameras)cameras.set(key,value);
        for(const [key,value] of data.orgCameras)orgCameras.set(key,value);
        visitId=id;
        const recovered=JSON.parse(sessionStorage.getItem(draftStorageKey));
        clearDraftStorage();
        if(recovered?.id===id&&recovered.actor===actor&&recovered.company===data.company)
          visits.get(id).recover=recovered.draft;
        return visits.get(id);
      }
    }catch{clearSavedViews();}
  }
  clearDraftStorage();
  visitId=nextVisitId();
  history.replaceState({gridVisit:visitId},'');
  return null;
}
async function resumeView(saved){
  const id=visitId;
  restoringVisit=true;
  try{
    if((saved.projectId?saved.section:saved.page)==='bot'&&companyCan(current.data,actor,'gridbot')){
      const state=saved.bot;
      try{
        state.list=(await botApi('list')).threads;
        if(state.resumeThread&&state.list.some(t=>t.id===state.resumeThread)){
          state.thread=(await botApi('get',{id:state.resumeThread})).thread;
        }
      }catch{state.error='Der Verlauf konnte nicht geladen werden.';}
    }
    await document.fonts.ready;
    if(id===visitId&&current&&actor===saved.actor)restoreVisit(saved);
  }finally{if(id===visitId)restoringVisit=false;}
}

function dismissDialog(){
  const parent=history.state?.parent;
  if(returnDialogs.has(modal?.kind)&&visits.get(parent)?.key===routeKey(false)){
    dismissingTo=parent;
    history.back();
    return;
  }
  closeModal();
  if(visitId&&history.state?.gridVisit===visitId)history.replaceState(history.state,'',visitURL());
}

function routeKey(includeDialog=true){
  const area=projectId?section:page;
  const detail=includeDialog&&dialog.open&&returnDialogs.has(modal?.kind)?[modal.kind,modal.id]:null;
  return JSON.stringify([projectId,area,projectId?studioId:null,projectId&&section==='project'?view:null,
    area==='chat'?directPeer||(projectId?channel:companyChatChannel):null,
    inBot()?bot.history?'history':bot.thread?.id:null,
    viewingAssets()?[assetTab,assetState.folder]:null,
    area==='artifacts'?itemListFilters.category:['resources','finances'].includes(area)&&projectId?subTab:null,
    projectId?blockSelection():null,area==='settings'?settingsTab:null,
    ['organizations','org-builder'].includes(area)?activeOrgChart:null,
    inWorkflows()?[selectedFlow,companyWorkflowId,flowMode]:null,detail]);
}
function captureLayout(root){
  // Match scroll containers by class and occurrence, independent of the number of rows.
  const positions=[];
  for(const node of [root,...root.querySelectorAll('*')]){
    if(!node.scrollLeft&&!node.scrollTop&&!node.matches('.chat-history,.bot-log,.section-tabs'))continue;
    const selector=node===root?'':node.localName+[...node.classList].map(c=>'.'+CSS.escape(c)).join('');
    positions.push([selector,selector?[...root.querySelectorAll(selector)].indexOf(node):0,node.scrollLeft,node.scrollTop]);
  }
  return {positions,details:[...root.querySelectorAll('details:not(.project-switcher)')].map(d=>d.open)};
}
function restoreLayout(root,layout){
  root.querySelectorAll('details:not(.project-switcher)').forEach((d,i)=>{
    if(i<layout.details.length)d.open=layout.details[i];
  });
  for(const [selector,index,x,y] of layout.positions){
    const node=selector?root.querySelectorAll(selector)[index]:root;
    if(!node)continue;
    node.scrollLeft=x;node.scrollTop=y;
    if(node.matches('.chat-history[data-peer]'))node.restoreTop=y;
  }
}
function captureVisit(){
  const org=app.querySelector('.org-viewport');
  const composer=app.querySelector('#bot-form');
  return {
    actor,key:routeKey(),page,projectId,studioId,studioPick,studioTab,stUnscope,previewModule,activeBlock,calcView:calcView&&!calcView.edit?{...calcView}:null,section,view,subTab,layer,sideCollapsed,
    companyWorkflowId,selectedFlow,flowMode,settingsTab,activeOrgChart,calendarDay,calendarMonth,
    capacityDate,capacityMode,kanbanMine,kanbanDue,kanbanSprintFilter,kanbanScrumLevel,
    dashboardType,dashboardStatus,canvasBacklogOpen,canvasBacklogType,scheduleBaselineVersion,
    scrumSprint,expanded:[...scrumExpandedSprints],threads:[...broadcastThreads],
    filters:structuredClone(itemListFilters),inbox:notificationInbox.snapshot(),
    assetTab,folder:assetState.folder,search:assetState.search,
    camera:app.querySelector('#canvas')?{...camera()}:null,org:org&&[org.dataset.chart,{...orgCamera(org)}],
    channel,companyChatChannel,directPeer,chatFocus:chatFocus&&{...chatFocus,scroll:false},
    bot:bot.waiting||bot.deciding?bot:{...bot},
    draft:composer&&!composer.elements.question.disabled?[composer.elements.question.value,composer.elements.scope.value]:null,
    botQuery:app.querySelector('#bot-search')?.value,botOrder:app.querySelector('#bot-order')?.selectedIndex,
    modal:dialog.open&&returnDialogs.has(modal?.kind)?{...modal}:null,chosenStakeholder,
    appLayout:captureLayout(app),dialogLayout:dialog.open?captureLayout(dialog):null,
    x:window.scrollX,y:window.scrollY
  };
}
function visitURL(){
  const url=new URL(location.href);
  for(const k of ['project','view','peer','item','module','block','budgetTab'])url.searchParams.delete(k);
  if(projectId){
    url.searchParams.set('project',projectId);
    if(section==='project')url.searchParams.set('view',view);
    if(stActive()&&stType()!=='charter')url.searchParams.set('module',stActive().id);
    if(blockSelection())url.searchParams.set('block',blockSelection());
    if(section==='finances'&&subTab)url.searchParams.set('budgetTab',subTab);
    if(modal?.kind==='item')url.searchParams.set('item',modal.id);
  }
  if((projectId?section:page)==='chat'&&directPeer)url.searchParams.set('peer',directPeer);
  return url;
}
function beginVisit(){
  if(!current||restoringVisit||demoPreview)return;
  pendingVisit=modal?.kind==='entity-targets'?modal.origin:captureVisit();
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action],[data-inbox]');
  pendingVisit=null;
  if(button?.matches('a')&&(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey))return;
  if(event.target.closest('[data-calc=show],[data-calc=history]')||['go','block','openModule','home','settings','full','timer','desk','person','viewreq','viewrisk'].includes(event.target.closest('[data-st]')?.dataset.st)||navigationActions.has(button?.dataset.action)||button?.dataset.inbox==='open')beginVisit();
},true);
document.addEventListener('change',event=>{
  if(event.target.matches('.project-open-view'))beginVisit();
},true);
document.addEventListener('submit',event=>{
  if(event.target.id==='bot-form'&&!inBot())beginVisit();
},true);
function finishVisit(){
  const before=pendingVisit;
  if(!before||restoringVisit)return;
  // selectProject followed by itemModal is one navigation, even though both render.
  queueMicrotask(()=>{
    if(before!==pendingVisit||before.actor!==actor)return;
    pendingVisit=null;
    if(before.key===routeKey())return;
    if(!visitId){
      visitId=nextVisitId();
      history.scrollRestoration='manual';
      history.replaceState({...history.state,gridVisit:visitId},'');
    }
    // A new branch discards the browser's forward entries as well.
    const keys=[...visits.keys()];
    for(const id of keys.slice(keys.indexOf(visitId)+1))visits.delete(id);
    visits.set(visitId,before);
    rememberRecent(before);paintRecents();
    const parent=visitId;
    visitId=nextVisitId();
    history.pushState({gridVisit:visitId,parent},'',visitURL());
    visits.set(visitId,captureVisit());
  });
}
function restoreVisit(saved){
  closeModal();
  chatMatches=null;chatFocus=null;insertion=null;selectedLink=null;linkSource=null;
  mode='select';orgPlacement=null;dashboardEditing=false;ganttLinkMode=false;
  noteDraft=null;canvasItemDraft=null;itemReturnFocus=null;
  if(saved.actor!==actor||saved.projectId&&!canSeeProject(current.data.projects.find(p=>p.id===saved.projectId))){
    projectId=null;page='overview';render();notify('Diese Ansicht ist nicht mehr verfügbar.');return;
  }
  ({page,projectId,section,view,subTab,layer,sideCollapsed,
    companyWorkflowId,selectedFlow,flowMode,settingsTab,activeOrgChart,calendarDay,calendarMonth,
    capacityDate,capacityMode,kanbanMine,kanbanDue,kanbanSprintFilter,kanbanScrumLevel,
    dashboardType,dashboardStatus,canvasBacklogOpen,canvasBacklogType,scheduleBaselineVersion,
    scrumSprint,channel,companyChatChannel,directPeer,chatFocus,assetTab,chosenStakeholder}=saved);
  activeBlock=saved.activeBlock||'';calcView=saved.calcView||null;
  studioPanel='';studioId=saved.studioId||'';previewModule=saved.previewModule||'';studioPick=saved.studioPick||'';studioTab=saved.studioTab||'';stUnscope=saved.stUnscope||'';studioFilter=stPref('filter',{});
  if(project()&&studioId&&studioId!=='charter'&&studioTypes[stType()]&&!stModules().some(m=>m.id===studioId&&m.type===stType()&&stAllowed(m.type))){
   section='charter';studioId='charter';previewModule=activeBlock='';calcView=null;subTab='';
  }
  if(project()&&stActive()?.folder&&stClosed().includes(stActive().folder))stStore('closed',stClosed().filter(id=>id!==stActive().folder));
  if(project()&&blockSelection()&&stActive())branchSet(stActive().id,true);
  assetState={folder:saved.folder,search:saved.search,progress:''};
  initChatOwner();
  directPeer=saved.directPeer;
  Object.assign(itemListFilters,structuredClone(saved.filters));
  notificationInbox.restore(saved.inbox);
  scrumExpandedSprints.clear();saved.expanded.forEach(id=>scrumExpandedSprints.add(id));
  broadcastThreads.clear();saved.threads.forEach(id=>broadcastThreads.add(id));
  if(saved.camera)Object.assign(camera(),saved.camera);
  if(saved.org)orgCameras.set(saved.org[0],{...saved.org[1]});
  bot=saved.bot.waiting||saved.bot.deciding?saved.bot:{...saved.bot};
  const recovery=saved.recover;
  delete saved.recover;
  if(recovery&&projectId&&view==='Canvas'&&section==='project'){
    if(recovery.noteDraft?.projectId===projectId)noteDraft=recovery.noteDraft;
    if(recovery.canvasItemDraft?.projectId===projectId)canvasItemDraft=recovery.canvasItemDraft;
  }
  app.replaceChildren();
  render();
  const composer=app.querySelector('#bot-form');
  if(saved.draft&&composer&&(!saved.bot.thread||bot.thread===saved.bot.thread)){
    composer.elements.question.value=saved.draft[0];
    setBotContext(composer,saved.draft[1]);
  }
  if(saved.botQuery!=null&&app.querySelector('#bot-search')){
    app.querySelector('#bot-search').value=saved.botQuery;
    app.querySelector('#bot-order').selectedIndex=saved.botOrder;
    app.querySelector('#bot-rows').innerHTML=botRows();
  }
  const m=saved.modal;
  if(m?.kind==='item')itemModal(m.id);
  if(m?.kind==='resource-profile')resourceProfile(m.id,m.returnTo);
  if(m?.kind==='broadcast-post')showBroadcastPost(m.id);
  if(m?.kind==='stakeholders')showStakeholders(m.id,chosenStakeholder);
  if(m?.kind==='project-budget')showProjectBudget(m.id);
  if(recovery)recoverDrafts(recovery);
  restoreLayout(app,saved.appLayout);
  if(dialog.open&&saved.dialogLayout)restoreLayout(dialog,saved.dialogLayout);
  window.scrollTo(saved.x,saved.y);
}
window.addEventListener('popstate',event=>{
  const next=event.state?.gridVisit;
  if(returningTo===next&&next){returningTo=null;return;}
  const saved=visits.get(next);
  if(!current)return;
  if(!saved){
    if(next&&next!==visitId)location.reload();
    return;
  }
  pendingVisit=null;
  const dismissed=next===dismissingTo;
  dismissingTo=null;
  const dirty=noteDraft||canvasItemDraft||(dialog.open&&dialog.querySelector('form[data-dirty]'))||
    app.querySelector('.chat-composer textarea')?.value.trim()||app.querySelector('.workflow-builder')?.hasChanges?.();
  if(itemCoreSaving||!dismissed&&dirty&&!confirm('Ungespeicherte Eingaben verwerfen?')){
    returningTo=visitId;
    history.go([...visits.keys()].indexOf(visitId)-[...visits.keys()].indexOf(next));
    return;
  }
  if(!dismissed&&!dirty){visits.set(visitId,captureVisit());rememberRecent(visits.get(visitId));}
  visitId=next;
  if(!saved.bot.list&&(saved.projectId?saved.section:saved.page)==='bot'){
    void resumeView(saved);
    return;
  }
  restoringVisit=true;
  try{restoreVisit(saved);}finally{restoringVisit=false;}
});

import {demoChoices} from './project-data.js';

const steps=['Projektname','Projekttyp','Beschreibung','Module','Projektdaten','Team'];
let journey=null,firstPlanId=null;
function startJourney(){
 if(actor!=='lea'||demoPreview)return;
 journey??={step:0,done:[],title:'',method:'classic',description:'',modules:[],members:[],emails:'',startsOn:dashboardDayFormat.format(new Date()),deadline:'',manual:false,busy:false};
 projectId=null;page='journey';studioPanel='';render();
}
function journeyTypes(d){
 return stSections.flatMap(([,keys])=>keys).filter(k=>k!=='chat'&&k!=='finances'&&k!=='time'&&k!=='resources'&&(d.method==='classic'||k!=='Gantt'));
}
function firstPlanAction(){
 if(!projectId||projectId!==firstPlanId||!stEdit())return '';
 const scrum=project().method==='agile';
 const target=stModules().find(m=>m.type===(scrum?'Backlog':'Canvas'));
 if(!target||items().some(i=>i.type===(scrum?'user_story':'work_package')))return '';
 return '<div class="jp-first">'+stBtn('firstPlan',icon('plus-lg')+(scrum?' Erste User Story ins Backlog schreiben':' Erstes Arbeitspaket im Grid anlegen'),target.id)+
 stBtn('hideFirst',icon('closeX'),'','','Hinweis ausblenden')+'</div>';
}
function journeyQuestions(d){
 return ['Wie heißt dein Projekt?','Wie möchtet ihr planen?','Was soll am Ende erreicht sein?','Welche Arbeitsbereiche brauchst du?','Was möchtest du zusätzlich planen oder erfassen?','Wer soll mitarbeiten?'];
}
function journeyAnswers(d){
 return [d.title,d.method==='classic'?'Classic':'Scrum',d.description||'Später ergänzen',d.modules.filter(k=>journeyTypes(d).includes(k)).map(k=>studioTypes[k][0]).join(', ')||'Nur Projektauftrag',
 d.modules.filter(k=>['time','finances','resources'].includes(k)).map(k=>studioTypes[k][0]).join(', ')||'Später ergänzen',
 [...d.members.map(name),d.emails].filter(Boolean).join(', ')||'Nur ich'];
}
function journeyFields(i,d){
 const field=(k,title,html)=>'<label class="jp-field"><span>'+title+'</span>'+html+'</label>';
 const chip=(key,title,checked,group='module',symbol='check')=>'<label class="jp-chip"><input type="checkbox" name="'+group+'" value="'+e(key)+'" '+(checked?'checked':'')+'>'+icon(symbol)+'<span>'+e(title)+'</span>'+icon('check')+'</label>';
 const module=k=>chip(k,studioTypes[k][0],d.modules.includes(k),'module',studioTypes[k][1]);
 switch(i){
 case 0:return field('',steps[i],'<input name="title" maxlength="180" required placeholder="z. B. Eröffnung Hamburg" value="'+e(d.title)+'">');
 case 1:return '<div class="jp-method">'+[['classic','Classic','Arbeitspakete und Meilensteine'],['agile','Scrum','Backlog, Sprints und User Stories']].map(([key,title,copy])=>'<label><input type="radio" name="method" value="'+key+'" '+(d.method===key?'checked':'')+'><span><b>'+title+'</b><small>'+copy+'</small></span></label>').join('')+'</div>';
 case 2:return field('',steps[i],'<textarea rows="3" maxlength="4000" name="description" placeholder="Ziel, Anlass und Umfang …">'+e(d.description)+'</textarea>');
 case 3:{
  const main=d.method==='classic'?['Canvas','Kanban','Gantt']:['Backlog','Kanban','Canvas'];
  const other=journeyTypes(d).filter(k=>!main.includes(k));
  return '<small>'+(d.method==='classic'?'Im Grid verknüpfst du Arbeitspakete. Kanban zeigt den Stand, Gantt die Termine.':'Im Backlog planst du Stories und Sprints. Kanban zeigt den Stand, das Grid die Zusammenhänge.')+'</small>'+
   '<div class="jp-chips">'+main.map(module).join('')+'</div><details '+(other.some(k=>d.modules.includes(k))?'open':'')+'><summary>Weitere Module</summary><div class="jp-chips">'+other.map(module).join('')+'</div></details>'+
   '<small>Ohne Auswahl startest du mit dem Projektauftrag. Du kannst jederzeit Module ergänzen.</small>';
 }
 case 4:return '<div class="jp-chips">'+module('finances')+module('time')+module('resources')+'</div><small>Alles optional. Du kannst die Auswahl später in der Seitenleiste ändern.</small>';
 case 5:return '<div class="jp-invites"><div class="jp-chips">'+current.data.people.filter(p=>p.id!==actor).map(p=>chip(p.id,p.name,d.members.includes(p.id),'member','people')).join('')+'</div>'+
 (demoSession?'<small>Wähle Personen aus dem Demoteam oder starte allein. Es werden keine E-Mails verschickt.</small></div>':
 field('','Neue Kollegen','<textarea rows="2" name="emails" placeholder="E-Mail-Adressen mit Komma trennen">'+e(d.emails)+'</textarea>')+
 '<small>'+(current.mailReady?'Neue Adressen werden vorgemerkt. Den Versand bestätigst du nach der Anlage.':'Neue Adressen werden vorgemerkt. Der Mailversand ist nicht eingerichtet.')+'</small></div>');
 }
}
function journeyMarkup(){
 const d=journey;
 if(!d)return '<main class="company-content">'+b('Projekt anlegen','new-project','','button primary')+'</main>';
 const q=journeyQuestions(d),answers=journeyAnswers(d);
 const count=d.done.length;
 const control=(op,text,cls='')=>'<button type="button" class="'+cls+'" data-jp="'+op+'">'+text+'</button>';
 const head='<header><div>'+icon('project')+'<strong>'+e(d.title||'Neues Projekt')+'</strong></div><div>'+control('manual',d.manual?'Zum Assistenten':'Manuell weiter')+control('cancel','Abbrechen')+'</div></header>';
 const checklist='<section class="jp-overview"><div class="jp-line"><b>Dein Projekt</b><small>'+count+' von 6</small></div><progress max="6" value="'+count+'"></progress><div class="jp-checks">'+steps.map((title,i)=>{
 const done=d.done.includes(i);
 return control(i,'<span>'+(done?icon('check'):i+1)+'</span><div><b>'+title+'</b><small>'+e(done?answers[i]:i===d.step?'Jetzt bearbeiten':'Offen')+'</small></div>',(i===d.step?'current ':'')+(done?'done':''));
 }).join('')+'</div></section>';
 const thread='<div class="jp-thread">'+d.done.filter(i=>i!==d.step).map(i=>'<div class="jp-exchange"><span>'+q[i]+'</span>'+control(i,e(answers[i]))+'</div>').join('')+
 '<div class="jp-ask">'+icon('spark')+'<b>'+q[d.step]+'</b></div></div>';
 const fields=d.manual?steps.map((s,i)=>'<fieldset><legend>'+s+'</legend>'+journeyFields(i,d)+'</fieldset>').join('')+
 '<details><summary>Termine</summary><div class="jp-method"><label>Projektstart<input type="date" name="startsOn" value="'+e(d.startsOn)+'"></label><label>Zieldatum<input type="date" name="deadline" value="'+e(d.deadline)+'"></label></div></details>':journeyFields(d.step,d);
 return '<main class="company-content jp-main"><div class="jp-shell '+(d.manual?'manual':'')+'">'+head+(d.manual?'':checklist)+'<section class="jp-chat">'+(d.manual?'':thread)+
 '<form id="jp-form">'+fields+'<div role="alert"></div><footer>'+(!d.manual&&d.step?control('back','Zurück'):'')+
 '<span></span><button class="jp-primary" '+(d.busy?'disabled':'')+'>'+(d.manual||d.step===5?'Projekt anlegen':'Weiter')+' '+icon('right')+'</button></footer></form></section></div></main>';
}
function readJourney(form){
 const d=journey,v=new FormData(form);
 for(const key of ['title','method','description','emails','startsOn','deadline'])if(v.has(key))d[key]=v.get(key);
 for(const box of form.querySelectorAll('[name=module]')){
  d.modules=d.modules.filter(k=>k!==box.value);
  if(box.checked)d.modules.push(box.value);
 }
 if(d.method==='agile')d.modules=d.modules.filter(k=>k!=='Gantt');

 if(form.querySelector('[name=member]'))d.members=v.getAll('member');
 if(!d.title.trim())d.done=d.done.filter(i=>i!==0);
}
function journeyFocus(){
 const form=app.querySelector('#jp-form');if(!form)return;
 const thread=app.querySelector('.jp-thread');
 if(thread)thread.scrollTop=thread.scrollHeight;
 if(!journey.manual){
  form.querySelector('input:not([type=checkbox],[type=radio]),textarea:not(.jp-invites textarea),input[type=radio]:checked,input[type=checkbox]')?.focus({preventScroll:true});
  if(innerWidth<740)form.closest('.jp-chat').scrollIntoView({block:'nearest'});
 }
}
app.addEventListener('input',ev=>{
 const f=ev.target.closest('#jp-form');if(!f)return;
 const el=ev.target;

 readJourney(f);
 if(el.name==='method'&&journey.manual){
  const area=f.querySelectorAll('fieldset')[3];
  area.innerHTML='<legend>Module</legend>'+journeyFields(3,journey);
 }

 f.querySelector('[role=alert]').textContent='';
});
app.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-jp]');if(!btn||journey?.busy)return;
 const op=btn.dataset.jp,d=journey;
 if(op==='cancel'){journey=null;page=demoSession?'demoStart':'projects';render();return}
 if(op==='manual'){
  d.manual=!d.manual;
  if(!d.manual){
   const filled=[d.title.trim(),true,d.description.trim(),d.modules.some(k=>journeyTypes(d).includes(k)),d.modules.some(k=>!journeyTypes(d).includes(k))];
   d.done=filled.flatMap((v,i)=>v||d.done.includes(i)?[i]:[]);
   d.step=filled.findIndex((_,i)=>!d.done.includes(i));
   if(d.step<0)d.step=5;
  }
 }
 else if(op==='back')d.step--;
 else d.step=Number(op);
 render();
});
app.addEventListener('submit',async ev=>{
 const form=ev.target;if(form.id!=='jp-form')return;
 ev.preventDefault();ev.stopPropagation();
 const d=journey;
 if(d.busy)return;
 readJourney(form);
 const error=message=>form.querySelector('[role=alert]').textContent=message;
 if(!d.title.trim()){if(!form.elements.title){d.step=0;render()}else error('Gib deinem Projekt einen Namen.');return}
 if(!d.manual&&d.step<5){
  if(!d.done.includes(d.step))d.done.push(d.step);
  d.step=[0,1,2,3,4].find(i=>!d.done.includes(i))??5;
  render();return;
 }
 if(!d.startsOn||(d.deadline&&d.deadline<d.startsOn)){
  if(!d.manual){d.manual=true;render()}
  const f=app.querySelector('#jp-form');
  f.querySelector('details').open=true;
  f.querySelector('[role=alert]').textContent='Prüfe Projektstart und Zieldatum.';
  f.elements.startsOn.focus();return;
 }
 const addresses=!demoSession?[...new Set(d.emails.toLowerCase().split(/[,;\s]+/).filter(Boolean))]:[];
 if(addresses.some(a=>!/^\S+@[^@\s]+\.\S+$/.test(a)))return error('Prüfe die E-Mail-Adressen.');
 const memberIds=new Set(d.members),newPeople=[];
 for(const email of addresses){
  const person=current.data.people.find(p=>p.email?.toLowerCase()===email);
  if(person)memberIds.add(person.id);else newPeople.push({name:email.split('@')[0],email,invite:true});
 }
 const modules=d.modules.map(type=>({...stBuild(type),...(paperTypes.has(type)?{views:type==='notes'?[]:['native']}:{} )}));
 d.busy=true;form.inert=true;
 const ok=await update({action:'create_project',title:d.title,method:d.method,startsOn:d.startsOn,deadline:d.deadline||undefined,charter:{description:d.description},modules,memberIds:[...memberIds],newPeople},current.revision,false);
 d.busy=false;form.inert=false;
 if(!ok)return error(toast.textContent);
 const p=current.data.projects.at(-1);
 firstPlanId=p.id;journey=null;selectProject(p.id);app.querySelector('#st-doc')?.focus();
 if(!demoSession&&current.mailReady&&newPeople.length)offerMail(p,newPeople);
});


try { await pull(); if(!demoSession)setInterval(()=>pull().catch(()=>{}),1500); }
catch(error) { app.innerHTML='<p class="loading">'+e(error.message)+'</p>'; }

document.addEventListener('input',event=>{
  const form=event.target.closest('#new-project-form');
  if(!form)return;
  if(event.target.matches('[name=startsOn],[name=deadline]')){
    form.elements.deadline.setCustomValidity('');
    form.querySelector('.setup-field-error').textContent='';
  }
  if(event.target.matches('[name=method]')){
    form.querySelector('#setup-workflow-preview').replaceChildren();
    setupFilters(form);
  }
  if(event.target.matches('[data-setup-search]'))setupFilters(form);
});

document.addEventListener('change',event=>{
  if(event.target.matches('[data-item-core]')&&!event.target.readOnly)saveItemCore(event.target);
  if(event.target.closest('.item-checklist'))paintItemChecklist();
});
document.addEventListener('change',event=>{
  const input=event.target;
  if(input.matches('[data-item-list-setting]')){
    itemListFilters[input.dataset.itemListSetting]=input.value;
    refreshItemList();
  }
  if(input.matches('[data-item-list-multi]')){
    const selected=itemListFilters[input.dataset.itemListMulti];
    if(input.checked)selected.add(input.value);
    else selected.delete(input.value);
    refreshItemList();
  }
});

function productivityTools(){
 const quiet=document.body.classList.contains('quiet-work'),label=quiet?'Fokus beenden (Esc)':'Fokusmodus';
 return '<button type="button" class="icon-button" data-quick="find" title="Suchen und anlegen (⌘ K / Strg K)" aria-label="Suchen und anlegen">'+icon('search')+'</button>'+
 '<button class="icon-button" data-quick="focus" aria-pressed="'+quiet+'" title="'+label+'" aria-label="'+label+'">'+icon('arrows-fullscreen')+'</button>';
}

function searchableEntries(){
 const rows=[];
 for(const p of visibleProjects().sort((a,b)=>Number(b.id===projectId)-Number(a.id===projectId))){
  const pid=p.id;
  rows.push({title:p.title,pid,context:'Projekt',body:p.projectNumber});
  for(const m of [stFirst,...(p.modules||[])]){
   if(m.type==='group'||studioViews.includes(m.type)&&!projectViews(p).includes(m.type))continue;
   const docs=(p.documents||[]).filter(d=>d.page===m.id||d.notebook===m.id);
   if(!docs.some(d=>d.page===m.id&&!d.noteTitle&&(d.body||m.type==='notes')))rows.push({title:m.title,pid,module:m.id,context:p.title,...(m.type==='notes'&&!docs.some(d=>d.page===m.id)?{page:m.id}:{})});
   for(const doc of docs){
    if(!doc.noteTitle&&!doc.body&&m.type!=='notes')continue;
    const t=document.createElement('template');t.innerHTML=doc.body||'';
    rows.push({pid,module:m.id,page:doc.page,title:doc.noteTitle||m.title,context:p.title+' / '+m.title,body:t.content.textContent});
   }
  }
  for(const i of p.items){
   if(!i.archivedAt&&i.title)rows.push({title:i.title,pid,item:i.id,context:p.title+' / '+(typeNames[i.type]||'Item'),body:i.description});
  }
 }
 return [...rows,...current.data.people.map(p=>({title:p.name,person:p.id,context:'Person'}))];
}
function followEntry(row){
 if(!stSafeNav())return;
 if(noteDraft)return notify('Bitte zuerst die Grid-Notiz speichern.');
 stClose();
 if(row.person)return resourceProfile(row.person,null);
 if(row.pid!==projectId||!row.module&&!row.item){if(selectProject(row.pid)===false)return}
 if(row.item)return itemModal(row.item);
 if(row.module){
  if(row.page){
   stStore('note-page:'+row.module,row.page);
   if(innerWidth<900)stStore('note-closed:'+row.module,true);
  }
  stGo(row.module);
 }
}
function commandSearch(range=null){
 if(!current||document.querySelector('#st-popup[open]')||dialog.open&&!range?.field)return;
 const entries=searchableEntries(),ref=!!range;
 stPop(ref?'Verknüpfen':'Suchen und anlegen','<div class="quick-find"><input type="search" aria-label="Suche" placeholder="Projekt, Aufgabe, Notiz oder Person …" autocomplete="off"><div class="quick-results"></div></div>');
 const box=document.querySelector('.quick-find'),input=box.querySelector('input'),list=box.lastElementChild;
 let index=0,commands=[];
 function paint(){
  const titles={task:'Aufgabe',notes:'Notiz',event:'Termin'};
  const actions=ref||demoPreview?[]:Object.keys(titles).map(kind=>({kind,title:titles[kind],context:'Neu'}));
  const results=matchEntries(entries.filter(x=>!ref||x.page||x.item||x.person||!x.module),input.value);
  commands=input.value.trim()?[...results.slice(0,5),...actions,...results.slice(5)]:[...actions,...results];
  index=0;
  list.innerHTML=commands.map((r,j)=>'<button type="button" data-index="'+j+'">'+icon(r.kind?'plus-lg':r.item?'check':r.person?'people':r.module?'document':'project')+'<span>'+e(r.title)+'</span><small>'+e(r.context)+'</small></button>').join('')||'<p class="muted">Keine Treffer</p>';
  highlight();
 }
 function highlight(){
  for(const b of list.children)b.classList.toggle('chosen',b.dataset.index===String(index));
  list.children[index]?.scrollIntoView({block:'nearest'});
 }
 function run(row){
  if(!row)return;
  if(ref){
   stClose();
   if(range.field){
    const {field,offset}=range;
    field.focus();
    field.setRangeText('@'+row.title+' ',offset,offset,'end');
    field.dispatchEvent(new Event('input',{bubbles:true}));
    return;
   }
   return insertReference(range,row);
  }
  if(row.kind)return capture(row.kind,input.value.trim());
  followEntry(row);
 }
 input.oninput=paint;
 input.onkeydown=ev=>{
  if(ev.isComposing||!commands.length)return;
  if(ev.key==='Enter'){ev.preventDefault();run(commands[index])}
  if(['ArrowDown','ArrowUp'].includes(ev.key)){ev.preventDefault();index=(index+(ev.key==='ArrowDown'?1:-1)+commands.length)%commands.length;highlight()}
 };
 list.onclick=ev=>run(commands[ev.target.closest('button')?.dataset.index]);
 paint();input.focus();
}
document.addEventListener('keydown',ev=>{
 if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'&&!ev.altKey&&!document.querySelector('dialog[open]')){
  ev.preventDefault();commandSearch();
 }
});
document.addEventListener('click',ev=>{
 const op=ev.target.closest('[data-quick]')?.dataset.quick;
 if(op==='find')commandSearch();
 if(op==='focus')toggleQuiet();
 if(op==='times'){
  const w=watch();w.open=true;w.list=true;storeWatch();paintWatch();
 }
 if(op==='check')reportEditor('','Prüfe täglich um 9 Uhr offene Aufgaben, fehlende Verantwortliche, gefährdete Termine, Risiken und Budgetabweichungen. Nenne konkrete nächste Schritte.');
});

function capture(kind,text,source=null){
 const task=kind==='task',note=kind==='notes',event=kind==='event',risk=kind==='risk';
 const projects=visibleProjects().filter(p=>!p.closedAt&&(!source||p.id===projectId)&&(event||risk||canCreateProjectItem(current.data,p,actor)||note&&canControl(p)));
 if(!projects.length)return stPop('Anlegen','Kein passendes Projekt mit Schreibzugriff.');
 const title={task:'Neue Aufgabe',notes:'Neue Notiz',event:'Neuer Termin',risk:'Risiko melden'}[kind];
 const start=Math.ceil((Date.now()+60000)/1800000)*1800000;
 const timeField=(label,key,t)=>stField(label,'<input required type="datetime-local" name="'+key+'" value="'+berlinDateTime(t)+'">');
 const input=stField(risk?'Beschreibung':'Titel','<input required name="title" maxlength="'+(note?120:event?160:risk?2000:180)+'" value="'+e(text.slice(0,note?120:event?160:risk?2000:180))+'">');
 stPop(title,'<form id="quick-add">'+input+(source?'':stSelect('Projekt','pid',projects.map(p=>[p.id,p.title]),projectId))+
 '<div class="quick-options"></div>'+(event?timeField('Beginn','start',start)+timeField('Ende','end',start+1800000):'')+
 '<button class="button primary">'+(risk?'Melden':note?'Seite anlegen':'Anlegen')+'</button></form>');
 const form=document.querySelector('#quick-add'),fields=form.elements;
 if(!source){
  const back=document.createElement('button');
  back.type='button';back.className='text-button ux-back';back.textContent='Zurück zur Suche';
  back.onclick=()=>{
   const value=fields.title.value;
   stClose();commandSearch();
   const input=document.querySelector('.quick-find input');
   if(input){input.value=value;input.oninput();input.focus()}
  };
  form.querySelector('button.primary').before(back);
 }
 const chosen=()=>projects.find(p=>p.id===(fields.pid?.value||projectId));
 if(fields.pid&&projects.length===1)fields.pid.closest('label').hidden=true;
 function options(){
  const p=chosen(),people=projectPeople(current.data,p),guess=suggestion(text,people,dashboardDayFormat.format(new Date()));
  const books=(p.modules||[]).filter(m=>m.type==='notes').map(m=>[m.id,m.title]);
  form.querySelector('.quick-options').innerHTML=task?
    stSelect('Zugewiesen an','person',[['','Offen'],...people.map(x=>[x.id,x.name])],guess.person)+stField('Fällig','<input type="date" name="dueOn" value="'+guess.due+'">'):
   note?books.length>1?stSelect('Notizbuch','book',books,project()&&p.id===projectId?stActive()?.id:''):
   '<input type="hidden" name="book" value="'+e(books[0]?.[0]||'')+'"><small>'+e(books.length?'Notizbuch / '+books[0][1]:'Fügt das Modul Notizen hinzu.')+'</small>':
   risk?stField('Item','<select name="itemId" required>'+stOptions([['','Item auswählen'],...p.items.filter(i=>!i.archivedAt).map(i=>[i.id,i.title])],'')+'</select>')+stField('Möglicher Verzug in Tagen','<input type="number" required name="delay" min="0" max="9999" value="0">'):'';
 }
 if(fields.pid)fields.pid.onchange=options;
 options();fields.title.focus();fields.title.select();
 if(event){
  let duration=1800000;
  fields.end.onchange=()=>{
   const diff=Date.parse(localToIso(fields.end.value))-Date.parse(localToIso(fields.start.value));
   if(diff>0)duration=diff;
  };
  fields.start.onchange=()=>{
   const stamp=Date.parse(localToIso(fields.start.value));
   if(Number.isFinite(stamp))fields.end.value=berlinDateTime(stamp+duration);
  };
 }
 form.onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation();
  if(form.inert||!fields.title.value.trim())return;
  const p=chosen(),pid=p.id,v=Object.fromEntries(new FormData(form)),page=uid();
  if(note&&(!stSafeNav()||noteDraft))return;
  const cmd={projectId:pid,title:v.title.trim()};
  const module=v.book||page;
  if(task)Object.assign(cmd,{action:'create_item',type:'task',person:v.person,dueOn:v.dueOn,subprojectId:pid===projectId?stScope():'',description:source?.text||''});
  if(event)Object.assign(cmd,{action:'calendar_save',frequency:'none',attendeeIds:[actor],startsAt:localToIso(v.start),endsAt:localToIso(v.end)});
  if(risk)Object.assign(cmd,{action:'studio',op:'risk',itemId:v.itemId,text:v.title,delay:Number(v.delay)});
  if(note)Object.assign(cmd,{action:'studio',op:'notePage',notebook:module,page,create:true,addBook:!v.book});
  form.inert=true;
  try{
   await stFlush();
   if(source&&!source.editor.isConnected||!form.isConnected)return;
   const before=new Set(current.data.projects.find(x=>x.id===pid)?.items.map(i=>i.id));
   if(!await update(cmd,current.revision,false)){
    let status=form.querySelector('[role=alert]');
    if(!status){status=document.createElement('small');status.setAttribute('role','alert');form.append(status)}
    status.textContent=toast.textContent;return;
   }
   stClose();
   if(source){
    const item=task?project().items.find(i=>!before.has(i.id)&&i.type==='task'):project().items.find(i=>i.id===v.itemId);
    if(item)insertReference(source,{pid,item:item.id,title:(risk?'Risiko – ':'')+item.title});
   }else if(note){
    followEntry({pid,module,page});app.querySelector('.paper-text')?.focus();
   }else if(!canvasItemDraft&&!noteDraft&&!app.querySelector('form[data-dirty]'))render();
   notify(risk?'Risiko gemeldet.':note?'Notiz angelegt.':event?'Termin angelegt.':'Aufgabe angelegt.','success');
  }finally{form.inert=false}
 };
}


function refKey(row){
 return JSON.stringify([row.pid||'',row.item||'',row.module||'',row.page||'',row.person||'']);
}
function referenceMarkup(key,label){
 return '<span role="link" tabindex="0" contenteditable="false" class="quick-ref" data-quick-ref="'+e(key)+'">'+e(label)+'</span>';
}
function noteBacklinks(item){
 const key=refKey({pid:projectId,item:item.id});
 return (project().documents||[]).map(d=>{
  if(!d.body?.includes('data-quick-ref'))return '';
  const m=[stFirst,...stModules()].find(m=>m.id===(d.notebook||d.page));
  if(!m)return '';
  const t=document.createElement('template');t.innerHTML=d.body;
  if(!Array.from(t.content.querySelectorAll('[data-quick-ref]')).some(el=>el.dataset.quickRef===key))return '';
  return '<button type="button" class="text-button quick-source" data-source-page="'+e(d.page)+'" data-source-module="'+e(m.id)+'">'+icon('document')+e(d.noteTitle||m.title)+'</button>';
 }).join('');
}
function insertReference(source,row){
 const {editor,range}=source;
 if(!editor.isConnected||!editor.contains(range.endContainer))return;
 range.collapse(false);
 editor.focus();
 const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
 document.execCommand('insertHTML',false,' '+referenceMarkup(refKey(row),'@'+row.title)+'&nbsp;');
 editor.querySelectorAll('.quick-ref').forEach(n=>n.contentEditable='false');
 stQueue(editor);
}
function paperSelection(editor){
 const s=getSelection();
 if(!editor||!s.rangeCount||!editor.contains(s.anchorNode)||!editor.contains(s.focusNode))return;
 return {editor,range:s.getRangeAt(0).cloneRange(),text:s.toString().trim()};
}
document.addEventListener('keydown',ev=>{
 const ref=ev.target.closest('.quick-ref');
 if(ref&&ev.key==='Enter'){ev.preventDefault();ref.click()}
});
document.addEventListener('beforeinput',ev=>{
 if(ev.data!=='@'||ev.inputType!=='insertText'||ev.isComposing||document.querySelector('#st-popup[open]'))return;
 const field=ev.target;
 if(field.matches('.item-description textarea,.item-chat-reply-form textarea')){
  const offset=field.selectionStart;
  if(offset!==field.selectionEnd||/\S/.test(field.value[offset-1]||''))return;
  ev.preventDefault();commandSearch({field,offset});return;
 }
 if(!field.matches('.paper-text'))return;
 const source=paperSelection(ev.target);
 if(!source?.range.collapsed)return;
 const node=source.range.startContainer;
 if(node.nodeType===3&&/\S/.test(node.data[source.range.startOffset-1]||''))return;
 ev.preventDefault();commandSearch(source);
});
document.addEventListener('click',async ev=>{
 const backlink=ev.target.closest('[data-source-page]');
 if(backlink){
  if(dialog.querySelector('#item-form[data-dirty]')||dialog.querySelector('.item-chat-reply-form textarea')?.value.trim())return notify('Bitte zuerst die Änderungen am Item speichern.');
  const {sourceModule:module,sourcePage:page}=backlink.dataset;
  closeModal();
  if(!dialog.open)followEntry({pid:projectId,module,page});
  return;
 }
 const ref=ev.target.closest('.quick-ref');
 if(!ref)return;
 const row=searchableEntries().find(r=>refKey(r)===ref.dataset.quickRef);
 if(row&&dialog.open){
  if(dialog.querySelector('#item-form[data-dirty]')||dialog.querySelector('.item-chat-reply-form textarea')?.value.trim())return notify('Bitte zuerst die Änderungen am Item speichern.');
  closeModal();
 }
 if(row)followEntry(row);else notify('Verknüpfung nicht mehr verfügbar.');
});
document.addEventListener('selectionchange',()=>{
 const sel=getSelection(),editor=(sel.anchorNode?.nodeType===1?sel.anchorNode:sel.anchorNode?.parentElement)?.closest('.paper-text[contenteditable=true]');
 const source=paperSelection(editor);
 document.getElementById('meeting-actions')?.remove();
 if(!source?.text||document.querySelector('dialog[open]'))return;
 const bar=document.createElement('div');
 bar.id='meeting-actions';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Markierung verwenden');
 const agent=editor.closest('.paper-run')?.querySelector('[data-st=blockAgent]');
 const options=[...(canCreateProjectItem(current.data,project(),actor)?[['task','Aufgabe']]:[]),['risk','Risiko'],['decision','Entscheidung'],...(agent?[['agent','Agent']]:[])];
 bar.innerHTML=options.map(([op,title])=>'<button type="button" data-op="'+op+'">'+title+'</button>').join('');
 bar.onpointerdown=ev=>ev.preventDefault();
 bar.onclick=ev=>{
  const op=ev.target.dataset.op;
  if(!op)return;
  bar.remove();
  if(op==='agent')return agent.click();
  if(op==='decision'){
   source.range.collapse(true);sel.removeAllRanges();sel.addRange(source.range);
   document.execCommand('insertHTML',false,'<strong>Entscheidung</strong> – ');stQueue(editor);return;
  }
  capture(op,source.text,source);
 };
 document.body.append(bar);
 const rect=source.range.getBoundingClientRect();
 bar.style.left=Math.max(6,Math.min(innerWidth-bar.offsetWidth-6,rect.left))+'px';
 bar.style.top=Math.max(6,Math.min(innerHeight-bar.offsetHeight-6,rect.bottom+6))+'px';
});
for(const event of ['scroll','resize','pointerdown','keydown'])window.addEventListener(event,ev=>{
 if(!ev.target.closest?.('#meeting-actions'))document.getElementById('meeting-actions')?.remove();
},true);


function toggleQuiet(){
 const on=document.body.classList.toggle('quiet-work');
 const btn=app.querySelector('[data-quick=focus]');
 if(btn){
  const label=on?'Fokus beenden (Esc)':'Fokusmodus';
  btn.title=label;btn.setAttribute('aria-label',label);
  btn.setAttribute('aria-pressed',String(on));
 }
 window.dispatchEvent(new Event('resize'));
}
window.addEventListener('keydown',ev=>{
 if(ev.key!=='Escape'||!document.body.classList.contains('quiet-work')||document.querySelector('dialog[open],#nb-menu,#paper-actions,#canvas-item-picker')||canvasItemDraft||noteDraft||ev.target.closest('input,textarea,select,[contenteditable=true]'))return;
 ev.stopImmediatePropagation();toggleQuiet();
},true);
function dayTimes(today){
 if(demoPreview)return '';
 const open=(current.data.pendingTimes||[]).filter(r=>r.day===today);
 const booked=ledgerRows(null).filter(r=>r.day===today&&r.personId===actor&&!r.voidAt&&r.minutes);
 const total=rows=>durationText(rows.reduce((sum,r)=>sum+r.minutes,0));
 return '<h3>Heute erfasst</h3><button type="button" class="day-times" data-quick="times">'+icon('clock')+e(total([...booked,...open]))+(open.length?'<small>davon '+e(total(open))+' offen</small>':'')+icon('right')+'</button>';
}
function projectSignals(projects,personal=false){
 if(!companyCan(current.data,actor,'gridbot'))return '';
 const today=dashboardDayFormat.format(new Date());
 const rows=projects.filter(p=>!p.closedAt).flatMap(p=>healthChecks(p,today).flatMap(({item,reason,missing,delay,amount,limit})=>{
  if(personal&&!canControl(p)&&(!item||![item.assignee,item.responsible].includes(actor)))return [];
  const label=reason==='budget'?'Budget zu '+Math.round(amount/limit*100)+' % ausgeschöpft':
    ({blocked:'Blockiert',late:'Überfällig',delay:'Möglicher Verzug von '+delay+' Tagen',soon:'Bald fällig und noch offen'})[reason];
  const title=item?entityLink(item.title,{itemId:item.id,projectId:p.id}):projectLink(p.id);
  return ['<div>'+title+'<small>'+e([item&&p.title,label,missing&&'Zuständigkeit offen'].filter(Boolean).join(' / '))+'</small></div>'];
 }));
 if(!rows.length)return '';
 return '<details class="quick-signals"><summary>'+icon('spark')+' Projektcheck ('+rows.length+')</summary>'+
 rows.join('')+(project()&&!personal?'<button class="text-button" type="button" data-quick="check">Täglichen Bericht einrichten</button>':'')+'</details>';
}


function mayRename(){
 return !demoPreview&&!project().closedAt&&(actor==='lea'||charterItem()?.projectLead===actor);
}
app.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-rename]');if(!btn||!mayRename())return;
 const form=document.createElement('form'),pid=projectId;
 form.className='jp-rename';
 form.innerHTML='<input required aria-label="Projektname" name="title" maxlength="180" value="'+e(project().title)+'"><button aria-label="Speichern">'+icon('check')+'</button><button type="button" aria-label="Abbrechen">'+icon('closeX')+'</button>';
 btn.replaceWith(form);
 const cancel=()=>{form.replaceWith(btn);btn.focus()};
 form.lastElementChild.onclick=cancel;form.onkeydown=ev=>{if(ev.key==='Escape')cancel()};
 form.onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation();
  const title=form.elements.title.value.trim();if(!title)return;
  if(title===project().title)return cancel();
  form.inert=true;await stFlush();
  if(pid===projectId&&await stSend('renameProject',{title})&&pid===projectId)render();
  form.inert=false;
 };
 form.elements.title.select();
});
function offerMail(p,people){
 const recipients=current.data.people.filter(person=>people.some(n=>n.email===person.email));
 stPop('Zugang senden','<p>Einladungscode für '+e(p.title)+' per E-Mail verschicken?</p><div class="jp-recipients">'+recipients.map(person=>'<button type="button" data-send-invite="'+e(person.id)+'">'+e(person.email)+' senden</button>').join('')+'</div>');
 document.querySelectorAll('[data-send-invite]').forEach(btn=>btn.onclick=async()=>{
  btn.disabled=true;
  try{
   const res=await workspaceFetch('/api/local-invite',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({personId:btn.dataset.sendInvite,projectId:p.id,send:true})});
   if(!res.ok)throw Error();
   btn.textContent='Einladung verschickt';
  }catch{btn.disabled=false;notify('Versand fehlgeschlagen. Prüfe die Mailkonfiguration.')}
 });
}


function companyOf(chart){return chart?.company||current.data.company.name}
function companyTiles(){
 const data=current.data,charts=data.organizationCharts;
 const names=[...new Set([data.company.name,...data.people.map(p=>p.company),...charts.map(companyOf)].filter(Boolean))];
 const edit=companyCan(data,actor,'organizations');
 return '<main class="company-content jp-companies"><div class="jp-company-grid">'+names.map(company=>{
  const rows=charts.filter(c=>companyOf(c)===company);
  const n=data.people.filter(person=>(person.company||data.company.name)===company).length;
  return '<section><header>'+icon('org')+'<b>'+e(company)+'</b></header><small>'+n+' Personen / '+rows.length+' '+(rows.length===1?'Organigramm':'Organigramme')+'</small>'+
   rows.map(c=>b(e(c.title)+icon('right'),'org-select','data-id="'+e(c.id)+'"','jp-chart-link')).join('')+
   (edit?'<button data-chart-add="'+e(company)+'">'+icon('plus-lg')+' Organigramm</button>':'')+'</section>';
 }).join('')+(edit?'<button data-chart-add="">'+icon('plus-lg')+' Unternehmen mit Organigramm anlegen</button>':'')+'</div></main>';
}
function inlineChart(company){
 const root=app.querySelector('.jp-companies,.org-workspace');if(!root)return;
 const existing=root.querySelector('.jp-org-form');
 if(existing&&existing.elements.title.value.trim())return existing.elements.title.focus();
 existing?.remove();
 const f=document.createElement('form');f.className='jp-org-form jp-chart-form';
 f.innerHTML=(company?'<small>'+e(company)+'</small>':'<input name="company" required maxlength="160" placeholder="Unternehmen" aria-label="Unternehmen">')+
 '<input name="title" required maxlength="100" placeholder="Name des Organigramms" aria-label="Name des Organigramms"><button class="jp-primary">Anlegen</button><button type="button" aria-label="Abbrechen">'+icon('closeX')+'</button>';
 root.prepend(f);f.querySelector('input').focus();
 f.lastElementChild.onclick=()=>f.remove();
 f.onkeydown=ev=>{if(ev.key==='Escape')f.remove()};
 f.onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation();if(f.inert)return;
  const old=new Set(current.data.organizationCharts.map(c=>c.id));
  const owner=company||f.elements.company.value.trim();
  if(!owner||!f.elements.title.value.trim())return;
  f.inert=true;
  const ok=await update({action:'org_chart',title:f.elements.title.value,company:owner},current.revision,false);
  f.inert=false;if(!ok||!f.isConnected)return;
  const c=current.data.organizationCharts.find(c=>!old.has(c.id));
  activeOrgChart=c.id;if(!project())orgCompany=companyOf(c);
  showOrgCanvas();
 };
}
function typeOrg(viewport,kind='lead',position=null,initial=''){
 if(!viewport||demoPreview||!companyCan(current.data,actor,'organizations'))return;
 if(position)position={x:orgGridCoordinate(position.x),y:orgGridCoordinate(position.y)};
 const chart=current.data.organizationCharts.find(c=>c.id===viewport.dataset.chart);
 if(!chart)return;
 const root=viewport.closest('.org-board'),existing=root.querySelector('.jp-org-form');
 if(existing&&existing.elements.title.value.trim())return existing.elements.title.focus();
 existing?.remove();
 const cam=orgCamera(viewport),f=document.createElement('form');
 f.className='jp-org-form jp-org-entry';
 const parentRows=current.data.teams.filter(t=>chart.teamIds.includes(t.id)).map(t=>[t.id,t.name]);
 f.innerHTML='<div><input name="title" maxlength="100" required placeholder="Stelle oder Team eingeben" aria-label="Stelle oder Team" value="'+e(initial)+'"><button type="button" aria-label="Schließen">'+icon('closeX')+'</button></div>'+
 '<div><select aria-label="Kartentyp" name="kind">'+stOptions(Object.entries(orgTypes).map(([id,[label]])=>[id,label]),kind)+'</select>'+
 '<select aria-label="Person" name="person">'+stOptions([['','Person optional'],...current.data.people.map(p=>[p.id,p.name])],'')+'</select></div>'+
 (parentRows.length?'<select aria-label="Übergeordnete Stelle" name="parent">'+stOptions([['','Oberste Ebene'],...parentRows],'')+'</select>':'')+
 '<div><small>Enter für weitere Karte</small><button class="jp-primary">Anlegen</button></div>';
 root.append(f);
 const x=position?position.x*cam.zoom+cam.x:viewport.clientWidth/2-f.offsetWidth/2;
 const y=position?position.y*cam.zoom+cam.y:viewport.clientHeight/3-f.offsetHeight/2;
 f.style.left=Math.max(6,Math.min(x,viewport.clientWidth-f.offsetWidth-6))+'px';
 f.style.top=Math.max(6,Math.min(y,viewport.clientHeight-f.offsetHeight-8))+'px';
 const empty=viewport.querySelector('.jp-begin');if(empty)empty.hidden=true;
 const close=()=>{f.remove();if(empty)empty.hidden=false;viewport.focus()};
 f.querySelector('button').onclick=close;
 f.onkeydown=ev=>{if(ev.key==='Escape'){ev.stopPropagation();close()}};
 f.elements.title.focus();
 f.onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation();
  const {title,kind,person,parent}=Object.fromEntries(new FormData(f));
  if(f.inert||!title.trim())return;
  const next=!!f.nextCard;f.inert=true;
  const ok=await update({action:'org_team',chartId:chart.id,title,orgKind:kind,parentId:parent||null,
   leaderId:kind==='lead'?person:null,memberIds:kind!=='lead'&&person?[person]:[],position},current.revision,false);
  f.inert=false;if(!ok||!f.isConnected)return;
  render();
  if(next)typeOrg(orgViewport(),kind);
 };
 f.elements.title.onkeydown=ev=>{
  if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();f.nextCard=true;f.requestSubmit();f.nextCard=false}
 };
}
app.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-chart-add]');
 if(btn)inlineChart(btn.dataset.chartAdd);
 if(ev.target.closest('[data-companies]')){orgCompany='';activeOrgChart=null;render()}
 if(ev.target.closest('[data-begin-org]'))typeOrg(orgViewport());
});
app.addEventListener('dblclick',ev=>{
 const viewport=ev.target.closest('.org-viewport');
 if(!viewport||orgHand||orgPlacement||ev.target.closest('.org-card,.org-team-frame,button'))return;
 typeOrg(viewport,'lead',orgPoint(viewport,ev));
});
document.addEventListener('keydown',ev=>{
 if(ev.isComposing||ev.metaKey||ev.altKey||ev.ctrlKey||dialog.open||document.querySelector('dialog[open]')||ev.target.closest('input,textarea,select,button,[contenteditable=true]'))return;
 if(ev.key.length===1&&ev.key.trim()&&app.querySelector('.org-viewport')&&companyCan(current.data,actor,'organizations')){
  ev.preventDefault();typeOrg(orgViewport(),'lead',null,ev.key);
 }
});

