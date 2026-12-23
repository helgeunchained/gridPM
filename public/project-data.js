import {projectSchedule,scheduleDay,scheduleDate} from './schedule.js';

export const charterApprovalWorkflowId = 'charter-sponsor';

export const defaultApprovalWorkflows = [
  { id:'legal-review', title:'Legal', steps:[{ label:'Rechtliche Freigabe', personId:'nora' }] },
  { id:'finance-review', title:'Finance', steps:[{ label:'Kostenfreigabe', personId:'eva' }] },
  { id:'pilot-review', title:'Projektleitung', steps:[{ label:'Pilotfreigabe', personId:'lea' }] }
];

export function workflowsFor(data) {
  return data.approvalWorkflows ?? defaultApprovalWorkflows;
}

export function approvalWorkflow(item) {
  return item.approval?.workflowId ?? ({legal:'legal-review',readiness:'pilot-review'}[item.id] || '');
}

export function approvalSteps(data,item) {
  const approval=item.approval;
  if(!approval)return [];
  if(item.type==='charter')return item.sponsorId?[{label:'Freigabe durch den Sponsor',personId:item.sponsorId}]:[];
  return approval.steps || workflowsFor(data).find(workflow=>workflow.id===approvalWorkflow(item))?.steps ||
    (item.responsible?[{label:'Freigabe',personId:item.responsible}]:[]);
}

export function activeApprovalStep(data,item) {
  return approvalSteps(data,item)[item.approval?.stageIndex||0];
}

export function itemBudget(item) {
  if(item.type==='budget')return {target:0,actual:0};
  return {
    target:item.costs?.target ?? item.financials?.target ?? 0,
    actual:item.costs?.actual ?? item.financials?.actual ?? 0
  };
}

export function projectBudget(project) {
  const charter=project.items.find(item=>item.type==='charter');
  const totals={target:0,actual:0,approved:charter?.approvedBudget,
    planned:charter&&Object.hasOwn(charter,'plannedBudget')?charter.plannedBudget:project.items.find(item=>item.type==='budget')?.financials?.planned};
  for(const item of project.items){
    const costs=itemBudget(item);
    totals.target+=Math.round(costs.target*100);
    totals.actual+=Math.round(costs.actual*100);
  }
  totals.target/=100;
  totals.actual=(totals.actual+(project.bookedCents||0))/100;
  const base=budgetBase(project);
  if(base)totals.approved=totals.target=totals.planned=base.totals.total/100;
  return totals;
}

export const stakeholderTextFields = [
  ['success','Erfolgskriterien'],['objections','Einwände'],['motivation','Motivation'],
  ['expectations','Erwartungen'],['nextAction','Nächste Maßnahme']
];

export function projectPeople(data,project) {
  const ids=new Set(project.memberIds||[]);
  for(const item of project.items) {
    for(const id of [item.assignee,item.responsible,item.projectLead])if(id)ids.add(id);
    for(const step of approvalSteps(data,item))ids.add(step.personId);
  }
  for(const event of data.calendar||[])if(event.projectId===project.id){
    for(const id of event.attendeeIds||[])ids.add(id);
  }
  return data.people.filter(person=>ids.has(person.id));
}

export function canReadProject(data,project,actor){
  if(!project||!actor||!data.people.some(person=>person.id===actor))return false;
  if(companyRoleId(data,actor)==='admin')return true;
  const charter=project.items.find(item=>item.type==='charter'&&!item.archivedAt);
  const members=project.memberIds??projectPeople(data,project).map(person=>person.id);
  return members.includes(actor)||charter?.projectLead===actor||charter?.sponsorId===actor;
}

export function projectCloseBlockers(project){
  const tracked=new Set(['task','work_package','deliverable','milestone','approval','user_story','epic','spike','increment']);
  return project.items.filter(item=>!item.archivedAt&&(
    (item.approval&&item.approval.decision!=='approved')||
    (tracked.has(item.type)&&item.status!=='done')||
    (item.type==='sprint'&&item.status==='in_progress')
  ));
}

export function canReadProjectBroadcast(data,project,actor){
  if(!actor)return false;
  const lead=project.items.find(item=>item.type==='charter'&&!item.archivedAt)?.projectLead;
  return actor===lead||(project.memberIds??projectPeople(data,project).map(person=>person.id)).includes(actor);
}

export function canAccessChannel(data,project,channel,personId) {
  if(!project||!channel||channel.projectId!==project.id||!personId)return false;
  const members=project.memberIds??projectPeople(data,project).map(person=>person.id);
  return members.includes(personId)&&(!Array.isArray(channel.memberIds)||channel.memberIds.includes(personId));
}


export const charterTextFields = [
  ['businessNeed','Anlass und Nutzen'],
  ['decisionAuthority','Mandat und Entscheidungsspielraum'],
  ['approvalRequirements','Abnahme und Genehmigung']
];
export const charterListFields = [
  ['scope','Im Projektumfang'],
  ['outOfScope','Außerhalb des Projektumfangs'],
  ['requirements','Übergeordnete Anforderungen'],
  ['assumptions','Annahmen'],
  ['constraints','Einschränkungen'],
  ['highLevelRisks','Wesentliche Risiken'],
  ['externalDependencies','Externe Abhängigkeiten']
];
const scopeFields = ['scope','outOfScope','requirements'];

export function charterNeedsReview(charter,changes) {
  return scopeFields.some(key=>Object.hasOwn(changes,key)&&
    JSON.stringify(charter[key]||[])!==JSON.stringify(changes[key]));
}

export function projectViews(project) {
  return project?.method==='agile'
    ? ['Dashboard','Canvas','Backlog',...(project.scrumGantt?['Gantt']:[]),'Kanban','Liste']
    : ['Dashboard','Canvas','Backlog','Gantt','Kanban','Liste'];
}
export function scrumParentStory(project,item) {
  if(item.type!=='task')return null;
  const stories=project.items.filter(entry=>entry.type==='user_story'&&!entry.archivedAt);
  return stories.find(story=>story.id===item.storyId)||stories.find(story=>story.subtaskIds?.includes(item.id))||
    stories.find(story=>project.links.some(link=>link.type==='contains'&&link.source===story.id&&link.target===item.id))||null;
}
export function scrumEpicGoal(project,epic){
  const goals=project.items.filter(item=>item.type==='product_goal'&&!item.archivedAt);
  return goals.find(goal=>goal.id===epic.productGoalId)||goals[0]||null;
}
export function scrumBacklog(project) {
  const active=project.items.filter(item=>!item.archivedAt);
  const backlog=active.find(item=>item.type==='product_backlog');
  const entries=active.filter(item=>['user_story','task','spike'].includes(item.type)&&
    !scrumParentStory(project,item));
  const index=new Map((backlog?.orderedItemIds||project.scrumBacklogOrder||[]).map((id,position)=>[id,position]));
  return entries.sort((a,b)=>(index.get(a.id)??Infinity)-(index.get(b.id)??Infinity));
}
export function scrumSprintId(project,item) {
  if(item.type==='epic')return null;
  const story=scrumParentStory(project,item);
  if(story)return scrumSprintId(project,story);
  if(item.type==='sprint')return item.id;
  const sprints=project.items.filter(entry=>entry.type==='sprint'&&!entry.archivedAt);
  if(item.sprintId)return sprints.some(sprint=>sprint.id===item.sprintId)?item.sprintId:null;
  if(item.type==='sprint_goal')return sprints.find(sprint=>sprint.sprintGoalId===item.id)?.id||null;
  if(item.type==='sprint_backlog')return sprints.find(sprint=>sprint.sprintBacklogId===item.id)?.id||null;
  if(item.type==='increment')return sprints.find(sprint=>sprint.incrementIds?.includes(item.id))?.id||null;
  return project.items.find(sprint=>sprint.type==='sprint'&&!sprint.archivedAt&&project.items.some(backlog=>
    backlog.type==='sprint_backlog'&&!backlog.archivedAt&&(backlog.id===sprint.sprintBacklogId||backlog.sprintId===sprint.id)&&
    backlog.orderedItemIds?.includes(item.id)))?.id||null;
}

export function projectAnchor(item) {
  return ['charter','project_goal','product_goal'].includes(item?.type);
}

export function canMoveKanbanItem(project,item,actor) {
  if(!actor||!item||item.archivedAt||projectAnchor(item)||['approval','budget','stakeholders'].includes(item.type))return false;
  const lead=project.items.find(entry=>entry.type==='charter'&&!entry.archivedAt)?.projectLead;
  return ['lea',lead,item.assignee,item.responsible,item.projectLead].includes(actor)||
    project.items.some(parent=>parent.type==='work_package'&&!parent.archivedAt&&parent.responsible===actor&&
      project.links.some(link=>link.type==='contains'&&link.source===parent.id&&link.target===item.id));
}

export function kanbanItems(project) {
  const available=new Map(project.items.filter(item=>!item.archivedAt&&!projectAnchor(item)&&!['stakeholders','budget'].includes(item.type)).map(item=>[item.id,item]));
  const ordered=[];
  for(const id of project.kanbanItemOrder||[]){
    if(!available.has(id))continue;
    ordered.push(available.get(id));
    available.delete(id);
  }
  return ordered.concat([...available.values()]);
}

export function canvasCardWidth(item) {
  return projectAnchor(item)?426:302;
}

export function buildWorkflowTemplate(project,ids,include={},frame) {
  const selected = project.items.filter(item => ids.includes(item.id));
  const referenceLists = ['requiredApprovalIds','orderedItemIds','stakeholderIds'];
  const templateItems = selected.map((item,index)=>{
    const props = {};
    for (const key of ['description','competency','tagIds','criticalPath','scope','outOfScope','successCriteria','acceptanceCriteria','definitionOfDone',...referenceLists,'sprintGoalId','sprintBacklogId','budgetRef']) {
      if (item[key] !== undefined) props[key] = structuredClone(item[key]);
    }
    if (item.approval) props.approval = { fileRequired: item.approval.fileRequired };
    if (include.checklists && item.checklist) props.checklist = item.checklist.map(check => ({ title:check.title,done:false }));
    if (include.assignees) for (const key of ['assignee','responsible','projectLead']) if (item[key]) props[key] = item[key];
    const point = frame && item.canvasPositions?.[frame.layer];
    return { id:item.id,type:item.type,title:item.title,props,
      x:point ? point.x-frame.x : 24+Math.floor(index/3)*475,
      y:point ? point.y-frame.y : 24+(index%3)*130 };
  });
  const links=project.links.filter(link=>ids.includes(link.source)&&ids.includes(link.target));
  return {items:templateItems,links,
    width:frame?.width ?? Math.max(0,...templateItems.map(item=>item.x+canvasCardWidth(item)+24)),
    height:frame?.height ?? Math.max(0,...templateItems.map(item=>item.y+132))};
}
export function workflowTemplate(data,workflow) {
  const source=data.projects.find(project=>project.id===workflow.sourceProjectId);
  return workflow.template||(source&&buildWorkflowTemplate(source,workflow.sourceItemIds,workflow.include));
}
export const companyRights={
  gridbot:'Agenten verwenden',botCapacity:'Agenten für Kapazitätsfragen verwenden',
  users:'Nutzer und Einladungen',permissions:'Rollen und Berechtigungen',billing:'Abonnement und Lizenzen',
  company:'Unternehmensdaten',tags:'Kompetenz- und Verantwortungstags',
  projectAssets:'Projektdateien und Ordner verwalten',sharedAssets:'Unternehmensdateien und Vorlagen verwalten',workflows:'Workflow-Vorlagen bearbeiten',organizations:'Organigramme bearbeiten',items:'Projekt-Items anlegen und archivieren'
};
export const companyViewRights=['users','permissions','billing','company','tags'];
export const companyRoles={
  admin:'Admin',program_manager:'Programmmanager',project_lead:'Projektleiter',
  project_manager:'Projektmanager',project_assistant:'Projektassistenz',member:'Mitarbeiter',
  observer:'Beobachter',sponsor:'Sponsor'
};
const collaborationRights={projectAssets:'edit',sharedAssets:'edit',workflows:'edit',organizations:'edit',items:'edit'};
const defaultRoleRights={
  program_manager:collaborationRights,project_lead:collaborationRights,project_manager:collaborationRights,
  project_assistant:{items:'edit',projectAssets:'edit'},member:collaborationRights,observer:{},sponsor:{}
};
export function companyRoleId(data,actor){
  if(actor==='lea')return 'admin';
  const assigned=data.companySettings?.userRoles?.[actor]??data.companySettings?.userProfiles?.[actor]??'member';
  return Object.hasOwn(companyRoles,assigned)?assigned:'observer';
}
export function companyRoleRights(data,role){
  if(role==='admin')return Object.fromEntries(Object.keys(companyRights).map(key=>[key,'edit']));
  const settings=data.companySettings;
  const botDefaults={gridbot:'edit',botCapacity:'edit'};
  if(settings?.roleRights?.[role])return settings.gridbotRightsConfigured?settings.roleRights[role]:{...botDefaults,...settings.roleRights[role]};
  const legacy=role==='member'&&settings?.profiles?.find(entry=>entry.id==='member');
  const base=legacy?Object.fromEntries(legacy.rights.filter(key=>Object.hasOwn(companyRights,key)).map(key=>[key,'edit'])):defaultRoleRights[role]||{};
  return {...botDefaults,...base};
}
export function companyCan(data,actor,right,access='edit'){
  const level=companyRoleRights(data,companyRoleId(data,actor))[right];
  return level==='edit'||(access==='view'&&level==='view');
}

export function canCreateProjectItem(data,project,actor){
  return Boolean(project&&companyCan(data,actor,'items')&&(actor==='lea'||(project.memberIds??projectPeople(data,project).map(person=>person.id)).includes(actor)));
}

export const itemReviewFields={
  charter:[['charterMilestones','Wichtige Meilensteine und Liefergegenstände','refs','milestone deliverable']],
  project_goal:[['measurementOwner','Messverantwortlich','person'],['contributions','Beitragende Liefergegenstände und Meilensteine','refs','deliverable milestone']],
  work_package:[['workScope','Lieferumfang','long'],['teamResponsible','Verantwortliches Team','team'],['deliverableIds','Liefergegenstände','refs','deliverable']],
  task:[['storyId','Übergeordnete User Story','ref','user_story'],['taskFlags','Blocker und Klärbedarf','flags']],
  approval:[['reviewCriteria','Prüfkriterien','checks']],
  deliverable:[['acceptorId','Abnahme durch','person'],['acceptedOn','Tatsächliche Abnahme','date'],['acceptanceCriteria','Abnahmekriterien','checks'],['assetRef','Nachweisdatei','asset'],['evidenceUrl','Asset- oder Versionslink','url'],['contributions','Meilensteine und Ziele','refs','milestone project_goal product_goal']],
  milestone:[['occurredOn','Tatsächliches Eintrittsdatum','date'],['entryCriteria','Eintrittskriterien','checks'],['evidenceAsset','Nachweisdatei','asset'],['evidenceUrl','Nachweislink','url'],['deliverableIds','Erforderliche Liefergegenstände','refs','deliverable'],['requiredApprovalIds','Erforderliche Freigaben','refs','approval']],
  product_goal:[['productName','Produkt','short'],['audience','Zielgruppe','short'],['expectedValue','Erwarteter Nutzen','long'],['productOwnerId','Product Owner','person'],['backlogId','Product Backlog','ref','product_backlog'],['sprintGoalIds','Beitragende Sprint-Ziele','refs','sprint_goal']],
  product_backlog:[['productName','Produkt','short'],['responsible','Product Owner','person'],['productGoalId','Aktives Product Goal','ref','product_goal'],['orderedItemIds','Backlog-Einträge','ordered','epic user_story task spike']],
  sprint:[['scrumTeamId','Agile Team','team'],['sprintGoalId','Sprint-Ziel','ref','sprint_goal'],['sprintBacklogId','Sprint Backlog','ref','sprint_backlog'],['incrementIds','Entstandene Increments','refs','increment'],['eventIds','Sprint-Ereignisse','events']],
  sprint_goal:[['expectedValue','Beabsichtigter Nutzen','long'],['assessment','Abschließende Bewertung','long'],['sprintId','Sprint','ref','sprint'],['sprintBacklogId','Sprint Backlog','ref','sprint_backlog'],['contributions','Beitragende Backlog Items und Increments','refs','user_story task spike increment']],
  sprint_backlog:[['sprintId','Sprint','ref','sprint'],['sprintGoalId','Sprint-Ziel','ref','sprint_goal'],['orderedItemIds','Ausgewählte Product Backlog Items','ordered','user_story task spike'],['implementationIds','Umsetzungsplan der Developers','refs','task']],
  epic:[['valueHypothesis','Nutzenhypothese und gewünschtes Ergebnis','long'],['scope','Umfang','list'],['outOfScope','Ausschlüsse','list'],['storyIds','Zugehörige Backlog Items','refs','user_story spike task'],['productGoalId','Produktziel','ref','product_goal'],['estimate','Größe','number']],
  user_story:[['userRole','Nutzerrolle','short'],['need','Bedarf','short'],['benefit','Nutzen','long'],['acceptanceCriteria','Akzeptanzkriterien','checks'],['estimate','Aufwand','number'],['openQuestions','Offene Fragen','list'],['backlogId','Product Backlog','ref','product_backlog'],['epicId','Epic','ref','epic'],['sprintId','Sprint','ref','sprint'],['subtaskIds','Unteraufgaben','refs','task']],
  spike:[['timeboxHours','Zeitbudget in Stunden','number'],['researchMethod','Methode und erwarteter Nachweis','long'],['findings','Erkenntnisse','long'],['recommendation','Empfehlung und Restrisiko','long'],['originId','Auslösende Story oder Epic','ref','user_story epic'],['followUpIds','Folge-Items','refs','user_story task spike'],['estimate','Größe','number']],
  increment:[['usableScope','Nutzbarer Umfang','long'],['doneVerified','Definition of Done erfüllt','bool'],['definitionOfDone','Definition of Done und Prüfnachweis','checks'],['deliveredIds','Einbezogene Backlog Items','refs','epic user_story task spike'],['productGoalId','Produktziel','ref','product_goal'],['sprintId','Sprint','ref','sprint'],['versionLabel','Version','short'],['demoUrl','Demo','url'],['releaseStatus','Release-Status','release'],['releasedOn','Release-Datum','date']]
};
export const itemFlagOptions={blocked:'Blocker',clarification:'Klärbedarf',budget_overrun:'Budgetüberschreitung',project_lead_question:'Frage an die Projektleitung'};
export const releaseStatusOptions={planned:'Geplant',released:'Veröffentlicht',withdrawn:'Zurückgezogen'};

export const itemReviewNotes={
  charter: [
    ["Titel [Kurztext]", true],
    ["Beschreibung, Anlass und Nutzen [Langtext]", true],
    ["Projektleitung und Sponsor [Personenreferenzen]", true],
    ["Freigabestatus [Auswahl]", true],
    ["Sponsor-Freigabe [Freigabereferenz]", true],
    ["Freigabeverlauf mit Version [Liste]", false],
    ["Projekt-Deadline [Datum]", true],
    ["Genehmigter Budgetrahmen [Geldbetrag]", true],
    ["Projektbudget [Berechnete Ansicht]", true],
    ["Stakeholdermap [Stakeholderliste]", true],
    ["Projektziel [Item-Referenz]", false],
    ["Im / außerhalb des Projektumfangs [Textlisten]", true],
    ["Übergeordnete Anforderungen [Textliste]", true],
    ["Annahmen und Einschränkungen [Textlisten]", true],
    ["Risiken und externe Abhängigkeiten [Listen]", true],
    ["Mandat und Abnahmeregeln [Langtexte]", true],
    ["Abnahme durch [Personenreferenz]", true],
    ["Meilensteine und Liefergegenstände [Item-Liste]", true],
    ["Kritischer Weg [Ja/Nein, fest Ja]", true]
  ],
  project_goal: [
    ["Titel und Beschreibung [Kurztext / Langtext]", true],
    ["Status [Auswahl]", true],
    ["Messverantwortlich [Personenreferenz]", true],
    ["Erfolgskriterien [Liste von Messkriterien]", true],
    ["Messgröße und Datenquelle je Kriterium [Text / Link]", true],
    ["Ausgangs-, Ziel- und Istwert [Zahlen]", true],
    ["Einheit [Auswahl]", false],
    ["Messstichtag [Datum]", true],
    ["Projektauftrag [Item-Referenz]", false],
    ["Beitragende Liefergegenstände und Meilensteine [Item-Liste]", true],
    ["Kritischer Weg [Ja/Nein, fest Ja]", true]
  ],
  work_package: [
    ["Titel und Beschreibung [Kurztext / Langtext]", true],
    ["Status [Auswahl]", true],
    ["Verantwortlich [Personen- oder Teamreferenz]", true],
    ["Start- und Soll-Datum [Datumswerte]", true],
    ["Lieferumfang und Fertigkriterien [Langtext / Checkliste]", true],
    ["Zugehörige Aufgaben, Pflicht und klickbar [Item-Liste]", true],
    ["Aufgabenfortschritt [Berechneter Wert]", true],
    ["Vorgänger und Nachfolger [Item-Liste]", true],
    ["Liefergegenstände [Item-Liste]", true],
    ["Parallele Pflichtfreigaben [Freigabeliste]", true],
    ["Direkte Soll- und Istkosten [Geldbeträge]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  task: [
    ["Titel und Beschreibung [Kurztext / Langtext]", true],
    ["Status [Auswahl]", true],
    ["Bearbeiter [Personenreferenz]", true],
    ["Start- und Soll-Datum [Datumswerte]", true],
    ["Kompetenzbereich [Auswahl]", true],
    ["Kompetenzhinweis [Berechneter Hinweis]", true],
    ["Checkliste [Liste mit Checkboxen]", true],
    ["Arbeitspaket oder User Story [Item-Referenz]", true],
    ["Vorgänger und Nachfolger [Item-Liste]", true],
    ["Blocker und Klärbedarf [Flags]", true],
    ["Soll- und Istkosten [Geldbeträge]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  approval: [
    ["Titel und Prüfkriterien [Kurztext / Checkliste]", true],
    ["Quell-Item und Ziel-Item [Item-Referenzen]", false],
    ["Freigabe-Workflow [Workflow-Referenz]", true],
    ["Aktuelle Freigabestufe [Auswahl]", true],
    ["Freigabe durch [Personenreferenz]", true],
    ["Entscheidung [Auswahl]", true],
    ["Begründung oder Nacharbeit [Langtext]", true],
    ["Datei erforderlich [Ja/Nein]", true],
    ["Datei und Version [Dateireferenz]", false],
    ["Entscheidungsverlauf [Liste]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  deliverable: [
    ["Titel und Beschreibung [Kurztext / Langtext]", true],
    ["Abnahmestatus [Auswahl]", true],
    ["Verantwortlich und Abnahme durch [Personenreferenzen]", false],
    ["Geplante und tatsächliche Abnahme [Datumswerte]", true],
    ["Abnahmekriterien [Checkliste]", true],
    ["Datei, Asset oder Version [Dateireferenz / Link]", true],
    ["Erzeugende Arbeitspakete [Item-Liste]", true],
    ["Erforderliche Freigaben [Freigabeliste]", true],
    ["Zugehörige Meilensteine und Ziele [Item-Liste]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  milestone: [
    ["Titel und Beschreibung [Kurztext / Langtext]", true],
    ["Status [Auswahl]", true],
    ["Verantwortlich [Personenreferenz]", true],
    ["Geplantes und tatsächliches Eintrittsdatum [Datumswerte]", true],
    ["Eintrittskriterien [Checkliste]", true],
    ["Erforderliche Liefergegenstände [Item-Liste]", true],
    ["Erforderliche Freigaben [Freigabeliste]", true],
    ["Nachweis [Dateireferenz / Link]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  product_goal: [
    ["Titel und angestrebter Produktzustand [Kurztext / Langtext]", true],
    ["Status [Auswahl]", true],
    ["Produkt und Zielgruppe [Referenz / Text]", true],
    ["Erwarteter Nutzen [Langtext]", true],
    ["Messbare Erfolgssignale [Liste von Messkriterien]", true],
    ["Product Owner [Personenreferenz]", true],
    ["Product Backlog [Item-Referenz]", true],
    ["Beitragende Sprint-Ziele [Item-Liste]", true],
    ["Kritischer Weg [Ja/Nein, fest Ja]", true]
  ],
  product_backlog: [
    ["Titel [Kurztext]", true],
    ["Produkt und Product Owner [Referenzen]", true],
    ["Aktives Product Goal [Item-Referenz]", true],
    ["Backlog-Einträge mit Reihenfolge [Geordnete Item-Liste]", true],
    ["Status je Eintrag [Auswahl am verlinkten Item]", true],
    ["Größe je Eintrag, optional [Zahl am verlinkten Item]", true],
    ["Sprint-Zuordnung [Item-Referenzen]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  sprint: [
    ["Sprint-Name und Status [Kurztext / Auswahl]", true],
    ["Start- und Enddatum [Datumswerte]", true],
    ["Agile Team [Teamreferenz]", true],
    ["Sprint-Ziel [Item-Referenz]", true],
    ["Sprint Backlog [Item-Referenz]", true],
    ["Entstandene Increments [Item-Liste]", true],
    ["Sprint-Ereignisse [Kalendereinträge]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  sprint_goal: [
    ["Gemeinsames Sprint-Ziel [Kurztext]", true],
    ["Beabsichtigter Nutzen [Langtext]", true],
    ["Zielstatus [Auswahl]", true],
    ["Erfolgssignale [Liste von Messkriterien]", true],
    ["Abschließende Bewertung [Langtext]", true],
    ["Sprint und Sprint Backlog [Item-Referenzen]", true],
    ["Beitragende Backlog Items und Increments [Item-Liste]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  sprint_backlog: [
    ["Titel [Kurztext]", true],
    ["Sprint und Sprint-Ziel [Item-Referenzen]", true],
    ["Ausgewählte Product Backlog Items [Item-Liste]", true],
    ["Umsetzungsplan der Developers [Aufgabenliste]", true],
    ["Status und Blocker je Eintrag [Auswahl / Flags]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  epic: [
    ["Titel und Status [Kurztext / Auswahl]", true],
    ["Nutzenhypothese und gewünschtes Ergebnis [Langtext]", true],
    ["Umfang und Ausschlüsse [Textlisten]", true],
    ["Zugehörige Stories und weitere Backlog Items [Item-Liste]", true],
    ["Produktziel [Item-Referenz]", true],
    ["Fortschritt [Berechneter Wert]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  user_story: [
    ["Titel und Status [Kurztext / Auswahl]", true],
    ["Nutzerrolle, Bedarf und Nutzen [Textfelder]", true],
    ["Akzeptanzkriterien [Checkliste]", true],
    ["Aufwand, optional [Zahl]", true],
    ["Bearbeiter und Soll-Datum, optional [Personenreferenz / Datum]", true],
    ["Offene Fragen [Textliste]", true],
    ["Product Backlog, Epic und Sprint [Item-Referenzen]", true],
    ["Unteraufgaben und Abhängigkeiten [Item-Listen]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  spike: [
    ["Forschungsfrage als Titel [Kurztext]", true],
    ["Status [Auswahl]", true],
    ["Zeitbudget und Auswertungstermin [Dauer / Datum]", true],
    ["Methode und erwarteter Nachweis [Langtext]", true],
    ["Erkenntnisse, Empfehlung und Restrisiko [Langtexte]", true],
    ["Auslösende Story oder Epic [Item-Referenz]", true],
    ["Folge-Items [Item-Liste]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ],
  increment: [
    ["Titel und nutzbarer Umfang [Kurztext / Langtext]", true],
    ["Erfüllung der Definition of Done [Ja/Nein]", true],
    ["Definition of Done und Prüfnachweis [Referenz / Checkliste]", false],
    ["Einbezogene Backlog Items [Item-Liste]", true],
    ["Produktziel und Sprint [Item-Referenzen]", true],
    ["Version und Demo [Kurztext / Link]", true],
    ["Release-Status und Release-Datum [Auswahl / Datum]", true],
    ["Kritischer Weg [Ja/Nein]", true]
  ]
};

export const projectTemplates=[
  {id:'launch',method:'classic',title:'Produkteinführung',cards:[['work_package','Einführung vorbereiten'],['deliverable','Einführungsunterlagen bereitstellen'],['milestone','Einführung starten']]},
  {id:'product',method:'agile',title:'Produktentwicklung',cards:[['product_backlog','Product Backlog'],['sprint','Erster Sprint'],['sprint_goal','Sprint-Ziel festlegen'],['sprint_backlog','Sprint Backlog']]}
];

const tagColors=['blue','violet','teal','green','amber','rose','slate'];
export {tagColors};
export function companyTags(data) {
  if(data.companyTags)return data.companyTags;
  const competencies=[...new Set([
    'Rechtswesen','Commercial Management','Distribution / Logistik','Projektleitung','CRM & Kampagnen','Entwicklung','Design','Finanzen',
    ...data.people.flatMap(person=>person.competencies||[]),...data.teams.flatMap(team=>team.competencies||[]),
    ...data.projects.flatMap(project=>project.items.map(item=>item.competency).filter(Boolean))
  ])];
  const responsibilities=['Projektsteuerung','Legal-Freigabe','Budgetfreigabe','Qualitätssicherung','Release','Stakeholder-Kommunikation'];
  return [...competencies.map((name,index)=>({id:'competency-'+index,name,kind:'competency',color:tagColors[index%tagColors.length]})),
    ...responsibilities.map((name,index)=>({id:'responsibility-'+index,name,kind:'responsibility',color:tagColors[(index+3)%tagColors.length]}))];
}
export function entityTagIds(data,entry={}) {
  if(Array.isArray(entry.tagIds))return entry.tagIds;
  const legacy=new Set([entry.competency,...(entry.competencies||[])].filter(Boolean).map(name=>name.toLocaleLowerCase('de')));
  return companyTags(data).filter(tag=>tag.kind==='competency'&&legacy.has(tag.name.toLocaleLowerCase('de'))).map(tag=>tag.id);
}
export function missingCompetencyTags(data,item) {
  const person=data.people.find(person=>person.id===(item.assignee||item.responsible||item.projectLead));
  if(!person)return [];
  const teams=new Set([person.teamId]);
  for(const chart of data.organizationCharts||[]){
    for(const id of chart.teamIds){
      if(chart.members?.[id]?.includes(person.id)||chart.leaders?.[id]===person.id)teams.add(id);
    }
  }
  const supplied=new Set([...entityTagIds(data,person),...data.teams.filter(team=>teams.has(team.id)).flatMap(team=>entityTagIds(data,team))]);
  return companyTags(data).filter(tag=>tag.kind==='competency'&&!supplied.has(tag.id)&&entityTagIds(data,item).includes(tag.id));
}

export const goalUnits={'%':'Prozent (%)','count':'Anzahl','h':'Stunden','d':'Tage','EUR':'Euro','score':'Punkte'};
export function definitionOfDoneTemplates(data) {
  return data.doneTemplates??[{id:'standard-dod',name:'Produkt-Increment',version:1,criteria:['Akzeptanzkriterien geprüft','Automatisierte Tests erfolgreich','Änderung dokumentiert']}];
}


export const scrumStructure=['sprint','sprint_goal','product_backlog','sprint_backlog'];
export function workItemTypes(method){
  return creatableItemTypes(method).filter(type=>!scrumStructure.includes(type));
}

export function availableStructureSprints(project,type){
  const key={sprint_goal:'sprintGoalId',sprint_backlog:'sprintBacklogId'}[type];
  if(project.method!=='agile'||!key)return [];
  const active=project.items.filter(i=>!i.archivedAt&&i.type===type);
  return project.items.filter(s=>s.type==='sprint'&&!s.archivedAt&&s.status!=='done'&&
    !active.some(i=>i.sprintId===s.id||s[key]===i.id));
}

// Search the visible grid in world coordinates, leaving existing positions untouched.
export function draftPosition(origin,bounds,occupied,snap){
  const {width,height}=origin;
  const point={x:snap(origin.x),y:snap(origin.y)};
  let best=point,score=Infinity;
  const step=Math.max(24,Math.ceil(Math.max(bounds.width,bounds.height)/60));
  for(let dy=-Math.ceil((origin.y-bounds.y)/step);dy<=(bounds.y+bounds.height-origin.y)/step;dy++){
    const y=snap(origin.y+dy*step);
    if(y<bounds.y||y+height>bounds.y+bounds.height)continue;
    for(let dx=-Math.ceil((origin.x-bounds.x)/step);dx<=(bounds.x+bounds.width-origin.x)/step;dx++){
      const x=snap(origin.x+dx*step);
      if(x<bounds.x||x+width>bounds.x+bounds.width)continue;
      const distance=dx*dx+dy*dy;
      if(distance>=score||occupied.some(r=>x<r.x+r.width+12&&x+width+12>r.x&&y<r.y+r.height+12&&y+height+12>r.y))continue;
      best={x,y};score=distance;
      if(!score)return best;
    }
  }
  return best;
}

export function creatableItemTypes(method) {
  return method==='classic'
    ? ['work_package','task','approval','deliverable','milestone']
    : ['epic','user_story','task','spike','increment','sprint','sprint_goal','product_backlog','sprint_backlog'];
}

// Money is stored in cents, hours and percentages in hundredths.
export function competencyRate(data,id,date){
  return (data.competencyRates||[]).filter(r=>r.id===id&&r.date<=date)
    .sort((a,b)=>b.date.localeCompare(a.date))[0];
}
export function budgetLead(project){
  return project.items.find(i=>i.type==='charter'&&!i.archivedAt)?.projectLead;
}
export function budgetBase(project){
  return project.calculations?.find(v=>v.status==='approved');
}
export function estimateTotals(lines,mode,reserve,fixed){
  const costs=lines.reduce((n,l)=>n+Math.round(l.quantity*l.cost/100),0);
  const buffer=Math.round(costs*reserve/10000);
  const sales=mode==='internal'?0:mode==='fixed'?fixed:lines.reduce((n,l)=>n+Math.round(l.quantity*l.sale/100),0);
  return {costs,buffer,total:costs+buffer,sales,margin:sales-costs-buffer};
}

/** Instantiate a saved menu without sharing IDs, groups or notebook pages across projects. */
export function instantiateMenu(template, title, scope, allowed, newId){
  const pages=template.modules.filter(m=>m.type!=='group'&&allowed(m.type));
  const groups=template.modules.filter(m=>m.type==='group'&&pages.some(page=>page.folder===m.id));
  const keepStructure=groups.length>0;
  const wrapper=!keepStructure&&pages.length>1?{id:newId(),type:'group',title,scope,folder:''}:null;
  const ids=new Map([...groups,...pages].map(m=>[m.id,newId()]));
  const modules=wrapper?[wrapper]:[];
  const seed=[];
  for(const entry of template.modules){
    if(!ids.has(entry.id))continue;
    const id=ids.get(entry.id);
    const folder=ids.get(entry.folder)||wrapper?.id||'';
    const rename=!keepStructure&&!wrapper||keepStructure&&groups.length===1&&entry.type==='group';
    modules.push({...entry,id,folder,title:rename?title:entry.title,scope:folder?'':scope,
      ...(entry.views?{views:[...entry.views]}:{})});
    const text=template.texts?.find(row=>row.page===entry.id);
    if(text&&entry.type!=='group')seed.push({page:id,body:text.body,...(text.blockOrder?{blockOrder:[...text.blockOrder]}:{})});
  }
  return {modules,seed,first:ids.get(pages[0]?.id)};
}


/** Move a page relative to a sibling, or append it to the given group. */
export function moveMenuEntry(entries,id,folder='',before=''){
  const source=entries.find(m=>m.id===id);
  if(!source||id==='charter'||id===before)return entries;
  if(folder&&(source.type==='group'||!entries.some(m=>m.id===folder&&m.type==='group')))return entries;
  const rest=entries.filter(m=>m.id!==id);
  const position=before?rest.findIndex(m=>m.id===before&&(m.folder||'')===folder):rest.length;
  if(position<0)return entries;
  rest.splice(position,0,{...source,folder});
  return rest;
}


// Suggest a draft only. A user must confirm the schedule and data access.
export function agentJobIntent(prompt){
 const text=prompt.trim().toLocaleLowerCase('de');
 const weekday=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'].findIndex(day=>new RegExp('\\b'+day+'s?\\b').test(text));
 const weekly=weekday>=0||/wöchentlich|jede woche/.test(text);
 const daily=/täglich|jeden tag|jeden morgen|jeden abend/.test(text);
 const at=text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)||text.match(/\b([01]?\d|2[0-3])\.([0-5]\d)\s*uhr\b/)||text.match(/\b([01]?\d|2[0-3])\s*uhr\b/)||text.match(/\bum\s+([01]?\d|2[0-3])\b/);
 const match=text.match(/(\d+(?:[,.]\d+)?)\s*(?:%|prozent)/);
 const limit=match?Number(match[1].replace(',','.')):null;
 const budget=/budget|kosten|ausgaben/.test(text);
 const warn=budget&&/warne mich|warn mich|alarmiere|überwache|benachrichtige|informiere mich|melde (?:dich|mir)|sobald/.test(text);
 const report=/bericht|report|zusammenfassung|überblick|übersicht/.test(text);
 const job=warn||budget&&!report&&(limit!==null||/prüf|kontroll/.test(text));
 const requested=!/^(?:welch|wie |was |wann |warum |wer |gibt es |ist |sind )/.test(text)&&(warn||/\bjob\b|regelmäßig|wöchentlich|jede woche|jeden (?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|\b(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)s\b/.test(text)||daily||job&&limit!==null&&/prüf|kontroll/.test(text));
 const sources=[...(/risik/.test(text)?['risks']:[]),...(/anforder/.test(text)?['requirements']:[]),...(budget?['budget']:[]),...(/notiz|projektauftrag/.test(text)?['notes']:[])];
 if(!sources.length||/aufgaben|arbeitspaket|item|termin|meilenstein|projektstatus|statusbericht/.test(text))sources.unshift('items');
 return {requested,kind:job?'job':'report',period:weekly?'weekly':daily?'daily':job?'event':'manual',weekday:weekday<0?1:weekday,
  hour:at?Number(at[1]):9,minute:Number(at?.[2]||0),limit,sources};
}
export function budgetSnapshot(p){
 const totals=projectBudget(p);
 const base=totals.approved||totals.planned||totals.target;
 return {base,actual:totals.actual,used:base>0?Math.round(totals.actual/base*10000)/100:null};
}


// Separate the text runs around live project views without embedding their data.
// Legacy notebooks store one text section after each view. Once reordered,
// text keeps its original key even if the neighbouring view changes.
export function paperOrder(views,order){
 if(!order)return [...(views.includes('properties')?['properties']:[]),'text:',...views.filter(k=>k!=='properties').flatMap(k=>[k,'text:'+k])];
 const result=order.filter(k=>k.startsWith('text:')||views.includes(k));
 for(const key of views)if(!result.includes(key))result.push(key);
 return result;
}
export function paperRuns(body,keys){
 const parts=body.split(/<!--gridpm:([a-z0-9]*)-->/g);
 const runs=new Map([['',parts[0]]]);
 let anchor='';
 for(let i=1;i<parts.length;i+=2){
  if(!parts[i]||keys.includes(parts[i]))anchor=parts[i];
  const before=runs.get(anchor)||'';
  runs.set(anchor,before+(before&&parts[i+1]?'<br>':'')+parts[i+1]);
 }
 return runs;
}
export function paperBody(runs){
 return runs.map(([key,html],index)=>html&&(key||index)?'<!--gridpm:'+key+'-->'+html:html).join('');
}


export function classicEntries(project){
 const order=new Map((project.backlogOrder||[]).map((id,index)=>[id,index]));
 return project.items.filter(i=>!i.archivedAt&&['task','work_package'].includes(i.type)&&(!i.status||i.status==='todo'))
  .sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity));
}

export const focusMs=25*60_000,restMs=5*60_000;
// Derive the pause at the deadline, even when the browser slept through it.
export function focusTimer(timer,now=Date.now()){
 if(!timer?.focusUntil||timer.stopped||timer.pausedAt||now<timer.focusUntil)return timer;
 return {...timer,pausedAt:new Date(timer.focusUntil).toISOString(),restUntil:timer.focusUntil+restMs};
}
export function timerElapsed(timer,now=Date.now()){
 timer=focusTimer(timer,now);
 if(!timer)return 0;
 const end=timer.stopped||timer.pausedAt;
 return Math.max(0,(end?Date.parse(end):now)-Date.parse(timer.started)-(timer.pausedMs||0));
}
export function timerChoices(project,actor){
 return project.closedAt?[]:project.items.filter(i=>!i.archivedAt&&['work_package','task'].includes(i.type)&&[i.assignee,i.responsible].includes(actor));
}

export const proposition={
 headline:'Vom leeren Blatt',accent:'zum Projektplan.',
 description:'Verbinde Aufgaben auf einer freien Fläche. Dein Team arbeitet in Kanban, du siehst den Fortschritt direkt im Grid. Budget und Zeitplanung ergänzt ihr bei Bedarf.'
};

export function demoPlans(data){
 for(const p of data.projects){
  const scrum=p.method==='agile';
  const pages=scrum?['Backlog','Kanban','Canvas','notes','risks','Dashboard','summary']:['Canvas','Kanban','Gantt','notes','finances','risks','Dashboard','summary'];
  const labels={summary:'Management Summary',Canvas:'Grid',notes:'Teamnotizen',finances:'Budget',Dashboard:'Projektübersicht',risks:'Risiken'};
  p.modules=pages.map(type=>({type,id:type,title:labels[type]||type,scope:'',folder:'',views:type==='notes'?[]:['native']}));
  if(!scrum){
   const work=p.items.find(i=>i.id==='portal');
   if(work)work.activity=['Arbeitspaket angelegt','Termin festgelegt','Umsetzung begonnen'].map((action,j)=>({
    action,actor:'amir',at:new Date(Date.now()-(3-j)*3600000).toISOString()
   }));
  }
  const titles=scrum?['Retourenlabel per QR-Code','Abholung im Kundenkonto buchen','Teilrückerstattung anzeigen','Umtausch statt Erstattung anbieten','Barcode im Store scannen','Rückgabegrund auswerten','Lieferstatus synchronisieren','Dubletten erkennen','Mobile Ansicht testen','Barrierefreiheit prüfen','Erstattung bestätigen','Retourenquote im Dashboard zeigen']:
   ['Pilotfilialen auswählen','Verkaufsflächen vermessen','Materialmuster prüfen','Ladenbau beauftragen','Lieferfenster abstimmen','Kassensystem testen','Team vor Ort schulen','Pressebilder abnehmen','Sortiment einpflegen','Schaufenster einrichten','Eröffnungsaktion planen','Kundenfeedback auswerten'];
  const epic=p.items.find(i=>i.type==='epic'),sprint=p.items.find(i=>i.type==='sprint');
  const docs=p.documents??=[];
  docs.push({page:'notes',noteTitle:'Teamrunde',body:scrum?'<h2>Sprint-Planung</h2>Im nächsten Sprint testen wir die Rückgabe mit QR-Code in zwei Filialen.':'<h2>Start der Pilotphase</h2>Das Team prüft die Ladenflächen vor der Bestellung. Die Lieferung stimmen wir mit den Filialleitungen ab.'});
  titles.forEach((title,j)=>{
   const id='example-'+j,assigned=data.people[j%data.people.length].id;
   const item={id,title,type:scrum?'user_story':'work_package',status:['done','in_progress','todo','todo','blocked','todo'][j%6],dueOn:'2027-04-'+String(5+j*2).padStart(2,'0')};
   if(scrum){item.assignee=assigned;item.epicId=epic.id;if(j<5)item.sprintId=sprint.id}
   else{
    item.responsible=assigned;
    item.canvasPositions={2:{x:52+(j%3)*390,y:1100+Math.floor(j/3)*220}};
    if(j%3)p.links.push({source:'example-'+(j-1),target:id,type:'blocks'});
   }
   if(!scrum&&[4,5].includes(j))item.startsOn=item.dueOn;
   if(j===(scrum?4:9))item.risks=[{id:'delivery',text:scrum?'Scanner-Testgerät fehlt noch.':'Die Spedition hat das Zeitfenster noch nicht bestätigt.',by:'lea',at:new Date(Date.now()-86400000).toISOString(),delay:3,resolved:false}];
   p.items.push(item);
  });
  if(!scrum){
   p.deadline='2027-04-27';
   const charter=p.items.find(i=>i.type==='charter');
   if(charter)charter.deadline=p.deadline;
   p.items.push({id:'store-opening',type:'milestone',title:'Filialeröffnung Hamburg',status:'todo',
    assignee:'lea',dueOn:'2027-04-16',canvasPositions:{2:{x:1222,y:1320}}});
   p.links.push({source:'example-5',target:'store-opening',type:'blocks'});
  }
 }
 return data;
}


export function demoChoices(){
 const paths=[
  ['launch&view=Canvas','Classic','Circular Launch DACH','Plane den Filialstart vom Ladenbau bis zur Freigabe.','Grid öffnen'],
  ['portal-scrum&view=Backlog','Scrum','Retourenportal','Priorisiere User Stories und plane den nächsten Sprint.','Backlog öffnen'],
  ['','Eigenes Projekt','Mit einer Idee starten','Der Assistent begleitet dich. Du kannst jederzeit selbst übernehmen.','Projekt anlegen']
 ];
 return '<section class="jp-demo"><div class="jp-kicker">Interaktive Demo</div><h1>Wo möchtest du anfangen?</h1><div class="jp-options">'+paths.map(([url,label,name,copy,cta],j)=>
 '<a href="/demo/spielen?'+(url?'project='+url:'setup=1')+'"><div aria-hidden="true" class="jp-art art-'+j+'"><i></i><i></i><i></i><i></i></div><div class="jp-kicker">'+label+'</div><h2>'+name+'</h2><p>'+copy+'</p><strong>'+cta+' →</strong></a>').join('')+
 '</div><p>Die Demo verwendet Beispieldaten und verschickt keine E-Mails. Beim Schließen oder nach 30 Minuten Inaktivität endet die Sitzung.</p></section>';
}

// Index the same three prerequisite types checked at completion.
// Paths end at completed work. Dates are observations, never rescheduled here.
export function openPlan(project){
 const byId=new Map(project.items.filter(i=>!i.archivedAt).map(i=>[i.id,i]));
 const before=new Map(),after=new Map(),missing=new Set();
 function connect(source,target,approval=false){
  const from=byId.get(source),to=byId.get(target);
  if(!to||to.status==='done'||source===target)return;
  if(!from){if(approval)missing.add(target);return}
  if(approval?from.approval?.decision==='approved':from.status==='done')return;
  if(!before.has(target))before.set(target,new Set());
  if(!after.has(source))after.set(source,new Set());
  before.get(target).add(from);
  after.get(source).add(to);
 }
 for(const l of project.links||[])if(l.type==='blocks')connect(l.source,l.target);
 for(const i of byId.values()){
  for(const id of i.requiredApprovalIds||[])connect(id,i.id,true);
  if(i.type==='milestone')for(const id of i.deliverableIds||[])connect(id,i.id);
 }
 function chain(id,index){
  const found=new Set([id]),queue=[id],result=[];
  for(const key of queue)for(const item of index.get(key)||[]){
   if(found.has(item.id))continue;
   found.add(item.id);queue.push(item.id);result.push(item);
  }
  return result;
 }
 return {before,after,missing,upstream:id=>chain(id,before),downstream:id=>chain(id,after)};
}

export function reviewState(data,item,plan){
 if(item.archivedAt||item.status==='done'||item.approval?.decision!=='pending')return null;
 const person=activeApprovalStep(data,item)?.personId;
 if(!person)return null;
 return {person,ready:!plan.before.has(item.id)&&!plan.missing.has(item.id)};
}

export function recentWork(items,now){
 const changes=[];
 for(const item of items){
  if(item.archivedAt)continue;
  const events=[...(item.activity||[]),...(item.approval?.history||[]),...(item.risks||[]).flatMap(r=>[
   {at:r.at,action:'Risiko gemeldet'},
   ...(r.changes||[]).map(change=>({at:change.at,action:change.kind==='applied'?'Lieferverzug übernommen':change.kind==='confirmed'?'Lieferverzug bestätigt':change.resolved?'Risiko geschlossen':'Risiko wieder geöffnet'}))
  ])];
  for(const event of events){
   const at=Date.parse(event.at);
   if(!Number.isFinite(at)||at>now||at<now-7*86400000)continue;
   const action=({approved:'Freigegeben',review_requested:'Prüfung angefordert',changes_requested:'Nacharbeit angefordert'})[event.decision]||event.action;
   if(action)changes.push({item,action,at});
  }
 }
 return changes.sort((a,b)=>b.at-a.at);
}

export function myFocus(data,projects,actor,today){
 const rows=[];
 for(const p of projects){
  if(p.closedAt)continue;
  const plan=openPlan(p);
  for(const item of p.items){
   if(item.archivedAt||item.status==='done'||item.approval?.decision==='approved')continue;
   const review=reviewState(data,item,plan);
   if(review?.person!==actor&&![item.assignee,item.responsible,item.projectLead].includes(actor))continue;
   const due=item.dueOn||item.endsOn;
   const decision=review?.person===actor&&review.ready;
   const waiting=plan.before.get(item.id)?.values().next().value;
   const blocked=!!waiting||plan.missing.has(item.id)||item.status==='blocked';
   const rank=decision?0:due&&due<today?1:due===today?2:blocked?3:4;
   rows.push({p,item,due,rank,decision,blocked,waiting});
  }
 }
 return rows.sort((a,b)=>a.rank-b.rank||(a.due||'z').localeCompare(b.due||'z'));
}

// A what-if scenario for one delivery. Never move committed dates or add
// the same delay twice when a calendar date was also supplied.
export function deliveryImpact(p,source,risk,plan=openPlan(p)){
 const due=source.dueOn||source.endsOn;
 const earliest=risk.confirmed?.date||risk.date||(due&&risk.delay?scheduleDate(scheduleDay(due)+risk.delay):null);
 const following=plan.downstream(source.id);
 const scope=[source,...following];
 const ids=new Set(scope.map(i=>i.id));
 const scenario={items:scope.map(i=>({...i,requiredApprovalIds:i.requiredApprovalIds?.filter(id=>ids.has(id)),
   deliverableIds:i.deliverableIds?.filter(id=>ids.has(id))})),
  links:(p.links||[]).filter(l=>ids.has(l.source)&&ids.has(l.target))};
 // Keep unrelated prerequisites out of this lower bound. Unknown durations
 // must not turn into a concrete commitment.
 function forecast(end){
  scenario.items[0]={...scenario.items[0],startsOn:end,dueOn:end,endsOn:end,status:'in_progress'};
  return projectSchedule(scenario,'0001-01-01').forecast;
 }
 const baseline=earliest&&due?forecast(due):null;
 const estimate=earliest?forecast(earliest):null;
 const targets=following.map(item=>{
  const date=item.dueOn||item.endsOn;
  const end=estimate?.get(item.id)?.end;
  const before=baseline?.get(item.id)?.end;
  const later=Number.isFinite(end)&&(!baseline||end>before);
  return {item,date,forecast:later&&date&&end>scheduleDay(date)?scheduleDate(end):null,
   unknown:!date||!Number.isFinite(end)||!!baseline&&!Number.isFinite(before)};
 });
 return {source,risk,due,earliest,targets};
}

export function deliveryAlerts(data,p,actor,plan=openPlan(p)){
 if(p.closedAt||!actor||!canReadProject(data,p,actor))return [];
 const lead=p.items.find(i=>i.type==='charter'&&!i.archivedAt)?.projectLead;
 const owns=i=>[i.assignee,i.responsible,activeApprovalStep(data,i)?.personId].includes(actor);
 const result=[];
 for(const item of p.items){
  if(item.archivedAt)continue;
  for(const risk of item.risks||[]){
   if(!risk.delay&&!risk.date)continue;
   const targets=plan.downstream(item.id);
   const mine=targets.find(owns);
   if(actor!==lead&&!owns(item)&&risk.by!==actor&&!mine)continue;
   result.push({item,risk,mine,lead:actor===lead});
  }
 }
 return result;
}

// A binding plan uses the entire dependency graph. A confirmed delivery is
// the input date, not permission to complete the source or its successors.
export function deliveryRole(p,item,risk,actor){
 if(!actor||!item||!risk||(!risk.delay&&!risk.date)||p.closedAt||risk.resolved||item.archivedAt||item.status==='done'||
   ['charter','budget','stakeholders'].includes(item.type)||item.approval?.decision==='approved')return '';
 if(p.items.find(i=>i.type==='charter'&&!i.archivedAt)?.projectLead===actor)return 'lead';
 return !risk.confirmed&&[risk.by,item.assignee,item.responsible].includes(actor)?'reporter':'';
}

export function deliveryRevision(p,source,date){
 const due=i=>i.dueOn||i.endsOn||'';
 const old=due(source);
 const valid=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&scheduleDate(scheduleDay(value))===value;
 if(!valid(date)||old&&date<=old||source.startsOn&&date<source.startsOn)
  return {error:old?'Wähle ein Lieferdatum nach dem bisherigen Termin.':'Prüfe das Lieferdatum.'};
 const graph=openPlan(p);
 const before=graph.before.get(source.id)||[];
 const point=['milestone','approval'].includes(source.type);
 if([...before].some(i=>due(i)&&(point?due(i)>date:due(i)>=date)))
  return {error:'Das Lieferdatum kollidiert mit einer offenen Vorarbeit.'};
 const simulation={...p,items:p.items.map(i=>i.id===source.id?{...i,status:'done',completedOn:date}:i)};
 const predicted=projectSchedule(simulation,'0001-01-01').forecast;
 const changes=[],manual=[];
 const add=(i,start,end)=>changes.push({id:i.id,title:i.title,start:i.startsOn||'',end:due(i),newStart:start||'',newEnd:end});
 add(source,source.startsOn,date);
 for(const i of graph.downstream(source.id)){
  const next=predicted.get(i.id);
  if(!valid(due(i))||!Number.isFinite(next?.end)||graph.missing.has(i.id)||
     i.type==='charter'||i.approval?.decision==='approved'||i.sprintClosure){
   manual.push({id:i.id,title:i.title});continue;
  }
  if(next.end<=scheduleDay(due(i)))continue;
  const start=i.startsOn&&i.status!=='in_progress'&&i.type!=='milestone'?scheduleDate(next.start):i.startsOn;
  const end=scheduleDate(next.end);
  if(!valid(end)||start&&!valid(start))return {error:'Der neue Termin liegt außerhalb des gültigen Datumsbereichs.'};
  add(i,start,end);
 }
 return {changes,manual,exceeds:!!p.deadline&&changes.some(c=>c.newEnd>p.deadline)};
}
