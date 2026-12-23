import {skillForecast} from './public/capacity.js';
import {berlinDateTime,calendarProposals,calendarTitleBody,needsTimeCheck,orgAnchoredResource,orgParent} from './public/planning.js';
import {isDeepStrictEqual} from 'node:util';
import {schedulePlan} from './public/schedule.js';
import {deliveryRole,deliveryRevision} from './public/project-data.js';
import {randomUUID} from 'node:crypto';
import {focusMs,focusTimer,timerElapsed,timerChoices,paperOrder,classicEntries,budgetSnapshot,canCreateProjectItem,budgetLead,budgetBase,competencyRate,estimateTotals,canReadProject, approvalSteps, approvalWorkflow, charterApprovalWorkflowId, charterListFields, charterNeedsReview, charterTextFields, companyCan, companyTags, entityTagIds, tagColors, companyRoleId, companyRoleRights, companyRoles, companyRights, companyViewRights, defaultApprovalWorkflows, definitionOfDoneTemplates, stakeholderTextFields, itemReviewFields, itemFlagOptions, releaseStatusOptions, workflowsFor} from './public/project-data.js';

export function requireInput(ok,status,message) {
  if(!ok)throw Object.assign(new Error(message),{status});
}

export function canPlan(data, actor) {
  return actor==='lea'||workflowsFor(data).some(workflow=>workflow.id==='finance-review'&&workflow.steps.some(step=>step.personId===actor));
}

export function responsibleParent(project,item) {
  return project.items.find(parent=>parent.type==='work_package'&&project.links.some(link=>link.type==='contains'&&link.source===parent.id&&link.target===item.id));
}

export function canAssign(project,item,actor) {
  return actor==='lea'||(item.type==='task'&&responsibleParent(project,item)?.responsible===actor);
}

function text(value,max) { return String(value??'').trim().slice(0,max); }
function person(data,id) { return data.people.some(person=>person.id===id); }
function day(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(value);
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
function amount(value) {
  if(value==='')return 0;
  requireInput((typeof value==='number'||typeof value==='string')&&Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=1e9,400,'Gib einen gültigen Kostenbetrag ein.');
  return Math.round(Number(value)*100)/100;
}

export function recordApproval(data,item,actor,decision,note='') {
  const approval=item.approval;
  const asset=data.assets.find(entry=>entry.id===approval.assetId);
  const stage=(approval.stageIndex||0)+1;
  const step=approvalSteps(data,item)[stage-1];
  approval.history??=[];
  approval.history.push({decision,note,by:actor,byName:data.people.find(person=>person.id===actor)?.name,
    at:new Date().toISOString(),version:approval.version||1,stage,stageLabel:step?.label,assetId:approval.assetId,
    assetTitle:asset?.title,assetVersion:asset?.version,workflowId:approvalWorkflow(item),subject:item.title,
    ...(item.type==='charter'?{scope:structuredClone(item.scope||[]),outOfScope:structuredClone(item.outOfScope||[]),requirements:structuredClone(item.requirements||[])}:{})});
}
export function restartApproval(data,item,actor,reason) {
  const approval=item.approval;
  approval.version=(approval.version||1)+1;
  approval.stageIndex=0;
  approval.decision='pending';
  item.status='review';
  if(item.type!=='charter')item.responsible=approvalSteps(data,item)[0]?.personId||item.responsible;
  recordApproval(data,item,actor,'review_requested',reason);
}
export function queueCharterApproval(data,item,actor,reason) {
  const prior=item.approval;
  if(!item.sponsorId&&!prior)return;
  item.approvalDraft=false;
  item.approval={workflowId:charterApprovalWorkflowId,decision:'pending',fileRequired:false,stageIndex:0,history:prior?.history||[],version:prior?(prior.version||1)+1:1};
  if(item.sponsorId)recordApproval(data,item,actor,'review_requested',reason||'Projektauftrag eingereicht.');
  item.status=item.sponsorId?'review':'todo';
}

export function applyCharterChanges(data,project,item,command,actor) {
  const values=command.charter||{};
  const changes={};
  if(Object.hasOwn(command,'scope'))changes.scope=String(command.scope??'').split('\n').map(line=>line.trim()).filter(Boolean);
  for(const [key] of charterListFields){
    if(!Object.hasOwn(values,key))continue;
    requireInput(Array.isArray(values[key])&&values[key].length<=120,400,'Ein Abschnitt kann bis zu 120 Einträge enthalten.');
    changes[key]=values[key].map(value=>text(value,600)).filter(Boolean);
  }
  for(const [key] of charterTextFields)if(Object.hasOwn(values,key))changes[key]=text(values[key],4000);
  for(const key of ['sponsorId','approverId']){
    if(!Object.hasOwn(values,key))continue;
    requireInput(!values[key]||person(data,values[key]),400,'Die gewählte Person wurde nicht gefunden.');
    changes[key]=values[key]||null;
  }
  if(Object.hasOwn(values,'approvedBudget'))changes.approvedBudget=values.approvedBudget===''?null:amount(values.approvedBudget);
  for(const key of ['startsOn','deadline']){
    if(!values[key])continue;
    requireInput(day(values[key]),400,'Gib ein gültiges Projektstart- und Zieldatum ein.');
    changes[key]=values[key];
  }
  const start=changes.startsOn||project.startsOn, end=changes.deadline||project.deadline;
  requireInput(!start||!end||start<=end,400,'Das Projektziel liegt vor dem Startdatum.');
  if(values.projectLead&&values.projectLead!==item.projectLead){
    requireInput(actor==='lea'&&person(data,values.projectLead),403,'Die Administration weist die Projektleitung zu.');
    changes.projectLead=values.projectLead;
    project.memberIds=[...new Set([...(project.memberIds||[]),values.projectLead])];
  }
  if(values.goalId){
    requireInput(project.items.some(entry=>entry.id===values.goalId&&['project_goal','product_goal'].includes(entry.type)&&!entry.archivedAt),400,'Das Projektziel fehlt.');
    changes.goalId=values.goalId;
  }
  const needsReview=charterNeedsReview(item,changes);
  requireInput(!needsReview||command.confirmScope===true,409,'Eine Änderung am Projektauftrag setzt alle weiteren Items auf Überprüfung.');
  const sponsorChanged=Object.hasOwn(changes,'sponsorId')&&changes.sponsorId!==(item.sponsorId||null);
  Object.assign(item,changes);
  if(needsReview||(!item.approvalDraft&&(sponsorChanged||(!item.approval&&item.sponsorId)))){
    queueCharterApproval(data,item,actor,needsReview?'Auftragsumfang geändert. Erneute Freigabe erforderlich.':sponsorChanged?'Sponsor geändert. Freigabe angefordert.':null);
  }
  if(changes.deadline)project.deadline=changes.deadline;
  if(changes.startsOn)project.startsOn=changes.startsOn;
  return needsReview;
}

export function editGoalCriteria(item,rows) {
  requireInput(['project_goal','product_goal','sprint_goal'].includes(item.type)&&Array.isArray(rows)&&rows.length<=50,400,'Ungültige Erfolgskriterien.');
  item.successCriteria=rows.map(row=>{
    const metric=text(row?.metric,240), raw=row?.target;
    requireInput(metric,400,'Gib für jedes Erfolgskriterium eine Messgröße an.');
    const metricData={metric,unit:text(row.unit,40)};
    if(raw!==''&&raw!=null){
      requireInput((typeof raw==='number'||typeof raw==='string')&&Number.isFinite(Number(raw)),400,'Gib einen gültigen Zielwert ein.');
      metricData.target=Number(raw);
    }
    for(const key of ['baseline','actual']){
      if(row[key]===''||row[key]==null)continue;
      requireInput(Number.isFinite(Number(row[key])),400,'Gib einen gültigen Messwert ein.');
      metricData[key]=Number(row[key]);
    }
    if(row.measuredOn){requireInput(day(row.measuredOn),400,'Ungültiger Messstichtag.');metricData.measuredOn=row.measuredOn;}
    if(row.source)metricData.source=text(row.source,500);
    return metricData;
  });
}

function readSteps(data,steps) {
  requireInput(Array.isArray(steps)&&steps.length>0&&steps.length<=12,400,'Gib mindestens eine Freigabeebene an.');
  return steps.map(step=>{
    const label=text(step?.label,80);
    requireInput(label&&person(data,step?.personId),400,'Jede Ebene braucht einen Namen und eine freigebende Person.');
    return {label,personId:step.personId};
  });
}

export function updateDependencies(project,item,ids) {
  requireInput(Array.isArray(ids)&&ids.every(id=>id!==item.id&&project.items.some(candidate=>candidate.id===id)),400,'Ungültige Abhängigkeit.');
  const locked=project.links.filter(link=>link.target===item.id&&link.type==='blocks'&&item.requiredApprovalIds?.includes(link.source));
  const links=project.links.filter(link=>link.target!==item.id||link.type!=='blocks');
  for(const source of new Set([...locked.map(link=>link.source),...ids])) links.push({source,target:item.id,type:'blocks'});
  const descendants=new Set([item.id]);
  let pending=[item.id];
  while(pending.length){
    const source=pending.pop();
    for(const link of links){
      if(link.type!=='blocks'||link.source!==source)continue;
      requireInput(link.target!==item.id,409,'Die Abhängigkeit würde einen Kreis erzeugen.');
      if(!descendants.has(link.target)){descendants.add(link.target);pending.push(link.target);}
    }
  }
  project.links=links;
}

export function editItemSchedule(item,command) {
  if(command.startsOn===undefined&&command.dueOn===undefined)return;
  const endField=item.type==='sprint'&&!item.dueOn?'endsOn':'dueOn';
  const start=command.startsOn??item.startsOn??'';
  const end=command.dueOn??item[endField]??'';
  requireInput(start===''||day(start),400,'Ungültiges Startdatum.');
  requireInput(end===''||day(end),400,'Ungültiges Soll-Datum.');
  requireInput(!start||!end||start<=end,400,'Das Startdatum muss vor oder am Soll-Datum liegen.');
  if(command.startsOn!==undefined){
    if(start)item.startsOn=start;
    else delete item.startsOn;
  }
  if(command.dueOn!==undefined){
    if(end)item[endField]=end;
    else delete item[endField];
  }
}

export function editItemFields(data,project,item,command,actor) {
  if(command.dependencies!==undefined){
    requireInput(canAssign(project,item,actor)||[item.assignee,item.responsible,item.projectLead].includes(actor),403,'Du darfst die Abhängigkeiten dieses Items nicht ändern.');
    updateDependencies(project,item,command.dependencies);
  }
  editItemSchedule(item,command);
  if(command.assignee!==undefined&&item.type!=='approval'){
    const key=['work_package','deliverable','milestone'].includes(item.type)?'responsible':'assignee';
    if(command.assignee!==(item[key]||'')){
      requireInput(canAssign(project,item,actor),403,'Nur die Projektleitung oder die Arbeitspaket-Verantwortlichen weisen Tasks zu.');
      requireInput(command.assignee===''||person(data,command.assignee),400,'Diese Person wurde nicht gefunden.');
      if(command.assignee)item[key]=command.assignee;
      else delete item[key];
      item.flags=(item.flags||[]).filter(flag=>flag!=='competency_mismatch');
    }
  }
}

export function assignCompanyTags(data,entry,ids) {
  if(ids===undefined)return;
  const allowed=new Set(companyTags(data).map(tag=>tag.id));
  requireInput(Array.isArray(ids)&&ids.length<=100&&ids.every(id=>allowed.has(id)),400,'Wähle gültige Tags aus dem Unternehmenskatalog.');
  entry.tagIds=[...new Set(ids)];
}

function resourceDetails(data,entry,command){
  const changes={};
  if(command.name!==undefined){
    const name=text(command.name,120);
    requireInput(name,400,'Gib einen Namen ein.');
    changes.name=name;
  }
  if(command.email!==undefined){
    const email=text(command.email,254).toLowerCase();
    requireInput(!email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),400,'Gib eine gültige E-Mail-Adresse ein.');
    const known=[...data.people,...(data.companySettings?.invitations||[])];
    requireInput(!email||!known.some(person=>person!==entry&&person.email?.toLowerCase()===email),409,'Diese E-Mail-Adresse ist bereits hinterlegt.');
    changes.email=email;
  }
  if(command.phone!==undefined)changes.phone=text(command.phone,80);
  for(const field of ['weeklyHours','plannedWeeklyHours']){
    if(command[field]===undefined)continue;
    const value=command[field];
    const hours=value===null||value===''?null:Number(value);
    requireInput(hours===null||(['number','string'].includes(typeof value)&&Number.isFinite(hours)&&hours>=0&&hours<=168&&Number.isInteger(4*hours)),400,
      'Gib Wochenstunden zwischen 0 und 168 in Viertelstunden an.');
    changes[field]=hours;
  }
  return changes;
}

export function applyOperations(data,project,item,command,actor) {
  const {action}=command;
  if(action?.startsWith('company_')){
    const section={company_resource_create:'organizations',company_resource:companyCan(data,actor,'organizations')?'organizations':'tags',company_tag:'tags',company_person_tags:'tags',company_invite:'users',company_user:'users',company_role_matrix:'permissions',company_billing:'billing',company_seats:'billing',company_details:'company'}[action];
    requireInput(section&&companyCan(data,actor,section),403,'Deine Rolle hat dafür keine Berechtigung.');
    const settings=data.companySettings??={};
    const validRole=id=>Object.hasOwn(companyRoles,id);
    const canManageRole=role=>role==='admin'?companyRoleId(data,actor)==='admin':
      Object.entries(companyRoleRights(data,role)).every(([right,level])=>companyCan(data,actor,right,level));
    const billing=settings.billing??={plan:'self_hosted',seats:0};
    const userRoles=settings.userRoles??={};
    settings.invitations??=[];
    billing.assigned??=[];
    if(action==='company_tag'){
      const tags=data.companyTags??=companyTags(data);
      const name=text(command.name,60);
      const existing=command.tagId?tags.find(tag=>tag.id===command.tagId):null;
      requireInput(!command.tagId||existing,404,'Tag fehlt.');
      const kind=existing?.kind||command.kind;
      requireInput(name&&['competency','responsibility'].includes(kind)&&tagColors.includes(command.color),400,'Gib einen Namen, eine Kategorie und eine Farbe für den Tag an.');
      requireInput(!tags.some(tag=>tag!==existing&&tag.kind===kind&&tag.name.toLocaleLowerCase('de')===name.toLocaleLowerCase('de')),409,'Ein Tag mit diesem Namen existiert bereits.');
      if(existing){
        // Materialize legacy associations before a renamed label stops matching them.
        for(const entry of [...data.people,...data.teams,...data.projects.flatMap(project=>project.items)]){
          const ids=entityTagIds(data,entry);
          if(ids.includes(existing.id))entry.tagIds=ids;
        }
        Object.assign(existing,{name,color:command.color});
      }else tags.push({id:randomUUID(),name,kind,color:command.color});
    }
    if(action==='company_resource_create'){
      const details=resourceDetails(data,null,command);
      requireInput(details.name&&details.email,400,'Gib einen Namen und eine gültige E-Mail-Adresse an.');
      data.people.push({id:randomUUID(),...details,company:text(command.company,160),competencies:[],online:false});
    }
    if(action==='company_resource'){
      const entry=data.people.find(person=>person.id===command.personId);
      requireInput(entry,404,'Person fehlt.');
      const details=resourceDetails(data,entry,command);
      requireInput(!Object.keys(details).length||companyCan(data,actor,'organizations'),403,'Deine Rolle darf Kontaktdaten und Kapazität nicht bearbeiten.');
      Object.assign(entry,details);
      const company=text(command.company,160);
      const known=[data.company.name,...data.people.map(person=>person.company)].filter(Boolean);
      entry.company=known.find(value=>value.toLocaleLowerCase('de')===company.toLocaleLowerCase('de'))||company;
      if(command.tagIds!==undefined){
        requireInput(companyCan(data,actor,'tags'),403,'Deine Rolle darf keine Tags zuweisen.');
        assignCompanyTags(data,entry,command.tagIds);
      }
    }
    if(action==='company_invite'){
      const email=text(command.email,254).toLowerCase();
      requireInput(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&validRole(command.role),400,'Gib eine gültige E-Mail-Adresse und eine Rolle an.');
      requireInput(![...data.people,...settings.invitations].some(entry=>entry.email?.toLowerCase()===email),409,'Diese E-Mail-Adresse ist bereits hinterlegt.');
      requireInput(command.role==='member'||(companyCan(data,actor,'permissions')&&canManageRole(command.role)),403,'Du darfst diese Rolle nicht zuweisen.');
      settings.invitations.push({id:randomUUID(),email,role:command.role,createdAt:new Date().toISOString()});
    }
    if(action==='company_user'){
      const invitation=settings.invitations.find(entry=>entry.id===command.userId);
      requireInput(invitation||person(data,command.userId),404,'Nutzer fehlt.');
      const invitationRole=invitation?.role??invitation?.profile??'member';
      const previousRole=invitation?(validRole(invitationRole)?invitationRole:'observer'):companyRoleId(data,command.userId);
      const role=command.role??previousRole;
      requireInput(validRole(role),400,'Wähle eine Rolle.');
      requireInput(role===previousRole||(
        command.userId!=='lea'&&companyCan(data,actor,'permissions')&&canManageRole(previousRole)&&canManageRole(role)
      ),403,'Du darfst diese Rolle nicht ändern.');
      if(invitation)invitation.role=role;
      else userRoles[command.userId]=role;
      const assigned=billing.assigned.filter(id=>id!==command.userId);
      if(command.licensed){
        requireInput(assigned.length<billing.seats,409,'Es sind keine freien Lizenzen verfügbar.');
        assigned.push(command.userId);
      }
      billing.assigned=assigned;
    }
    if(action==='company_role_matrix'){
      const roles=Object.keys(companyRoles).filter(role=>role!=='admin');
      requireInput(command.matrix&&Object.keys(command.matrix).length===roles.length,400,'Die Rollenmatrix ist unvollständig.');
      for(const role of roles){
        const next=command.matrix[role];
        requireInput(next&&typeof next==='object'&&!Array.isArray(next)&&Object.entries(next).every(([right,level])=>
          Object.hasOwn(companyRights,right)&&(level==='edit'||(level==='view'&&companyViewRights.includes(right)))),400,'Ungültige Berechtigungen.');
        const previous=companyRoleRights(data,role);
        for(const right of Object.keys(companyRights)){
          if(previous[right]===next[right])continue;
          requireInput([previous[right],next[right]].filter(Boolean).every(level=>companyCan(data,actor,right,level)),
            403,'Du darfst nur Rechte ändern, die deine Rolle selbst besitzt.');
        }
      }
      settings.roleRights=command.matrix;
      settings.gridbotRightsConfigured=true;
    }
    if(action==='company_billing'){
      requireInput(['self_hosted','hosted'].includes(command.plan),400,'Wähle eine Abonnementoption.');
      const paymentMethod=text(command.paymentMethod,24);
      requireInput(['','invoice','card'].includes(paymentMethod)&&/^\d{0,4}$/.test(command.cardLast4||''),400,'Speichere nur die Zahlungsart und optional die letzten vier Kartenziffern.');
      Object.assign(billing,Object.fromEntries(['recipient','street','zip','city','country','email'].map(key=>[key,text(command[key],160)])),{plan:command.plan,paymentMethod,cardLast4:paymentMethod==='card'?text(command.cardLast4,4):''});
    }
    if(action==='company_seats'){
      const count=Number(command.count);
      requireInput(billing.plan==='hosted'&&Number.isInteger(count)&&count>=1&&billing.seats+count<=10000,400,'Wähle ein Hosting-Abonnement und eine gültige Anzahl Lizenzen.');
      billing.seats+=count;
    }
    if(action==='company_details'){
      const name=text(command.name,150);
      const employees=command.employees===''?null:Number(command.employees);
      requireInput(name&&(employees===null||Number.isSafeInteger(employees)&&employees>=0),400,'Gib die Firmierung und eine gültige Mitarbeiterzahl an.');
      Object.assign(data.company,Object.fromEntries(['street','zip','city','country','industry'].map(key=>[key,text(command[key],160)])),{name,employees});
    }
    return true;
  }
  if(action==='costs'){
    requireInput(item&&item.type!=='budget',404,'Wähle ein kostenführendes Item.');
    requireInput(canPlan(data,actor)||[item.assignee,item.responsible].includes(actor),403,'Dieses Kostenfeld ist für dich gesperrt.');
    item.costs??={};
    if(command.target!==undefined){
      requireInput(canPlan(data,actor),403,'Sollkosten bearbeitet die Projektleitung oder Finance.');
      item.costs.target=amount(command.target);
    }
    if(command.actual!==undefined)item.costs.actual=amount(command.actual);
    return true;
  }
  if(action==='budget_plan'){
    requireInput(!budgetBase(project),409,'Bitte eine neue Kalkulationsversion anlegen.');
    requireInput(['budget','charter'].includes(item?.type)&&canPlan(data,actor),403,'Den Planwert bearbeitet die Projektleitung oder Finance.');
    const planned=command.planned===''?null:amount(command.planned);
    if(item.type==='charter')item.plannedBudget=planned;
    else {
      item.financials??={currency:'EUR'};
      item.financials.planned=planned;
      const charter=project.items.find(candidate=>candidate.type==='charter');
      if(charter&&Object.hasOwn(charter,'plannedBudget'))charter.plannedBudget=planned;
    }
    return true;
  }
  if(action==='stakeholder_save'){
    requireInput(['stakeholders','charter'].includes(item?.type)&&(actor==='lea'||actor===item.projectLead),403,'Die Projektleitung bearbeitet die Stakeholdermap.');
    const {personId,stance,influence}=command;
    requireInput(['supportive','neutral','critical'].includes(stance)&&['low','medium','high'].includes(influence),400,'Haltung und Einfluss fehlen.');
    const profiles=item.stakeholderProfiles??={};
    const old=Object.hasOwn(profiles,personId)?profiles[personId]:{};
    const assigned=item.stakeholderIds?.includes(personId)||old.contactName;
    if(command.addContact){
      const contactName=text(command.addContact,120).trim();
      requireInput(/^contact-[a-zA-Z0-9-]{8,80}$/.test(personId)&&!person(data,personId)&&!assigned&&contactName,400,'Kontakt prüfen.');
      profiles[personId]={contactName,stance,influence};
    }else if(command.place){
      requireInput(assigned||person(data,personId),400,'Unbekannte Person.');
      if(!assigned)item.stakeholderIds=[...(item.stakeholderIds||[]),personId];
      profiles[personId]={...old,stance,influence};
    }else{
      requireInput(old.contactName||person(data,personId),400,'Wähle eine Person.');
      if(!old.contactName)item.stakeholderIds=[...new Set([...(item.stakeholderIds||[]),personId])];
      profiles[personId]={...old,stance,influence,...Object.fromEntries(stakeholderTextFields.map(([key])=>[key,text(command[key],4000)]))};
    }
    return true;
  }
  if(action==='calendar_save'){
    requireInput(project,404,'Projekt fehlt.');
    const body=text(calendarTitleBody(command.title),160);
    requireInput(body&&project.projectNumber,400,'Titel oder Projektnummer fehlt.');
    const title='['+project.projectNumber+'] '+body;
    const startsAt=text(command.startsAt,45);
    const endsAt=text(command.endsAt,45);
    const start=Date.parse(startsAt),end=Date.parse(endsAt);
    const attendeeIds=[...new Set(Array.isArray(command.attendeeIds)?command.attendeeIds:[])];
    requireInput(title&&Number.isFinite(start)&&Number.isFinite(end)&&end>start&&attendeeIds.every(id=>person(data,id)),400,'Gib einen Titel, einen gültigen Zeitraum und Teilnehmer an.');
    const frequency=command.frequency;
    requireInput(['none','weekly','monthly'].includes(frequency),400,'Ungültige Wiederholung.');
    requireInput(frequency==='none'||(day(command.until)&&command.until>=startsAt.slice(0,10)),400,'Gib ein gültiges Serienende an.');
    let event=command.eventId?data.calendar.find(event=>event.id===command.eventId&&event.projectId===project.id):null;
    requireInput(!command.eventId||event,404,'Der Termin wurde nicht gefunden.');
    requireInput(!event||actor==='lea'||actor===event.createdBy,403,'Nur die erstellende Person oder die Projektleitung kann den Termin ändern.');
    if(event&&data.bookings?.some(x=>x.calendarId===event.id&&!x.voidAt)){
      requireInput(Date.parse(event.startsAt)===start&&Date.parse(event.endsAt)===end&&event.frequency===frequency&&
        (frequency==='none'||event.until===command.until),409,'Für diesen Termin gibt es Zeitbuchungen. Bitte vor einer Verschiebung stornieren.');
    }
    if(!event){event={id:randomUUID(),projectId:project.id,createdBy:actor};data.calendar.push(event);}
    Object.assign(event,{title,startsAt,endsAt,attendeeIds,frequency,until:frequency==='none'?null:command.until,recurrence:frequency==='none'?null:'FREQ='+frequency.toUpperCase()});
    return true;
  }
  if(action==='org_chart'){
    requireInput(companyCan(data,actor,'organizations'),403,'Deine Rolle darf keine Organigramme bearbeiten.');
    const title=text(command.title,100);
    requireInput(title,400,'Gib einen Namen für das Organigramm ein.');
    const source=command.projectId?data.projects.find(p=>p.id===command.projectId):null;
    requireInput(!command.projectId||canReadProject(data,source,actor),403,'Kein Zugriff auf dieses Projekt.');
    const id=randomUUID();
    data.organizationCharts.push({id,title,teamIds:[],company:text(command.company,160)||data.company.name});
    if(source)(source.organizationChartIds??=[]).push(id);
    return true;
  }
  if(['org_team','org_move','org_layout','org_frame','org_resource_arrange','org_resource_remove'].includes(action)){
    requireInput(companyCan(data,actor,'organizations'),403,'Deine Rolle darf keine Organigramme bearbeiten.');
    const chart=data.organizationCharts.find(chart=>chart.id===command.chartId);
    requireInput(chart,404,'Organigramm fehlt.');
    if(action==='org_frame'){
      const frames=chart.frames??=[];
      const frame=frames.find(entry=>entry.id===command.frameId);
      requireInput(!command.frameId||frame,404,'Teamrahmen fehlt.');
      if(command.remove===true){
        requireInput(frame,404,'Teamrahmen fehlt.');
        chart.frames=frames.filter(entry=>entry!==frame);
        return true;
      }
      const {x,y,width,height}=command.box||{};
      const valid=value=>Number.isSafeInteger(value)&&Math.abs(value)<=1000000;
      const title=command.title===undefined?frame?.title:text(command.title,100);
      requireInput(title&&[x,y,width,height].every(valid)&&width>=80&&height>=60,400,'Gib einen Namen und eine gültige Rahmengröße an.');
      const points=command.points??[];
      requireInput(Array.isArray(points)&&points.length<=chart.teamIds.length&&
        points.every(point=>point&&chart.teamIds.includes(point.id)&&valid(point.x)&&valid(point.y))&&
        (!points.length||frame),400,'Der Rahmen enthält ungültige Kartenpositionen.');
      if(frame)Object.assign(frame,{x,y,width,height,title});
      else frames.push({id:randomUUID(),x,y,width,height,title});
      if(points.length){
        chart.positions??={};
        for(const point of points)chart.positions[point.id]={x:point.x,y:point.y};
      }
      return true;
    }
    if(action==='org_layout'){
      chart.positions={};
      return true;
    }
    const team=command.teamId?data.teams.find(team=>team.id===command.teamId&&chart.teamIds.includes(team.id)):null;
    requireInput(!command.teamId||team,404,'Karte fehlt.');
    const validPosition=point=>point&&[point.x,point.y].every(value=>Number.isSafeInteger(value)&&Math.abs(value)<=1000000);
    if(action==='org_resource_arrange'||action==='org_resource_remove'){
      requireInput(team?.orgKind==='resource',400,'Wähle eine Ressourcenkarte.');
      const belongs=entry=>chart.teamIds.includes(entry.id);
      if(action==='org_resource_remove'){
        const children=data.teams.filter(entry=>belongs(entry)&&orgParent(chart,entry)===team.id);
        chart.parents??={};
        for(const child of children)chart.parents[child.id]=null;
        chart.teamIds=chart.teamIds.filter(id=>id!==team.id);
        for(const key of ['parents','positions','members','leaders'])if(chart[key])delete chart[key][team.id];
        return true;
      }
      const parent=data.teams.find(entry=>entry.id===command.parentId&&belongs(entry)&&(entry.orgKind||'lead')==='lead');
      requireInput(parent,400,'Wähle eine Leitungsstelle im Organigramm.');
      const seen=new Set([team.id]);
      for(let node=parent;node;node=data.teams.find(entry=>entry.id===orgParent(chart,node)&&belongs(entry))){
        requireInput(!seen.has(node.id),409,'Die Hierarchie würde einen Kreis erzeugen.');
        seen.add(node.id);
      }
      const target=command.targetId&&data.teams.find(entry=>entry.id===command.targetId&&entry!==team&&
        entry.orgKind==='resource'&&belongs(entry)&&orgParent(chart,entry)===parent.id);
      requireInput(!command.targetId||target&&['before','after'].includes(command.placement),400,'Wähle eine gültige Kartenposition.');
      chart.parents??={};
      chart.parents[team.id]=parent.id;
      const order=chart.teamIds.filter(id=>id!==team.id);
      if(target)order.splice(order.indexOf(target.id)+(command.placement==='after'?1:0),0,team.id);
      else order.push(team.id);
      chart.teamIds=order;
      return true;
    }
    if(action==='org_move'){
      requireInput(team&&validPosition(command),400,'Ungültige Kartenposition.');
      requireInput(!orgAnchoredResource(chart,team,data.teams),409,'Diese Ressource ist an ihrer Führungskraft verankert.');
      chart.positions??={};
      chart.positions[team.id]={x:command.x,y:command.y};
      return true;
    }
    const title=text(command.title,100), id=team?.id||randomUUID(), parentId=command.parentId||null;
    const orgKind=command.orgKind||team?.orgKind||'lead';
    requireInput(['resource','lead','staff'].includes(orgKind),400,'Wähle einen Kartentyp.');
    const leader=orgKind==='lead'?command.leaderId||null:null;
    requireInput(!leader||person(data,leader),400,'Unbekannte Führungskraft.');
    requireInput(title&&(!parentId||chart.teamIds.includes(parentId))&&parentId!==id,400,'Gib einen Namen und eine gültige Zuordnung an.');
    const visited=new Set([id]);
    for(let cursor=parentId;cursor&&chart.teamIds.includes(cursor);){
      requireInput(!visited.has(cursor),409,'Die Hierarchie würde einen Kreis erzeugen.');
      visited.add(cursor);
      cursor=Object.hasOwn(chart.parents||{},cursor)?chart.parents[cursor]:data.teams.find(entry=>entry.id===cursor)?.parentId;
    }
    const memberIds=[...new Set(Array.isArray(command.memberIds)?command.memberIds:[])];
    requireInput(memberIds.every(id=>person(data,id)),400,'Die ausgewählten Personen sind ungültig.');
    requireInput(!command.position||validPosition(command.position),400,'Ungültige Kartenposition.');
    const entry=team||{id};
    Object.assign(entry,{name:title,orgKind});
    assignCompanyTags(data,entry,command.tagIds);
    if(!team){data.teams.push(entry);chart.teamIds.push(id);}
    chart.parents??={};
    chart.parents[id]=parentId;
    chart.members??={};
    chart.members[id]=memberIds;
    chart.leaders??={};
    chart.leaders[id]=leader;
    if(command.position){
      chart.positions??={};
      chart.positions[id]=command.position;
    }
    return true;
  }
  if(action==='done_template_save'){
    requireInput(companyCan(data,actor,'workflows'),403,'Deine Rolle darf keine Definition of Done verwalten.');
    const name=text(command.name,100);
    const criteria=String(command.criteria||'').split(/\r?\n/).map(line=>text(line,220)).filter(Boolean);
    requireInput(name&&criteria.length&&criteria.length<=50,400,'Gib einen Namen und 1 bis 50 Prüfpunkte ein.');
    const templates=data.doneTemplates??=structuredClone(definitionOfDoneTemplates(data));
    const template=templates.find(entry=>entry.id===command.templateId);
    requireInput(!command.templateId||template,404,'Vorlage fehlt.');
    if(!template)templates.push({id:randomUUID(),name,criteria,version:1});
    else if(name!==template.name||JSON.stringify(criteria)!==JSON.stringify(template.criteria)){
      Object.assign(template,{name,criteria,version:template.version+1});
    }
    return true;
  }
  if(action==='approval_template'){
    requireInput(actor==='lea',403,'Freigabe-Workflows verwaltet die Projektleitung.');
    const title=text(command.title,100);
    requireInput(title,400,'Gib einen Workflow-Namen ein.');
    const steps=readSteps(data,command.steps);
    data.approvalWorkflows??=structuredClone(defaultApprovalWorkflows);
    const existing=data.approvalWorkflows.find(workflow=>workflow.id===command.workflowId);
    requireInput(!command.workflowId||existing,404,'Freigabe-Workflow fehlt.');
    if(existing)Object.assign(existing,{title,steps});
    else data.approvalWorkflows.push({id:randomUUID(),title,steps});
    return true;
  }
  if(action==='approval_config'||action==='work_package_approval_add'){
    requireInput(project&&item&&actor==='lea',403,'Freigaben konfiguriert die Projektleitung.');
    requireInput(item.type!=='charter',400,'Der Sponsor des Projektauftrags ist für diese Freigabe zuständig.');
    const workflow=workflowsFor(data).find(workflow=>workflow.id===command.workflowId);
    requireInput(workflow,400,'Wähle einen Freigabe-Workflow.');
    const steps=command.steps?readSteps(data,command.steps):null;
    const asset=command.assetId;
    requireInput(!asset||data.assets.some(assetEntry=>assetEntry.id===asset&&assetEntry.projectId===project.id),400,'Die Datei gehört nicht zu diesem Projekt.');
    const parallel=command.action==='work_package_approval_add';
    let target=item;
    if(parallel){
      requireInput(item.type==='work_package',400,'Wähle ein Arbeitspaket.');
      target=project.items.find(candidate=>candidate.id===command.deliverableId&&candidate.type==='deliverable');
      requireInput(target,400,'Wähle den Liefergegenstand für diese Pflichtfreigabe.');
      const reached=new Set([target.id]);
      for(const source of reached){
        for(const link of project.links){
          if(link.type==='blocks'&&link.source===source)reached.add(link.target);
        }
      }
      requireInput(!reached.has(item.id),409,'Der Liefergegenstand blockiert dieses Arbeitspaket bereits. Die Freigabe würde einen Kreis erzeugen.');
    }
    let gate=parallel?null:item.type==='approval'?item:project.items.find(candidate=>candidate.type==='approval'&&candidate.gatedItemId===item.id);
    if(!gate){
      gate={id:randomUUID(),type:'approval',title:parallel?workflow.title+': '+target.title:'Freigabe: '+item.title,status:'todo',gatedItemId:target.id};
      gate.title=gate.title.slice(0,180);
      if(parallel)project.links.push({source:item.id,target:gate.id,type:'blocks'});
      project.items.push(gate);
      project.links.push({source:gate.id,target:target.id,type:'blocks'});
      target.requiredApprovalIds=[...new Set([...(target.requiredApprovalIds||[]),gate.id])];
    }
    const old=gate.approval;
    const effective=steps||workflow.steps;
    const changed=!old||old.decision==='changes_requested'||approvalWorkflow(gate)!==workflow.id||
      JSON.stringify(approvalSteps(data,gate).map(step=>[step.label,step.personId]))!==JSON.stringify(effective.map(step=>[step.label,step.personId]))||
      Boolean(old.fileRequired)!==Boolean(command.fileRequired)||(old.assetId||'')!==(asset||'');
    gate.approval={...old,workflowId:workflow.id,steps:structuredClone(effective),customSteps:Boolean(steps),version:old?(old.version||1)+Number(changed):1,fileRequired:Boolean(command.fileRequired),assetId:asset||null,
      decision:changed?'pending':old.decision,stageIndex:changed?0:old.stageIndex||0,history:old?.history||[]};
    gate.responsible=effective[gate.approval.stageIndex]?.personId||effective.at(-1).personId;
    if(changed){
      recordApproval(data,gate,actor,'review_requested',old?'Neue Freigabeversion eingereicht.':'Freigabe eingereicht.');
      gate.status='todo';
      if(target!==gate&&target.status==='done')target.status='review';
      for(const dependent of project.items.filter(candidate=>candidate.id!==gate.id&&candidate.requiredApprovalIds?.includes(gate.id)&&candidate.status==='done'))dependent.status='review';
    }
    return true;
  }
  return false;
}

export function editReviewFields(data,project,item,fields) {
  requireInput(fields&&typeof fields==='object'&&!Array.isArray(fields),400,'Ungültige Item-Felder.');
  const schema=itemReviewFields[item.type]||[];
  requireInput(Object.keys(fields).every(key=>schema.some(([name])=>name===key)),400,'Unbekanntes Feld für diesen Item-Typ.');
  for(const [key,label,kind,types] of schema){
    if(!Object.hasOwn(fields,key))continue;
    const value=fields[key];
    let prepared=value;
    if(['short','long'].includes(kind))prepared=text(value,kind==='short'?240:10000);
    if(kind==='date')requireInput(value===''||day(value),400,'Ungültiges Datum: '+label);
    if(kind==='url'){
      prepared=text(value,2048);
      requireInput(!prepared||URL.canParse(prepared)&&['http:','https:'].includes(new URL(prepared).protocol),400,'Gib eine gültige Webadresse ein: '+label);
    }
    if(kind==='number'){
      prepared=value===''?null:Number(value);
      requireInput(prepared===null||Number.isFinite(prepared)&&prepared>=0,400,'Gib eine nicht negative Zahl ein: '+label);
    }
    if(kind==='bool')requireInput(typeof value==='boolean',400,'Ungültige Auswahl: '+label);
    if(kind==='person')requireInput(!value||person(data,value),400,'Person nicht gefunden: '+label);
    if(kind==='team')requireInput(!value||data.teams.some(team=>team.id===value),400,'Team nicht gefunden: '+label);
    if(kind==='asset')requireInput(!value||data.assets.some(asset=>asset.projectId===project.id&&asset.id===value),400,'Datei nicht gefunden: '+label);
    const validRef=id=>project.items.some(candidate=>candidate.id===id&&id!==item.id&&types.split(' ').includes(candidate.type));
    if(kind==='ref')requireInput(!value||validRef(value),400,'Ungültige Item-Referenz: '+label);
    if(kind==='refs'||kind==='ordered'){
      requireInput(Array.isArray(value)&&value.length<=500&&value.every(validRef),400,'Ungültige Item-Liste: '+label);
      prepared=[...new Set(value)];
    }
    if(kind==='events'){
      requireInput(Array.isArray(value)&&value.every(id=>data.calendar.some(event=>event.id===id&&event.projectId===project.id)),400,'Ungültige Kalendereinträge.');
      prepared=[...new Set(value)];
    }
    if(kind==='checks'){
      requireInput(Array.isArray(value)&&value.length<=100&&value.every(point=>typeof point?.title==='string'&&point.title.trim()&&typeof point.done==='boolean'),400,'Prüfpunkte brauchen Text: '+label);
      prepared=value.map(point=>({title:text(point.title,220),done:point.done}));
    }
    if(kind==='list'){
      requireInput(Array.isArray(value)&&value.length<=100,400,'Ungültige Liste: '+label);
      prepared=value.map(entry=>text(entry,400)).filter(Boolean);
    }
    if(kind==='release')requireInput(!value||Object.hasOwn(releaseStatusOptions,value),400,'Ungültiger Release-Status.');
    if(kind==='flags'){
      requireInput(Array.isArray(value)&&value.every(flag=>Object.hasOwn(itemFlagOptions,flag)),400,'Ungültiges Flag.');
      item.flags=[...new Set([...(item.flags||[]).filter(flag=>!Object.hasOwn(itemFlagOptions,flag)),...value])];
      continue;
    }
    item[key]=prepared;
  }

}

// Business numbers never replace the immutable internal IDs used by links.
export function numberProjects(projects){
  let last=1000;
  for(const p of projects)if(/^GP-\d+$/.test(p.projectNumber))last=Math.max(last,Number(p.projectNumber.slice(3)));
  for(const p of projects)if(!p.projectNumber)p.projectNumber='GP-'+(++last);
}

const standardTypes=[
  ['labor','Personal','time'],['travel','Reisekosten','expense'],['supplier','Fremdleistungen','expense'],
  ['licenses','Lizenzen','expense'],['other','Sonstiges','expense']
].map(([id,title,kind])=>({id,title,kind}));
function cents(value){
  requireInput(typeof value==='string'&&/^\d{1,7}(\.\d{1,2})?$/.test(value),400,'Bitte einen gültigen Eurobetrag angeben.');
  return Math.round(Number(value)*100);
}
function price(entry,rate){
  entry.internalRate=rate.internal;
  entry.externalRate=rate.external;
  entry.cost=Math.round(rate.internal*entry.minutes/60);
  entry.revenue=entry.billable?Math.round(rate.external*entry.minutes/60):0;
}
export function book(data,p,cmd,actor){
  const finance=canPlan(data,actor);
  const check=requireInput;
  const types=data.costTypes??=structuredClone(standardTypes);
  const rates=data.hourlyRates??=[];
  const ledger=data.bookings??=[];
  const {action,personId,day}=cmd;
  const now=new Date().toISOString();
  check(canReadProject(data,p,actor),403,'Kein Projektzugriff.');
  if(action==='rate_save'){
    check(finance,403,'Nur Finance und Projektleitung dürfen Sätze ändern.');
    check(data.people.some(u=>u.id===personId),400,'Person fehlt.');
    const rate={personId,internal:cents(cmd.internal),external:cents(cmd.external),by:actor,at:now};
    data.hourlyRates=[...rates.filter(r=>r.personId!==personId),rate];
    return;
  }
  if(action==='cost_type'){
    check(finance,403,'Keine Berechtigung für Kostenarten.');
    const title=String(cmd.title||'').trim();
    check(['time','expense'].includes(cmd.kind)&&title&&title.length<=60&&!types.some(t=>t.title.toLowerCase()===title.toLowerCase()),400,'Bitte eine eindeutige Kostenart angeben.');
    types.push({id:randomUUID(),title,kind:cmd.kind});
    return;
  }
  check(!p.closedAt,409,'Das Projekt ist abgeschlossen.');
  if(action==='booking_void'||action==='booking_price'){
    const entry=ledger.find(x=>x.id===cmd.entryId&&x.projectId===p.id);
    check(entry&&!entry.voidAt,409,'Buchung nicht verfügbar.');
    if(action==='booking_void'){
      check(finance||entry.personId===actor&&entry.minutes>0,403,'Keine Berechtigung zum Stornieren.');
      entry.voidAt=now;entry.voidBy=actor;
    }else{
      check(finance&&entry.minutes&&entry.cost==null,403,'Bewertung nicht möglich.');
      const rate=rates.find(r=>r.personId===entry.personId);
      check(rate,400,'Bitte zuerst die Stundensätze hinterlegen.');
      price(entry,rate);
      entry.pricedBy=actor;entry.pricedAt=now;
    }
    return;
  }
  check(action==='booking_add',400,'Unbekannte Buchungsart.');
  const type=types.find(t=>t.id===cmd.costTypeId);
  check(type&&typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>='1900-01-01'&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day,400,'Datum oder Kostenart ungültig.');
  const item=p.items.find(i=>i.id===cmd.itemId&&!i.archivedAt&&i.type!=='budget');
  check(!cmd.itemId||item,400,'Item nicht verfügbar.');
  const note=String(cmd.note||'').trim();
  check(note.length<=500,400,'Bitte maximal 500 Zeichen verwenden.');
  const entry={id:randomUUID(),projectId:p.id,itemId:item?.id||null,day,personId:actor,minutes:0,costTypeId:type.id,note,at:now,source:'manual'};
  if(cmd.calendarId){
    check(type.id==='labor'&&!item&&!cmd.billable,400,'Kalenderzeit wird intern auf das Projekt gebucht.');
    const proposal=calendarProposals(data,p.id,actor,day).find(x=>x.calendarId===cmd.calendarId);
    check(proposal&&proposal.minutes===cmd.minutes,409,'Termin nicht verfügbar oder Zeit bereits gebucht. Bitte aktualisieren.');
    Object.assign(entry,{source:'calendar',calendarId:proposal.calendarId,segments:proposal.segments,note:proposal.title});
  }
  if(type.kind==='time'){
    check(!needsTimeCheck(data,actor,day,Boolean(cmd.calendarId))||cmd.confirmSeparate===true,409,'Bitte prüfen, ob diese Zeit bereits enthalten ist.');
    check(!item||['task','work_package'].includes(item.type),400,'Zeit nur auf Aufgaben, Arbeitspakete oder direkt aufs Projekt buchen.');
    const minutes=cmd.minutes;
    const used=ledger.filter(x=>x.personId===actor&&x.day===day&&!x.voidAt).reduce((sum,x)=>sum+x.minutes,0);
    check(Number.isInteger(minutes)&&minutes>0&&minutes+used<=1440,400,'Maximal 24 Stunden pro Tag über alle Projekte.');
    entry.minutes=minutes;
    entry.billable=cmd.billable===true;
    const rate=rates.find(r=>r.personId===actor);
    if(rate)price(entry,rate);
  }else{
    check(finance,403,'Nur Finance und Projektleitung dürfen Sachkosten buchen.');
    entry.cost=cents(cmd.amount);
    check(entry.cost>0&&note,400,'Betrag und Beschreibung sind erforderlich.');
  }
  ledger.push(entry);
}

function addBookedMinutes(items,entries){
  const minutes=new Map();
  for(const x of entries)if(x.itemId&&x.minutes)minutes.set(x.itemId,(minutes.get(x.itemId)||0)+x.minutes);
  for(const item of items)if(minutes.has(item.id)){
    item.actualMinutes=(item.actualMinutes||0)+minutes.get(item.id);
  }
}

// Only project totals, never private hourly rates, are visible outside Finance.
export function projectBookings(data,actor){
  const finance=canPlan(data,actor);
  data.costTypes??=structuredClone(standardTypes);
  const rows=data.bookings||[];
  for(const p of data.projects){
    const entries=rows.filter(x=>x.projectId===p.id&&!x.voidAt);
    p.bookedCents=entries.reduce((sum,x)=>sum+(x.cost??0),0);
    p.unpricedMinutes=entries.reduce((sum,x)=>sum+(x.cost==null?x.minutes:0),0);
    for(const part of p.parts||[]){
      const ids=new Set(p.items.filter(i=>i.subprojectId===part.id).map(i=>i.id));
      const scoped=entries.filter(x=>ids.has(x.itemId));
      part.bookedCents=scoped.reduce((sum,x)=>sum+(x.cost??0),0);
      part.unpricedMinutes=scoped.reduce((sum,x)=>sum+(x.cost==null?x.minutes:0),0);
    }
    addBookedMinutes(p.items,entries);
  }
  const visible=new Set(data.projects.map(p=>p.id));
  data.bookings=rows.filter(x=>visible.has(x.projectId)&&(finance||x.personId===actor)).map(x=>{
    if(finance)return x;
    const {internalRate,externalRate,cost,revenue,...own}=x;
    return own;
  });
  if(!finance)delete data.hourlyRates;
}


export function calculateBudget(data,command,actor){
  const {action,date}=command;
  const check=requireInput;
  const finance=canPlan(data,actor);
  const validDate=()=>check(day(date),400,'Ungültiger Stichtag.');
  const skill=id=>companyTags(data).find(t=>t.kind==='competency'&&t.id===id);
  if(action==='competency_rate'){
    check(finance,403,'Nur Finance darf Stundensätze pflegen.');
    validDate();
    check(skill(command.skill),400,'Kompetenz fehlt.');
    const rates=data.competencyRates??=[];
    const rate={id:command.skill,date,internal:cents(command.internal),external:cents(command.external)};
    const old=rates.find(r=>r.id===rate.id&&r.date===date);
    if(old)Object.assign(old,rate);
    else rates.push(rate);
    return;
  }
  if(action==='budget_policy'){
    check(finance,403,'Keine Berechtigung für Freigaberegeln.');
    check(command.flow===''||workflowsFor(data).some(w=>w.id===command.flow&&w.steps.length),400,'Workflow fehlt.');
    data.budgetFlow=command.flow;
    return;
  }
  const p=data.projects.find(p=>p.id===command.projectId);
  check(canReadProject(data,p,actor),403,'Kein Projektzugriff.');
  check(!p.closedAt,409,'Projekt abgeschlossen.');
  const versions=p.calculations??=[];
  const last=versions.at(-1),base=budgetBase(p);
  const now=new Date().toISOString();
  check(command.number===(last?.number||0),409,'Die Version hat sich geändert. Bitte neu laden.');
  if(action==='calc_decide'){
    const step=last?.steps?.[last.decisions.length];
    check(last?.status==='pending'&&step?.personId===actor,403,'Du bist für diesen Schritt nicht zuständig.');
    const reason=text(command.reason,1000);
    check(command.decision==='approve'||(command.decision==='reject'&&reason),400,'Bitte Ablehnung begründen.');
    last.decisions.push({...step,at:now,decision:command.decision,reason});
    if(command.decision==='reject')last.status='rejected';
    else if(last.steps.length===last.decisions.length){
      if(base)base.status='replaced';
      last.status='approved';
      last.approvedAt=now;
    }
    return;
  }
  const lead=budgetLead(p);
  check(finance||actor===lead,403,'Nur Projektleitung und Finance dürfen kalkulieren.');
  if(action==='calc_submit'){
    check(last?.status==='draft',409,'Kein offener Entwurf.');
    const flow=data.budgetFlow&&workflowsFor(data).find(w=>w.id===data.budgetFlow);
    check(!data.budgetFlow||flow?.steps.length,409,'Bitte Freigaberegel in den Einstellungen prüfen.');
    const steps=[{label:'Projektleitung',personId:lead},...(flow?.steps||[])];
    check(steps.every(s=>canReadProject(data,p,s.personId)),409,'Projektleitung und alle Prüfer benötigen Projektzugriff.');
    Object.assign(last,{status:'pending',steps:structuredClone(steps),submittedAt:now,submittedBy:actor});
    return;
  }
  check(action==='calc_save'&&last?.status!=='pending',409,'Eine Version wird bereits geprüft.');
  const editing=last?.status==='draft';
  const number=editing?last.number:versions.length+1;
  const comment=typeof command.comment==='string'?text(command.comment,2000):'';
  check(number===1||comment,400,'Bitte begründe die Änderung.');
  validDate();
  const mode=command.mode;
  check(['internal','hourly','fixed'].includes(mode),400,'Projektart fehlt.');
  const reserve=cents(command.reserve),fixed=mode==='fixed'?cents(command.fixed):0;
  check(reserve<=10000,400,'Reserve darf höchstens 100 % betragen.');
  check(Array.isArray(command.lines)&&command.lines.length&&command.lines.length<=500,400,'Bitte 1 bis 500 Positionen erfassen.');
  const lines=command.lines.map(l=>{
    const quantity=cents(l.quantity);
    check(quantity>=10&&quantity<=10000000&&quantity%10===0,400,'Stunden und Mengen müssen zwischen 0,1 und 100.000 liegen und dürfen eine Nachkommastelle haben.');
    if(l.kind==='skill'){
      const tag=skill(l.id),rate=competencyRate(data,l.id,date);
      check(tag&&rate,400,'Für diese Kompetenz fehlt ein gültiger Stundensatz.');
      return {kind:l.kind,id:tag.id,title:tag.name,quantity,cost:rate.internal,sale:mode==='hourly'?rate.external:0,rateDate:rate.date};
    }
    const type=(data.costTypes||standardTypes).find(t=>t.kind==='expense'&&t.id===l.id);
    const title=text(l.title,200);
    check(l.kind==='expense'&&title&&type,400,'Kostenart und Beschreibung sind erforderlich.');
    return {kind:l.kind,id:type.id,category:type.title,title,quantity,cost:cents(l.cost),sale:mode==='hourly'?cents(l.sale):0};
  });
  const totals=estimateTotals(lines,mode,reserve,fixed);
  const version={number,base:base?.number||null,status:'draft',mode,date,lines,reserve,fixed,comment,totals,
    author:actor,updatedAt:now,decisions:[]};
  if(editing)versions[versions.length-1]=version;
  else versions.push(version);
}

export function projectCalculations(data,actor){
  const finance=canPlan(data,actor);
  const leads=data.projects.some(p=>budgetLead(p)===actor);
  if(!finance&&!leads)delete data.competencyRates;
  for(const p of data.projects){
    if(budgetLead(p)!==actor)delete p.budgetWarnings;
    else if(p.budgetWarnings)p.budgetWarnings=p.budgetWarnings.filter(w=>w.lead===actor);
    if(finance||budgetLead(p)===actor)continue;
    p.calculations=p.calculations?.map(v=>v.steps?.some(s=>s.personId===actor)?v:
      {
        number:v.number,status:v.status,totals:{total:v.totals.total},
        skillLimits:v.status==='approved'?v.lines.filter(l=>l.kind==='skill').map(({kind,id,title,quantity})=>({kind,id,title,quantity})):undefined
      });
  }
}

// Evaluate on a projection so booked minutes are never written back to items.
export function syncBudgetWarnings(data,at=new Date().toISOString()){
  const changed=[];
  const candidates=data.projects.filter(p=>budgetBase(p)||p.budgetWarnings?.some(w=>!w.closedAt));
  if(!candidates.length)return changed;
  for(const p of candidates){
    const lead=budgetLead(p);
    const items=p.items.map(item=>({...item}));
    addBookedMinutes(items,(data.bookings||[]).filter(x=>x.projectId===p.id&&!x.voidAt));
    const report=lead&&!p.closedAt?skillForecast(data,{...p,items}):null;
    const pending=new Map((report?.rows||[]).filter(r=>r.delta>0).map(r=>[r.id,r]));
    let dirty=false;
    const refresh=(w,r)=>{
      for(const key of ['limit','forecast','extra','title']){
        if(w[key]!==r[key]){w[key]=r[key];dirty=true;}
      }
    };
    for(const w of p.budgetWarnings||[]){
      if(w.closedAt)continue;
      const row=pending.get(w.skill);
      if(!row||w.lead!==lead||w.version!==report.version){
        w.closedAt=at;dirty=true;
      }else{
        refresh(w,row);
        pending.delete(w.skill);
      }
    }
    for(const [skill,row] of pending){
      const w={id:randomUUID(),skill,lead,version:report.version,at};
      refresh(w,row);
      (p.budgetWarnings??=[]).push(w);
    }
    if(dirty)changed.push(p);
  }
  return changed;
}

// Unassigned entries belong to the person until a single ledger booking replaces them.
export function pendingTime(data,cmd,actor){
  const entries=data.pendingTimes??=[];
  const old=entries.find(x=>x.id===cmd.entryId&&x.personId===actor);
  const check=requireInput;
  check(old||(!cmd.entryId&&cmd.action==='time_save'),409,'Dieser Eintrag ist nicht mehr offen.');
  if(cmd.action==='time_discard'){entries.splice(entries.indexOf(old),1);return}
  const {minutes,note}=cmd;
  const date=old?.day??cmd.day;
  check(day(date)&&date>='1900-01-01',400,'Bitte das Datum prüfen.');
  check(Number.isInteger(minutes)&&minutes>0&&minutes<=1440,400,'Bitte 1 bis 1440 Minuten eingeben.');
  check(typeof note==='string'&&note.length<=500,400,'Maximal 500 Zeichen.');
  if(cmd.action==='time_assign'){
    const project=data.projects.find(p=>p.id===cmd.projectId);
    check(project&&canReadProject(data,project,actor)&&timerChoices(project,actor).some(i=>i.id===cmd.itemId),403,'Dieses Item ist dir nicht mehr zugewiesen.');
    book(data,project,{action:'booking_add',itemId:cmd.itemId,day:date,minutes,costTypeId:'labor',note,confirmSeparate:cmd.confirmSeparate},actor);
    if(old.started)Object.assign(data.bookings.at(-1),{source:'timer',started:old.started,stopped:old.stopped});
    entries.splice(entries.indexOf(old),1);
    return;
  }
  check(cmd.action==='time_save',400,'Unbekannte Aktion.');
  if(old)Object.assign(old,{minutes,note:note.trim()});
  else entries.push({id:randomUUID(),personId:actor,day:date,minutes,note:note.trim(),at:new Date().toISOString()});
}

// One running or stopped draft per person across all projects. The ledger
// remains the only source of booked minutes and costs.
export function changeTimer(data,p,cmd,actor){
  const check=requireInput;
  const timers=data.workTimers??=[];
  const draft=timers.find(t=>t.personId===actor);
  const now=new Date().toISOString();
  const unassigned=cmd.projectId===null&&!p;
  check(unassigned||(p&&canReadProject(data,p,actor)),403,'Kein Projektzugriff.');
  const projectId=p?.id??null;
  if(cmd.action==='timer_start'){
    check(!p?.closedAt,409,'Das Projekt ist abgeschlossen.');
    check(!draft,409,'Bitte zuerst die aktuelle Zeit abschließen.');
    check(!unassigned||(!cmd.itemId&&!cmd.assignedOnly),400,'Projekt fehlt.');
    if(cmd.assignedOnly)check(timerChoices(p,actor).some(i=>i.id===cmd.itemId),400,'Dieses Item ist dir nicht mehr zugewiesen.');
    check(!cmd.itemId||p.items.some(i=>i.id===cmd.itemId&&!i.archivedAt&&['work_package','task'].includes(i.type)),400,'Arbeitspaket oder Aufgabe nicht verfügbar.');
    check(typeof cmd.note==='string'&&cmd.note.length<=500,400,'Maximal 500 Zeichen.');
    timers.push({id:randomUUID(),personId:actor,projectId,itemId:cmd.itemId||null,note:cmd.note.trim(),started:now,...(cmd.focus===true?{focusUntil:Date.parse(now)+focusMs}:{})});
    return;
  }
  check(draft&&draft.projectId===projectId&&draft.id===cmd.timerId,409,'Zeiterfassung wurde inzwischen geändert.');
  Object.assign(draft,focusTimer(draft,Date.parse(now)));
  if(['timer_stop','timer_pause','timer_resume'].includes(cmd.action)){
    check(!draft.stopped,409,'Zeit bereits gestoppt.');
    if(cmd.action==='timer_pause'){
      check(!draft.pausedAt,409,'Zeit bereits pausiert.');
      draft.pausedAt=now;
      return;
    }
    if(cmd.action==='timer_resume')check(draft.pausedAt&&!p?.closedAt,409,'Die Zeit kann nicht fortgesetzt werden.');
    if(draft.pausedAt){
      const gap=Math.max(0,Date.parse(now)-Date.parse(draft.pausedAt));
      draft.pausedMs=(draft.pausedMs||0)+gap;
      if(draft.focusUntil)draft.focusUntil=draft.restUntil?Date.parse(now)+focusMs:draft.focusUntil+gap;
      delete draft.restUntil;
      delete draft.pausedAt;
    }
    if(cmd.action==='timer_stop'){
      draft.stopped=now;
      delete draft.focusUntil;
      if(unassigned){
        (data.pendingTimes??=[]).push({id:draft.id,personId:actor,started:draft.started,stopped:now,at:now,
          day:berlinDateTime(draft.started).slice(0,10),minutes:Math.max(1,Math.round(timerElapsed(draft)/60000)),note:draft.note});
        timers.splice(timers.indexOf(draft),1);
      }
    }
    return;
  }
  if(cmd.action==='timer_book'){
    check(p&&draft.stopped&&!p.closedAt,409,'Bitte zuerst die Zeit stoppen und das Projekt prüfen.');
    book(data,p,{action:'booking_add',itemId:cmd.itemId,day:cmd.day,minutes:cmd.minutes,costTypeId:'labor',
      note:cmd.note,billable:cmd.billable,confirmSeparate:cmd.confirmSeparate},actor);
    Object.assign(data.bookings.at(-1),{source:'timer',started:draft.started,stopped:draft.stopped});
  }else check(cmd.action==='timer_cancel',400,'Unbekannte Aktion.');
  timers.splice(timers.indexOf(draft),1);
}

// Project workspace. Module identity, navigation and item ownership are independent.
const studioModules=new Set('Dashboard Canvas Kanban Liste Gantt Backlog artifacts resources org-builder finances files calendar workflows chat time notes requirements risks stakeholders summary'.split(' '));
export function studioChange(data,p,c,actor){
  const check=requireInput;
  const str=(s,max=120)=>{check(typeof s==='string'&&s.length<=max,400,'Ungültige Eingabe oder Text zu lang.');return s.trim()};
  const label=s=>{const t=str(s);check(t,400,'Name fehlt.');return t};
  const key=s=>{check(typeof s==='string'&&/^[a-zA-Z0-9_-]{1,90}$/.test(s),400,'Ungültige ID.');return s};
  const viewKeys=new Set(['native','properties','progress','open','mine','milestones','dates','people','costs','issues','needs','decisions']);
  const views=keys=>{
    check(Array.isArray(keys)&&keys.length<=viewKeys.size&&new Set(keys).size===keys.length&&keys.every(k=>viewKeys.has(k)),400,'Ungültige Sichten.');
    return [...keys];
  };
  const checkOrder=(order,next)=>{
    check(Array.isArray(order)&&order.length<=300&&order.length===new Set(order).size&&
          order.every(k=>typeof k==='string'&&(next.includes(k)||/^text:[a-z0-9]{0,40}$/.test(k)))&&
          next.every(k=>order.includes(k))&&order.at(-1)?.startsWith('text:'),400,'Ungültige Blockreihenfolge.');
  };
  const pageSeed=(doc,m)=>{
    const row={page:m.id,body:str(doc.body||'',45000)};
    if(doc.blockOrder){
      check(Array.isArray(doc.blockOrder)&&doc.blockOrder.every(k=>typeof k==='string'),400,'Ungültige Blockreihenfolge.');
      const keys=m.views??(m.type==='notes'?[]:['native']);
      const order=paperOrder(keys,doc.blockOrder);
      if(!order.at(-1)?.startsWith('text:'))order.push('text:b'+randomUUID().replaceAll('-',''));
      checkOrder(order,keys);
      row.blockOrder=order;
    }
    return row;
  };
  const layout=rows=>{
    check(Array.isArray(rows)&&rows.length<=250,400,'Ungültige Modulanzahl.');
    const ids=new Set();
    return rows.map(r=>{
      check((studioModules.has(r.type)||r.type==='group')&&r.id!=='charter'&&!ids.has(r.id),400,'Modul ungültig.');
      check(!p?.documents?.some(d=>d.notebook&&d.page===r.id),400,'Seiten-ID bereits vergeben.');
      ids.add(key(r.id));
      check(!r.folder||r.type!=='group'&&rows.some(x=>x.type==='group'&&x.id===r.folder),400,'Gruppe fehlt.');
      check(!r.scope||p?.parts?.some(a=>a.id===r.scope),400,'Teilprojekt fehlt.');
      return {id:r.id,type:r.type,title:label(r.title),folder:r.folder||'',scope:r.scope||'',...(r.views?{views:views(r.views)}:{})};
    });
  };
  if(c.op==='template'||c.op==='controller'){
    check(actor==='lea',403,'Nur die Administration kann Unternehmensvorlagen ändern.');
    if(c.op==='controller'){
      check(Number.isInteger(c.limit)&&c.limit>=1&&c.limit<=200,400,'Schwelle prüfen.');
      data.controllerLimit=c.limit;return;
    }
    const rows=data.moduleTemplates??=[];
    if(c.remove){data.moduleTemplates=rows.filter(t=>t.id!==c.remove);return}
    check(Array.isArray(c.modules)&&c.modules.some(m=>m?.type!=='group'),400,'Mindestens ein Modul auswählen.');
    const previous=c.id?rows.find(t=>t.id===c.id):null;
    check(!c.id||previous,404,'Vorlage nicht gefunden.');
    const modules=layout(c.modules.map(m=>({...m,scope:''})));
    const texts=modules.filter(m=>m.type!=='group'&&c.texts?.some(d=>d.page===m.id)).map(m=>pageSeed(c.texts.find(d=>d.page===m.id),m));
    if(c.planned!=null)check(Number.isFinite(c.planned)&&c.planned>=0&&canPlan(data,actor),400,'Planwert prüfen.');
    const template={id:previous?.id||randomUUID(),title:label(c.title),modules,texts,planned:c.planned??null};
    if(previous)rows[rows.indexOf(previous)]=template;
    else rows.push(template);
    return;
  }
  check(p&&canReadProject(data,p,actor),403,'Kein Projektzugriff.');
  const lead=actor==='lea'||p.items.some(i=>i.type==='charter'&&i.projectLead===actor);
  const edit=lead||canCreateProjectItem(data,p,actor);
  const item=p.items.find(i=>i.id===c.itemId&&!i.archivedAt);
  const part=id=>{check(!id||p.parts?.some(x=>x.id===id),400,'Teilprojekt fehlt.');return id||''};
  check(!p.closedAt,409,'Projekt abgeschlossen.');
  if(c.op==='comment'){
    check(item,404,'Item nicht gefunden.');
    check(lead||p.memberIds?.includes(actor)||edit,403,'Nur Projektmitglieder können kommentieren.');
    const body=str(c.body,3800);check(body,400,'Bitte gib einen Kommentar ein.');
    (item.comments??=[]).push({id:randomUUID(),actor,body,at:new Date().toISOString()});
    return;
  }
  if(c.op==='slack'){
    check(lead,403,'Nur die Projektleitung kann den Slack-Kanal zuordnen.');
    const channel=str(c.channel,40);
    check(!channel||/^[CG][A-Z0-9]{5,39}$/.test(channel),400,'Bitte die Slack-Kanal-ID oder den vollständigen Kanallink verwenden.');
    p.slackChannel=channel;return;
  }
  if(c.op==='partBudget'){
    check(canPlan(data,actor)&&c.scope,403,'Nur Finance kann den Teilprojektplan ändern.');
    const scope=part(c.scope);
    p.parts.find(x=>x.id===scope).planned=c.planned===''?null:amount(c.planned);
    return;
  }
  if(c.op==='confirmDelivery'||c.op==='applyDelivery'){
    const risk=item?.risks?.find(r=>r.id===c.riskId);
    check(risk&&!risk.resolved&&!risk.adoption,409,'Die Meldung ist nicht mehr offen.');
    const role=deliveryRole(p,item,risk,actor);
    const apply=c.op==='applyDelivery';
    check(apply?role==='lead':role==='reporter',403,'Du darfst diese Änderung nicht übernehmen.');
    check(day(c.date),400,'Prüfe das Lieferdatum.');
    const proposal=deliveryRevision(p,item,c.date);
    check(!proposal.error,400,proposal.error);
    const at=new Date().toISOString();
    if(!apply){
      risk.confirmed={by:actor,at,date:c.date};
      (risk.changes??=[]).push({by:actor,at,kind:'confirmed'});
      return;
    }
    const plan=schedulePlan(p);
    const last=p.scheduleBaselines?.at(-1);
    const reuse=last&&isDeepStrictEqual(last.plan,plan);
    const version=reuse?last.version:(last?.version||0)+1;
    const entries=new Map(p.items.map(i=>[i.id,i]));
    // Validate the full set before modifying any dates or saving the snapshot.
    const writes=proposal.changes.map(change=>{
      const original=entries.get(change.id);
      const next={...original};
      const patch={dueOn:change.newEnd};
      if(change.newStart!==change.start)patch.startsOn=change.newStart;
      editItemSchedule(next,patch);
      return {original,next};
    });
    if(!reuse)(p.scheduleBaselines??=[]).push({version,createdAt:at,createdBy:actor,
      reason:('Vor Lieferverzug bei '+item.title+' – '+risk.text).slice(0,500),plan});
    for(const {original,next} of writes){
      Object.assign(original,next);
      (original.activity??=[]).push({at,actor,action:'Termin angepasst wegen Lieferverzug / Baseline '+version});
    }
    risk.adoption={at,by:actor,date:c.date,version,changes:proposal.changes,manual:proposal.manual};
    risk.resolved=true;
    (risk.changes??=[]).push({at,by:actor,kind:'applied',resolved:true});
    return;
  }
  if(c.op==='risk'){
    check(item,400,'Item fehlt.');
    const risks=item.risks??=[];
    if(c.resolve){
      const r=risks.find(x=>x.id===c.resolve);
      check(r&&(edit||r.by===actor),403,'Kein Zugriff.');
      check(!r.adoption,409,'Für einen weiteren Verzug bitte eine neue Meldung anlegen.');
      r.resolved=!r.resolved;
      if(r.resolved)delete r.confirmed;
      (r.changes??=[]).push({at:new Date().toISOString(),by:actor,resolved:r.resolved});
    }else{
      check(Number.isInteger(c.delay)&&c.delay>=0&&c.delay<=9999&&(!c.date||typeof c.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(c.date)&&Number.isFinite(Date.parse(c.date))&&new Date(c.date).toISOString().slice(0,10)===c.date),400,'Zeitangabe prüfen.');
      const text=str(c.text,2000);check(text,400,'Beschreibung fehlt.');
      risks.push({id:randomUUID(),text,delay:c.delay,date:c.date||'',by:actor,at:new Date().toISOString()});
    }
    return;
  }
  if(c.op==='job'){
    check(companyCan(data,actor,'gridbot')&&lead,403,'Nur die Projektleitung kann Jobs verwalten.');
    const jobs=p.controlJobs??=[];
    if(c.remove){
      const index=jobs.findIndex(j=>j.id===c.remove);
      check(index>=0,404,'Job fehlt.');
      jobs.splice(index,1);return;
    }
    if(c.toggle){const j=jobs.find(x=>x.id===c.toggle);check(j,404,'Job fehlt.');j.enabled=!j.enabled;delete j.alert;delete j.checked;delete j.day;return}
    check(Number.isInteger(c.limit)&&c.limit>=1&&c.limit<=200,400,'Schwelle prüfen.');
    check(['event','daily','weekly'].includes(c.period)&&Number.isInteger(c.hour)&&c.hour>=0&&c.hour<=23&&Number.isInteger(c.weekday)&&c.weekday>=0&&c.weekday<7,400,'Zeitplan prüfen.');
    const minute=c.minute??0;
    check(Number.isInteger(minute)&&minute>=0&&minute<60,400,'Minute prüfen.');
    const fields={title:label(c.title),limit:c.limit,period:c.period,hour:c.hour,minute,weekday:c.weekday};
    if(c.id){
      const job=jobs.find(j=>j.id===c.id);
      check(job,404,'Job fehlt.');
      const changed=job.limit!==c.limit||job.period!==c.period||job.hour!==c.hour||(job.minute??0)!==minute||job.weekday!==c.weekday;
      Object.assign(job,fields);
      if(changed)for(const k of ['alert','day','checked','used'])delete job[k];
    }else jobs.push({id:randomUUID(),...fields,enabled:true,by:actor});
    return;
  }
  check(edit,403,'Keine Berechtigung zur Projektbearbeitung.');
  if(c.op==='renameProject'){
    check(lead,403,'Nur die Projektleitung kann den Namen ändern.');
    const title=str(c.title,180);
    check(title,400,'Gib einen Projektnamen ein.');
    const charter=p.items.find(item=>item.type==='charter');
    if(charter?.title===p.title)charter.title=title;
    p.title=title;
    return;
  }
  if(c.op==='priority'){
    check(p.method!=='agile',400,'Bitte die Sprintplanung verwenden.');
    const ids=classicEntries(p).map(i=>i.id);
    const from=ids.indexOf(c.id),to=ids.indexOf(c.to);
    check(from>=0&&to>=0&&from!==to,400,'Eintrag nicht mehr im Backlog.');
    ids.splice(from,1);ids.splice(to,0,c.id);p.backlogOrder=ids;return;
  }
  if(c.op==='dashboard'){
    check(Array.isArray(c.widgets)&&c.widgets.length<=20&&c.widgets.every(k=>typeof k==='string'&&k.length<25),400,'Ungültige Auswahl.');
    p.sharedDashboard=[...new Set(c.widgets)];return;
  }
  if(c.op==='layout'){
    for(const doc of p.documents||[]){
      const previous=p.modules?.find(m=>m.id===doc.page);
      if(previous)doc.title=previous.title;
    }
    p.modules=layout(c.modules);
    if(c.budgetTemplate){
      const t=data.moduleTemplates?.find(x=>x.id===c.budgetTemplate);
      check(t&&t.planned!=null,400,'Budgetvorlage fehlt.');
      const item=p.items.find(i=>i.type==='charter');
      check(item,400,'Projektauftrag fehlt.');
      if(c.budgetScope){
        check(canPlan(data,actor),403,'Keine Berechtigung zur Finanzplanung.');
        const scope=part(c.budgetScope);
        p.parts.find(x=>x.id===scope).planned=amount(t.planned);
      }else applyOperations(data,p,item,{action:'budget_plan',planned:String(t.planned)},actor);
    }
    if(c.seed?.length){
      const docs=p.documents??=[];
      for(const d of c.seed)if(p.modules.some(m=>m.id===d.page&&m.type!=='group')&&!docs.some(x=>x.page===d.page))
        docs.push(pageSeed(d,p.modules.find(m=>m.id===d.page)));
    }
  }else if(c.op==='part'){
    const parts=p.parts??=[];const title=label(c.title);
    check(!parts.some(x=>x.title===title&&x.id!==c.id),409,'Teilprojekt existiert bereits.');
    if(c.id)parts.find(x=>x.id===part(c.id)).title=title;
    else parts.push({id:randomUUID(),title});
  }else if(c.op==='notePage'){
    if(c.addBook){
      check(c.create&&c.page===c.notebook&&!p.documents?.some(d=>d.page===c.page),409,'Notizseite existiert bereits.');
      const noteTitle=label(c.title);
      p.modules=layout([...(p.modules||[]),{type:'notes',id:c.page,title:'Notizen'}]);
      (p.documents??=[]).push({page:c.page,noteTitle,body:''});
      return;
    }
    const book=p.modules?.find(m=>m.id===c.notebook&&m.type==='notes');
    check(book,400,'Notizbuch fehlt.');
    const docs=p.documents??=[];
    const title=label(c.title);
    let root=docs.find(d=>d.page===book.id);
    if(!root){root={page:book.id,body:''};docs.push(root)}
    if(c.create){
      const page=key(c.page);
      check(page!=='charter'&&!p.modules.some(m=>m.id===page)&&!docs.some(d=>d.page===page),409,'Seiten-ID bereits vergeben.');
      docs.push({page,notebook:book.id,noteTitle:title,body:'',views:[]});
    }else{
      const doc=c.page===book.id?root:docs.find(d=>d.notebook===book.id&&d.page===c.page);
      check(doc,400,'Notizseite fehlt.');
      doc.noteTitle=title;
    }
  }else if(c.op==='doc'||c.op==='views'){
    const child=p.documents?.find(d=>d.notebook&&d.page===c.page);
    const page=p.modules?.find(m=>m.id===(child?.notebook||c.page));
    if(child)check(page?.type==='notes',400,'Notizbuch fehlt.');
    const kind=page?.type||(!p.modules?c.page:null);
    check(c.page==='charter'||['notes','Dashboard','summary','requirements','risks','stakeholders','resources','finances','calendar','time','files','artifacts'].includes(kind),400,'Seite fehlt.');
    if(c.op==='views'){
      const next=views(c.views);
      if(c.blockOrder!==undefined){
        const order=c.blockOrder;
        checkOrder(order,next);
        const docs=p.documents??=[];
        const doc=docs.find(d=>d.page===c.page);
        check((doc?.body||'')===c.previous,409,'Die Seite wurde parallel bearbeitet. Bitte neu laden.');
        const body=str(c.body,45000);
        if(doc)Object.assign(doc,{blockOrder:order,body});
        else docs.push({page:c.page,blockOrder:order,body});
      }
      if(c.page==='charter')p.charterViews=next;
      else if(child)child.views=next;
      else if(page)page.views=next;
      else (p.notebookViews??={})[c.page]=next;
      return;
    }
    const docs=p.documents??=[];
    const d=docs.find(x=>x.page===c.page);
    check((d?.body||'')===c.previous,409,'Die Seite wurde parallel bearbeitet. Bitte Text vor dem Neuladen kopieren.');
    const body=str(c.body,45000);
    if(d)d.body=body;else docs.push({page:c.page,body});
  }else if(c.op==='requirement'){
    const req=p.requirements??=[];
    const old=c.id&&req.find(r=>r.id===c.id);
    check(!c.id||old,400,'Anforderung fehlt.');
    check(!c.person||data.people.some(x=>x.id===c.person),400,'Person fehlt.');
    const r={title:label(c.title),person:c.person||'',priority:str(c.priority,25),status:str(c.status,30),text:str(c.text,3000),accept:str(c.accept,3000),scope:part(c.scope)};
    const id=old?.id||randomUUID();
    if(old)Object.assign(old,r);else req.push({...r,id});
    if(Array.isArray(c.ids)){
      check(c.ids.every(k=>p.items.some(i=>i.id===k&&!i.archivedAt)),400,'Item nicht verfügbar.');
      for(const i of p.items.filter(i=>!i.archivedAt)){
        if(c.ids.includes(i.id))i.requirementIds=[...new Set([...(i.requirementIds||[]),id])];
        else if(i.requirementIds?.includes(id))i.requirementIds=i.requirementIds.filter(k=>k!==id);
      }
    }
  }else if(c.op==='links'){
    check(item&&Array.isArray(c.ids)&&c.ids.every(id=>p.requirements?.some(r=>r.id===id)),400,'Zuordnung prüfen.');
    item.requirementIds=[...new Set(c.ids)];item.subprojectId=part(c.scope);
  }else check(false,400,'Unbekannte Aktion.');
}

export function runBudgetControls(data,now=new Date(),scheduled=false){
  const changed=[];
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  const day=local.slice(0,10),minutes=Number(local.slice(11,13))*60+Number(local.slice(14,16));
  for(const p of data.projects){
    if(p.closedAt||!p.controlJobs?.length)continue;
    const amounts=data.bookings?.filter(r=>r.projectId===p.id&&!r.voidAt)||[];
    const {used}=budgetSnapshot({...p,bookedCents:amounts.reduce((n,x)=>n+(x.cost||0),0)});
    for(const job of p.controlJobs){
      if(!job.enabled||!canReadProject(data,p,job.by)||!companyCan(data,job.by,'gridbot'))continue;
      if(job.period==='daily'||job.period==='weekly'){
        if(!scheduled||minutes<job.hour*60+(job.minute??0)||job.day===day)continue;
        if(job.period==='weekly'&&new Date(day+'T12:00Z').getUTCDay()!==job.weekday)continue;
      }else if(scheduled||job.checked&&job.used===used)continue;
      if(used!=null&&used>=job.limit){
        if(!job.alert||job.period!=='event')job.alert=now.toISOString();
      }else delete job.alert;
      Object.assign(job,{used,checked:now.toISOString(),day});
      if(!changed.includes(p))changed.push(p);
    }
  }
  return changed;
}
