import {budgetDraft,canDraftBudget} from './budget.mjs';
import {randomUUID} from 'node:crypto';
import {canReadProject,canCreateProjectItem,companyCan} from '../public/project-data.js';

export const actions={
  budgetDraft:'Kalkulationsentwurf',task:'Aufgabe anlegen',status:'Status ändern',project:'Projekt anlegen'
};
const states={todo:'Offen',in_progress:'In Arbeit',blocked:'Blockiert',review:'Überprüfung',done:'Erledigt'};
const statusPatterns={in_progress:/\b(in arbeit|in bearbeitung|in progress|gestartet)\b/i,blocked:/\b(blockiert|gesperrt|blocked)\b/i,
  done:/\b(erledigt|abgeschlossen|fertig|done)\b/i,review:/überprüfung|review|in prüfung/i,todo:/\b(offen|todo|to do)\b/i};
const clean=s=>s.trim().replace(/^[\s:„“"»«]+|[\s„“"»«.!?,]+$/g,'').trim();
const plain=s=>s.toLowerCase().normalize('NFC');
const contains=(text,value)=>(' '+plain(text).replace(/[^\p{L}\d]+/gu,' ')+' ').includes(' '+plain(value).replace(/[^\p{L}\d]+/gu,' ').trim()+' ');
const quoted=s=>s.match(/[„“"«»]([^“”"«»]+)[“”"«»]/)?.[1]?.trim();
function names(q,people){
  const full=people.filter(p=>contains(q,p.name));
  return people.filter(p=>full.includes(p)||contains(q,p.name.split(' ')[0])&&
    !full.some(other=>other.name.split(' ')[0]===p.name.split(' ')[0]));
}
const days=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
function dates(text,today){
  const found=text.match(/\b(?:\d{4}-\d\d-\d\d|\d{1,2}\.\d{1,2}\.(?:\d{4})?|heute|morgen|übermorgen|(?:nächste\w* )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))\b\.?/gi)||[];
  return found.map(raw=>{
    const value=plain(raw);
    if(/^\d{4}-/.test(value))return value.slice(0,10);
    if(/^\d/.test(value)){
      const [d,m,y]=value.split('.');
      return [y||today.slice(0,4),m.padStart(2,'0'),d.padStart(2,'0')].join('-');
    }
    const start=new Date(today+'T12:00Z'),weekday=days.indexOf(value.split(' ').at(-1).replace('.',''));
    const offset=weekday<0?(value.startsWith('heute')?0:value.startsWith('morgen')?1:2):
      value.startsWith('nächst')?7-(start.getUTCDay()+6)%7+(weekday+6)%7:(weekday-start.getUTCDay()+7)%7;
    start.setUTCDate(start.getUTCDate()+offset);
    return start.toISOString().slice(0,10);
  });
}
function intent(q){
  if(/^(wie (?:ist|steht|laufen|geht|kann|würde)|was (?:ist|passiert)|erklär|warum|wer |welche )/i.test(q)||/\b(nicht|kein|keine)\b/i.test(q))return;
  if(/kalkulation|budget(entwurf|plan|version)|budget.*(version|entwurf)/i.test(q)&&/vorschl|schlag|erstell|anleg|leg[e]? |neu[e]? |entwurf|anpass|aktualisier/i.test(q))return 'budgetDraft';
  if(/(?:status (?:ändern|setzen)|(?:auf|als) (?:in arbeit|erledigt|blockiert|offen|fertig|überprüfung))/i.test(q))return 'status';
  if(/^(?:bitte )?(?:setze?|markiere?|ändere|verschiebe|stell[e]?)\b/i.test(q)&&!(/\bprojekt\b/i.test(q)&&/ auf[.!]?$/i.test(q)))return 'status';
  const create=/\b(anlegen|erstell\w*|anleg\w*|aufsetzen|setz\w* .*projekt.* auf|leg[e]?|start\w*|neu[e\w]*|einrichten|planen|mach\w*)\b/i.test(q);
  if(create&&/\b(aufgabe|task)\b/i.test(q))return 'task';
  if(create&&/\bprojekt\b/i.test(q)&&!/\bstatus\b/i.test(q))return 'project';
  if(/status ändern|status von|ändere .*status|\b(setze?|stell[e]?|markiere?|verschiebe|schließe|ändere)\b/i.test(q)||/^(aufgabe|task) .* (auf|als) /i.test(q))return 'status';
}
function parse(q,d,data,actor,scope){
  const f=d.fields,kind=d.kind,waiting=d.waiting;
  const projects=data.projects.filter(p=>!p.closedAt);
  const title=quoted(q);
  const marker=kind==='task'?q.match(/(?:aufgabe|task)[^:]*:\s*(.+)/i)?.[1]:null;
  const text=title?q.replace(title,''):q;
  const people=names(text,data.people);
  const today=data.asOf||new Date().toISOString().slice(0,10);
  const ds=dates(text,today);
  const projectMatches=projects.filter(p=>contains(q,p.title)||p.projectNumber&&contains(q,p.projectNumber));
  if(kind!=='project'){
    if(scope)f.projectId=scope;
    else if(projectMatches.length===1)f.projectId=projectMatches[0].id;
    else if(!f.projectId&&projects.length===1)f.projectId=projects[0].id;
  }
  if(kind==='status'){
    const state=Object.keys(states).find(k=>statusPatterns[k].test(text.split(/\s+(?:auf|als)\s+/i).at(-1)));
    if(state)f.status=state;
    const available=projects.filter(p=>!f.projectId||p.id===f.projectId).flatMap(p=>p.items
      .filter(i=>!i.archivedAt&&['task','work_package'].includes(i.type)).map(i=>({i,p})));
    const hits=available.filter(({i})=>title?plain(i.title)===plain(title):contains(q,i.title));
    if(hits.length===1){f.projectId=hits[0].p.id;f.itemId=hits[0].i.id;}
    else if(title||hits.length>1){delete f.itemId;}
    return;
  }
  const labelled=q.match(/(?:^|[,;\n]\s*)(?:titel|name|projektname)\s*[:=]\s*([^;\n]+)/i)?.[1];
  const base=q.match(kind==='task'?/\b(?:aufgabe|task)\b\s*(.*)/i:/\bprojekt\b\s*(.*)/i)?.[1];
  const guess=base?.replace(/^(?:namens|mit dem (?:titel|namen)|für mich)\s+/i,'').replace(/\s+(?:anlegen|erstellen|aufsetzen|an|auf)$/i,'')
    .split(/[,;\n]|\s+(?:für|bis|ab|vom|von|im projekt|in dem projekt|mit|als|zum|start|ziel|fällig|aufwand)\s+/i)[0];
  const afterColon=marker?.split(/[,;]|\s+(?:für|bis|ab|mit|im projekt)\s+/i)[0];
  const candidate=labelled||title||afterColon||(!waiting&&guess)|| (waiting==='title'?q:'');
  if(candidate&&(!waiting||waiting==='title'||labelled||kind==='task'&&title)&&!/^(für|bis|mit|im projekt|als|von|vom|ab|an|erstellen|anlegen|aufsetzen|agile?|classic|scrum|klassisch)\b/i.test(clean(candidate)))f.title=clean(candidate);
  if(/^(titel|name|projektname)\s*[:=]/i.test(q))f.title=clean(labelled||'');
  if(kind==='task'){
    if(people.length===1)f.person=people[0].id;
    if(/für mich|mir zuweisen/i.test(text))f.person=actor;
    if(/ohne (zuweisung|bearbeiter)/i.test(text))f.person='';
    if(people.length>1||(!people.length&&/\bfür\s+\p{Lu}/u.test(text)&&!/für mich/i.test(text)))d.unclear=true;
    if(people.length===1||/ohne (zuweisung|bearbeiter)/i.test(text))d.unclear=false;
    const effort=text.match(/(\d+(?:[.,]\d+)?)\s*(stunden?|std|h|pt|personentage?)\b/i);
    if(effort)f.hours=String(Number(effort[1].replace(',','.'))*(/^p/i.test(effort[2])?8:1));
    if(ds.length>1){f.startsOn=ds[0];f.dueOn=ds[1];}
    else if(ds.length)f[/\b(ab|start|beginn)\b/i.test(text)?'startsOn':'dueOn']=ds[0];
    return;
  }
  if(/\b(?:agil(?:e|es|en|er|em)?|scrum)\b/i.test(text))f.method='agile';
  else if(/klassisch|classic|wasserfall/i.test(text))f.method='classic';
  if(ds.length>=2){f.startsOn=ds[0];f.deadline=ds[1];}
  else if(ds.length)f[/\b(bis|ende|deadline|zieltermin)\b/i.test(text)||waiting==='deadline'?'deadline':'startsOn']=ds[0];
  const goal=q.match(/\b(?:projektziel|ziel)\s*(?:ist|:|=)\s*([^;\n]+)/i)?.[1];
  if(goal||waiting==='goal')f.goal=clean(goal||q);
  if(people.length&&(/team|mit |mitglieder/i.test(text)||waiting==='team'))f.memberIds=people.map(p=>p.id);
  if(/nur ich|nur mich|allein|ohne team|überspringen/i.test(text))f.memberIds=[];
  if(/projektleitung|projektleiter/i.test(text)&&people.length===1)f.projectLead=people[0].id;
}

export function preview({data,actor,scope,question,old,changes,revision,validate,assert}){
  const previous=old?.pending;
  const kind=previous?.kind||intent(question);
  if(!kind)return null;
  if(kind==='budgetDraft'){
    const matches=data.projects.filter(p=>p.projectNumber&&contains(question,p.projectNumber)||p.title.length>=3&&contains(question,p.title));
    const id=previous?.fields.projectId||scope||(matches.length===1?matches[0].id:matches.length?null:old?.messages.at(-1)?.focus);
    if(scope&&matches.length&&!matches.some(p=>p.id===scope))return {skill:kind,label:actions[kind],output:'Bitte wähle das genannte Projekt als Kontext.'};
    const p=data.projects.find(x=>x.id===id);
    if(changes)assert(previous&&typeof changes.comment==='string'&&changes.comment.trim()&&changes.comment.length<=2000,400,'Bitte gib einen Änderungsgrund an.');
    return budgetDraft(data,p,actor,revision,changes?.comment??previous?.fields.comment);
  }
  const d=previous?structuredClone(previous):{kind,fields:{},waiting:''};
  const f=d.fields;
  if(!previous&&kind==='status'&&/\b(sie|ihn|diese aufgabe|die neue aufgabe|diese)\b/i.test(question)&&!quoted(question)){
    const target=old?.messages.at(-1)?.result;
    if(target?.itemId){f.projectId=target.projectId;f.itemId=target.itemId;}
  }
  if(changes){
    assert(previous&&changes&&typeof changes==='object',400,'Kein Entwurf zum Bearbeiten.');
    const keys=kind==='project'?['title','method','startsOn','deadline','goal','projectLead','memberIds']:
      kind==='task'?['title','projectId','person','startsOn','dueOn','hours']:['projectId','itemId','status'];
    for(const k of keys)if(Object.hasOwn(changes,k)){
      const v=changes[k];
      assert(k==='memberIds'?Array.isArray(v)&&v.every(id=>data.people.some(p=>p.id===id)):typeof v==='string'&&v.length<=250,400,'Ungültige Eingabe.');
      f[k]=typeof v==='string'?v.trim():v;
    }
    d.unclear=false;
  }else if(!previous||!/^(ja|ok|bestätigen|bestätige|weiter|aktualisieren|erneut prüfen)[.!]?$/i.test(question))parse(question,d,data,actor,scope);
  if(scope&&kind!=='project')f.projectId=scope;
  const project=data.projects.find(p=>p.id===f.projectId&&!p.closedAt);
  const name=id=>data.people.find(p=>p.id===id)?.name;
  const item=project?.items.find(i=>i.id===f.itemId&&!i.archivedAt&&['task','work_package'].includes(i.type));
  const reply={label:actions[kind],skill:kind,focus:project?.id};
  const ask=(field,output)=>{
    const pending={kind,fields:f,waiting:field,unclear:!!d.unclear,token:randomUUID(),revision};
    return {...reply,output,pending};
  };
  if(kind==='project')assert(actor==='lea',403,'Dein Konto darf keine Projekte anlegen.');
  else if(!project)return ask('projectId','In welchem Projekt? Wähle es im Entwurf oder nenne den Projektnamen.');
  if(!changes&&scope&&kind!=='project'&&data.projects.some(p=>p.id!==scope&&contains(question,p.title)&&/im projekt|in projekt|für projekt/i.test(question)))
    return ask('correct','Das genannte Projekt weicht vom Chatkontext ab. Starte dafür einen neuen Chat mit dem passenden Projekt.');
  if(kind==='task')assert(canCreateProjectItem(data,project,actor),403,'Du darfst hier keine Aufgaben anlegen.');
  if(kind!=='status'&&(!f.title||f.title.length>180))return ask('title',kind==='project'?'Wie soll das Projekt heißen?':'Wie soll die Aufgabe heißen?');
  let command,rows;
  if(kind==='project'){
    if(!['classic','agile'].includes(f.method))return ask('method','Wie möchtest du arbeiten? Classic oder Agile?');
    if(!f.startsOn)return ask('startsOn','Wann startet das Projekt und bis wann soll es abgeschlossen sein?');
    if(!f.deadline)return ask('deadline','Was ist der Zieltermin?');
    if(!f.goal||f.goal.length>180)return ask('goal','Was soll am Ende erreicht sein? Formuliere das Projektziel in einem Satz.');
    if(!f.memberIds)return ask('team','Wer gehört ins Team? Nenne die Namen oder antworte mit „nur ich“. Die Projektleitung übernimmst zunächst du.');
    const projectLead=f.projectLead||actor;
    const memberIds=[...new Set([actor,projectLead,...f.memberIds])];
    assert(memberIds.every(name),400,'Bitte prüfe die Teammitglieder.');
    command={action:'create_project',title:f.title,method:f.method,startsOn:f.startsOn,deadline:f.deadline,goal:f.goal,projectLead,memberIds};
    rows=[['Projekt',f.title],['Methode',f.method==='agile'?'Agile':'Classic'],['Zeitraum',f.startsOn+' bis '+f.deadline],['Ziel',f.goal],['Leitung',name(projectLead)],['Team',memberIds.map(name).join(', ')],['Außerdem','Projektauftrag als Entwurf, Ziel und Kanal #allgemein. Keine Einladungen.']];
  }else if(kind==='task'){
    if(d.unclear||f.person&&!name(f.person))return ask('person','Wem soll ich die Aufgabe zuweisen? Wähle eine Person oder antworte mit „ohne Zuweisung“.');
    command={action:'create_item',type:'task',projectId:project.id,title:f.title,person:f.person||'',startsOn:f.startsOn||'',dueOn:f.dueOn||''};
    if(f.hours!=null&&f.hours!==''){
      assert(Number.isFinite(Number(f.hours))&&Number(f.hours)>=0,400,'Bitte prüfe die Stunden.');
      command.estimateMinutes=Math.round(Number(f.hours)*60);
    }
    rows=[['Projekt',project.title],['Aufgabe',f.title],['Bearbeitung',name(f.person)||'Nicht zugewiesen'],['Status','Offen'],['Start',f.startsOn||'Nicht festgelegt'],['Fällig',f.dueOn||'Nicht festgelegt'],['Schätzung',command.estimateMinutes==null?'Keine':(command.estimateMinutes/60).toLocaleString('de-DE',{maximumFractionDigits:2})+' h']];
  }else{
    if(!item)return ask('itemId','Welche Aufgabe oder welches Arbeitspaket meinst du? Wähle den Eintrag oder nenne den genauen Titel.');
    if(!Object.hasOwn(states,f.status)||item.status===f.status)return ask('status','Aktuell steht „'+item.title+'“ auf „'+states[item.status]+'“. Welchen neuen Status möchtest du?');
    command={action:'edit_core',projectId:project.id,itemId:item.id,status:f.status};
    rows=[['Projekt',project.title],[item.type==='task'?'Aufgabe':'Arbeitspaket',item.title],['Status',states[item.status]+' → '+states[f.status]]];
  }
  try{validate(command);}
  catch(error){
    if(!error.status||error.status===403)throw error;
    return ask('correct',error.message+' Bitte passe den Entwurf an.');
  }
  const result=ask('','Bitte prüfe die Angaben. Erst mit „Bestätigen“ wird die Änderung gespeichert.');
  Object.assign(result.pending,{command,rows});
  return result;
}

export function confirmDraft(thread,token,revision,data,actor,assert){
  const d=thread?.pending;
  assert(d?.command&&d.token===token,409,'Dieser Entwurf ist nicht mehr aktuell.');
  assert(companyCan(data,actor,'gridbot')&&thread.sources.every(id=>canReadProject(data,data.projects.find(p=>p.id===id),actor)),403,'Zugriff geändert.');
  assert(d.revision===revision,409,'Die Planung hat sich geändert. Bitte aktualisiere die Vorschau.');
  const cmd=d.command;
  if(cmd.action==='calc_save'){
    const p=data.projects.find(x=>x.id===cmd.projectId);
    assert(d.kind==='budgetDraft'&&canDraftBudget(data,p,actor),403,'Keine Berechtigung für Kalkulationen.');
    const fresh=budgetDraft(data,p,actor,revision,d.fields.comment).pending;
    assert(fresh&&JSON.stringify(fresh.rows)===JSON.stringify(d.rows),409,'Die Kalkulation hat sich geändert. Bitte aktualisiere die Vorschau.');
    assert(!thread.scope||thread.scope===p.id,403,'Projekt nicht verfügbar.');
    return fresh.command;
  }
  assert(['create_project','create_item','edit_core'].includes(cmd.action),400,'Aktion nicht unterstützt.');
  if(cmd.projectId){
    const p=data.projects.find(p=>p.id===cmd.projectId&&!p.closedAt);
    assert(p&&canReadProject(data,p,actor)&&(!thread.scope||thread.scope===p.id),403,'Projekt nicht verfügbar.');
  }
  return cmd;
}
