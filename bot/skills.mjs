import {hours,skillForecast} from '../public/capacity.js';
import {budgetLead,canReadProject,companyCan,projectPeople} from '../public/project-data.js';
import {buildMessages,version} from './prompts.mjs';
import {capacityAnswer,capacityQuestion,planningPeriod} from './capacity.mjs';

export const skills=Object.freeze([
  {id:'planning',title:'Entwurf',match:/\b(anlegen|erstellen|aufsetzen|ändere|verschiebe|erstell\w*|aktualisiere|speichere|lösche|setze|leg[e]?)\b/i},
  {id:'budget',title:'Kompetenzbudget',match:/budgetwarn|kompetenzbudget|budgetüberschreit|über.{0,16}budget|budget.{0,32}(überschr|überzog|risik|kompetenz)|mehrkosten|kompetenz.{0,40}budget/i},
  {id:'capacity',title:'Kapazitätsplanung',right:'botCapacity',test:capacityQuestion},
  {id:'ownership',title:'Zuständigkeiten',match:/verantwortlich|zuständig|wer (bearbeitet|betreut|kümmert|übernimmt|leitet)|wem .*zugewiesen/i},
  {id:'risks',title:'Risiken',match:/risik|gefährdet|kritischer weg|warum|wieso|blockiert|blockade/i},
  {id:'status',title:'Projektstatus',match:/projektstatus|statusbericht|projektübersicht|projektvergleich|projekte.*tabelle|tabelle.*projekte|wie (laufen|stehen) (die|meine|unsere) projekte|wie steht es um|portfolio|^(status|überblick|zusammenfassung)[?.! ]*$|projekt.*zusammenfass|zusammenfassung .*projekt/i},
  {id:'analysis',title:'Projektfrage',test:()=>true}
]);
export function route(question,previous=[]){
  const last=previous.at(-1);
  const budget=skills.find(s=>s.id==='budget');
  if(last?.skill==='budget'&&/^(warum|wieso|welche (aufgaben|items)|was (ist der grund|trägt))/i.test(question))return budget;
  if(last?.skill==='capacity'&&/^(und |wie sieht es |was ist mit )/i.test(question)&&!budget.match.test(question)&&!/(projekt|status|aufgabe|risik|block|verantwort|zuständig)/i.test(question))return skills.find(s=>s.id==='capacity');
  return skills.find(s=>s.test?s.test(question):s.match.test(question));
}
export function authorizedData(data,actor,scope,assert){
  assert(companyCan(data,actor,'gridbot')&&data.people.some(p=>p.id===actor),403,'Deine Rolle darf GridBot nicht verwenden.');
  const projects=data.projects.filter(p=>canReadProject(data,p,actor)&&(!scope||p.id===scope));
  assert(!scope||projects.length===1,403,'Kein Zugriff auf dieses Projekt.');
  const ids=new Set(projects.map(p=>p.id));
  const members=scope?new Set(projectPeople(data,projects[0]).map(p=>p.id)):null;
  const people=members?data.people.filter(p=>members.has(p.id)):data.people;
  return {...data,projects,people,calendar:(data.calendar||[]).filter(c=>ids.has(c.projectId)||!scope&&!c.projectId),
    absences:(data.absences||[]).filter(a=>!members||members.has(a.personId))};
}
export function facts(data,scope,question){
  const projects=data.projects.filter(p=>!scope||p.id===scope);
  const items=projects.flatMap(p=>p.items.filter(i=>!i.archivedAt));
  const members=new Set(items.flatMap(i=>[i.assignee,i.responsible,i.projectLead,...(i.stakeholderIds||[])]));
  const people=data.people.filter(p=>!scope||members.has(p.id));
  const terms=question.toLowerCase().split(/\W+/).filter(w=>w.length>3);
  const rank=s=>terms.reduce((n,w)=>n+Number(s.toLowerCase().includes(w)),0);
  const tasks=projects.flatMap(p=>{
    const visible=p.items.filter(i=>!i.archivedAt);
    const titles=new Map(visible.map(i=>[i.id,i.title]));
    const dependencies=new Map();
    for(const l of p.links||[]){
      if(l.type!=='blocks')continue;
      if(!dependencies.has(l.target))dependencies.set(l.target,new Set());
      dependencies.get(l.target).add(l.source);
    }
    return visible.map(i=>({
      project:p.id,title:i.title,type:i.type,status:i.status,assignee:i.assignee,responsible:i.responsible,lead:i.projectLead,critical:i.criticalPath,
      start:i.startsOn,end:i.dueOn||i.endsOn||i.deadline,flags:i.flags,
      prerequisites:[...new Set([...(i.requiredApprovalIds||[]),...(dependencies.get(i.id)||[])])].map(id=>titles.get(id)).filter(Boolean)
    }));
  }).sort((a,b)=>rank(b.title)-rank(a.title));
  const summary=projects.map(p=>{
    const active=p.items.filter(i=>!i.archivedAt);
    return {id:p.id,title:p.title,health:p.closedAt?'Abgeschlossen':p.health==='off_track'?'Off Track (nicht im Plan)':p.health==='on_track'?'On Track (im Plan)':'unbekannt',blocked:active.filter(i=>i.status==='blocked').length,deadline:p.deadline,closed:p.closedAt,
      total:active.length,done:active.filter(i=>i.status==='done').length};
  });
  return {today:data.asOf||new Date().toISOString().slice(0,10),scope:scope||'Alle sichtbaren Projekte',
    projects:summary,people:people.map(({id,name})=>({id,name})),tasks};
}

const germanDate=value=>new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(value+'T12:00Z'));
function blockers(project){
  return project.items.filter(i=>!i.archivedAt&&i.status==='blocked').sort((a,b)=>
    Number(!!b.criticalPath)-Number(!!a.criticalPath)||(a.dueOn||'9999').localeCompare(b.dueOn||'9999'));
}
function statusReport(data,context){
  const active=data.projects.filter(p=>!p.closedAt);
  const attention=active.filter(p=>p.health==='off_track'||blockers(p).length)
    .sort((a,b)=>Number(b.health==='off_track')-Number(a.health==='off_track')||
      (blockers(a)[0]?.dueOn||'9999').localeCompare(blockers(b)[0]?.dueOn||'9999'));
  const focus=attention[0]||active[0]||data.projects[0];
  const visual={kind:'projects',rows:context.projects.map(p=>({projectId:p.id,name:p.title,
    status:p.closed?'Abgeschlossen':p.health.startsWith('Off')?'Nicht im Plan':p.health.startsWith('On')?'Im Plan':'Unbekannt',
    done:p.done,total:p.total,blocked:p.blocked}))};
  const lines=[];
  if(!focus)lines.push('Ich sehe keine Projekte, für die ich einen Status zusammenfassen kann.');
  else if(!active.length)lines.push(data.projects.length===1?'**'+focus.title+'** ist abgeschlossen.':'Alle sichtbaren Projekte sind abgeschlossen.');
  else if(!attention.length){
    const unknown=active.filter(p=>p.health!=='on_track');
    lines.push(unknown.length?'Es gibt keine gemeldeten Blockaden. Für '+unknown.map(p=>p.title).join(', ')+' fehlt eine eindeutige Statusangabe.':
      active.length===1?'**'+focus.title+'** liegt im Plan. Es sind keine Blockaden gemeldet.':
      'Alle '+active.length+' laufenden Projekte liegen im Plan. Es sind keine Blockaden gemeldet.');
    const next=active.flatMap(p=>p.items.filter(i=>!i.archivedAt&&i.status!=='done'&&i.dueOn).map(i=>({i,p}))).sort((a,b)=>a.i.dueOn.localeCompare(b.i.dueOn))[0];
    if(next)lines.push('**'+(next.i.dueOn<context.today?'Überfällig':'Nächster Termin')+'**\n„'+next.i.title+'“ in '+next.p.title+' am '+germanDate(next.i.dueOn)+'.');
  }else{
    const first=blockers(focus)[0];
    lines.push('**'+focus.title+'** '+(focus.health==='off_track'?'liegt nicht im Plan.':'braucht Aufmerksamkeit.')+
      (first?' „'+first.title+'“ ist blockiert'+(first.criticalPath?' und liegt auf dem kritischen Weg':'')+'.'+(first.dueOn?' Zieltermin ist der '+germanDate(first.dueOn)+'.':''):''));
    const other=attention.slice(1,4).map(p=>{
      const blocked=blockers(p)[0];
      return '- **'+p.title+'** '+(p.health==='off_track'?'liegt ebenfalls nicht im Plan':p.health==='on_track'?'liegt im Plan':'hat keinen eindeutigen Projektstatus')+
        (blocked?', aber „'+blocked.title+'“ ist blockiert.':'.');
    });
    if(other.length)lines.push('**Außerdem wichtig**\n'+other.join('\n'));
    const rest=active.length-attention.length;
    if(rest||attention.length>4)lines.push([attention.length>4?'Weitere '+(attention.length-4)+' Projekte brauchen Aufmerksamkeit.':'',
      rest?(rest===1?'In einem weiteren laufenden Projekt gibt es':'In '+rest+' weiteren laufenden Projekten gibt es')+' keine gemeldeten Blockaden.':''].filter(Boolean).join(' '));
    const pending=focus.items.find(i=>!i.archivedAt&&first?.requiredApprovalIds?.includes(i.id)&&i.status!=='done'&&i.approval?.decision!=='approved');
    const owner=data.people.find(p=>p.id===(pending?.responsible||pending?.assignee||first?.assignee||first?.responsible));
    lines.push('**Mein Vorschlag**\n'+(first?'Kläre zuerst'+(owner?' mit '+owner.name+', ':', ')+(pending?'was für die Freigabe „'+pending.title+'“ noch fehlt.':'was „'+first.title+'“ blockiert und bis wann sich das lösen lässt.'):'Frag die Projektleitung, welcher Meilenstein gefährdet ist und welche Entscheidung sie braucht.'));
  }
  return {output:lines.join('\n\n'),visual,asOf:context.today,focus:focus?.id};
}

function riskBrief(data,question){
  const risks=data.projects.filter(p=>!p.closedAt).flatMap(p=>blockers(p).map(item=>({p,item})));
  const matches=risks.filter(({item})=>question.toLowerCase().includes(item.title.toLowerCase()));
  const priority=(matches.length?matches:risks).sort((a,b)=>Number(!!b.item.criticalPath)-Number(!!a.item.criticalPath)||
    (a.item.dueOn||'9999').localeCompare(b.item.dueOn||'9999'));
  if(!priority.length)return null;
  const lines=priority.slice(0,5).map(({p,item})=>{
    const blockers=new Set(p.links.filter(l=>l.type==='blocks'&&l.target===item.id).map(l=>l.source));
    const approvals=new Set(item.requiredApprovalIds||[]);
    const pending=p.items.filter(i=>!i.archivedAt&&i.status!=='done'&&
      (blockers.has(i.id)||approvals.has(i.id)&&i.approval?.decision!=='approved'));
    const next=pending[0];
    const person=data.people.find(r=>r.id===(next?.responsible||next?.assignee||item.responsible||item.assignee));
    const label=(data.projects.length>1?p.title+' / ':'')+item.title;
    const due=item.dueOn?' Zieltermin ist der '+germanDate(item.dueOn)+'.':'';
    const reason=pending.length?'Noch offen '+(pending.length===1?'ist ':'sind ')+pending.map(i=>'„'+i.title+'“').join(' und ')+'.':'Ein konkreter Grund ist nicht hinterlegt.';
    return '- **'+label+'** ist blockiert.'+due+' '+reason+(person?' Ansprechpartner für '+(next?'den offenen Schritt':'das Item')+' ist '+person.name+'.':'');
  });
  const n=priority.filter(r=>r.item.criticalPath).length;
  const lead=n===1?'Eine Blockade liegt auf dem kritischen Weg.':n?n+' Blockaden liegen auf dem kritischen Weg.':'Ich würde zuerst die offenen Blockaden prüfen.';
  return {focus:priority[0].p.id,output:lead+'\n\n'+lines.join('\n')+'\n\n**Nächster Schritt**\nKläre zuerst, wann „'+priority[0].item.title+'“ weitergehen kann.'+
    (priority.length>5?' Ich habe die fünf dringendsten Blockaden aufgeführt.':'')};
}

export async function runSkill({data,actor,scope,question,previous,provider,model,assert}){
  const skill=route(question,previous);
  assert(!skill.right||companyCan(data,actor,skill.right),403,'Deine Rolle darf diese GridBot-Funktion nicht verwenden.');
  const last=previous.at(-1);
  const named=data.projects.filter(p=>p.title.length>=3&&question.toLowerCase().includes(p.title.toLowerCase())||p.projectNumber&&question.toUpperCase().split(/[^A-Z0-9-]+/).includes(p.projectNumber));
  const followUp=/\b(dort|dazu|dafür|diese[smnr]?|davon|dabei|hier|dann|genau)\b/i.test(question);
  const focus=scope||(named.length===1?named[0].id:!named.length&&followUp&&skill.id!=='capacity'?last?.focus:'')||'';
  const source=authorizedData(data,actor,focus,assert);
  const meta={skill:skill.id,label:skill.title,focus};
  if(skill.id==='budget')return {...meta,...budgetBrief(source,actor)};
  if(skill.id==='capacity'){
    const prior=previous.at(-2)?.content||'';
    const when=last?.skill==='capacity'&&!planningPeriod(data.asOf||new Date().toISOString().slice(0,10),question)?planningPeriod(data.asOf||new Date().toISOString().slice(0,10),prior):null;
    return {...meta,...capacityAnswer(source,focus,question,when)};
  }
  const context=facts(source,focus,question);
  if(skill.id==='status'){
    const report=statusReport(source,context);
    const warnings=source.projects.flatMap(p=>(p.budgetWarnings||[]).filter(w=>w.lead===actor&&!w.closedAt).map(w=>p.title+' · '+w.title+' (+'+hours(w.forecast-w.limit)+')'));
    if(warnings.length)report.output+='\n\n**Über Budget**\n- '+warnings.join('\n- ');
    return {...meta,...report};
  }
  if(skill.id==='risks'&&/risik|gefährdet|kritischer weg|blockiert|blockade/i.test(question)){
    const report=riskBrief(source,question);
    if(report)return {...meta,...report,asOf:context.today};
  }
  if(skill.id==='ownership'){
    const matches=context.tasks.filter(i=>question.toLowerCase().includes(i.title.toLowerCase())&&i.title.length>=4);
    if(matches.length===1){
      const item=matches[0];
      const who=source.people.find(p=>p.id===(item.assignee||item.responsible||item.lead));
      return {...meta,focus:item.project,asOf:context.today,output:who?'**'+who.name+'** '+(item.assignee?'bearbeitet':'verantwortet')+' „'+item.title+'“.':'Für „'+item.title+'“ ist keine zuständige Person eingetragen.'};
    }
  }
  const count=context.tasks.length;
  while(context.tasks.length&&JSON.stringify(context).length>13500)context.tasks.length=Math.floor(context.tasks.length*.8);
  context.partial=context.tasks.length<count;
  assert(JSON.stringify(context).length<=15000,400,'Bitte wähle ein einzelnes Projekt als Kontext.');
  const history=focus&&last?.focus!==focus?[]:previous;
  // No capacity figures or names from unrelated projects in the model payload.
  const relevant=new Set(context.tasks.flatMap(t=>[t.assignee,t.responsible,t.lead]));
  context.people=context.people.filter(p=>relevant.has(p.id));
  const messages=buildMessages(skill.id,context,history,question);
  let output;
  try{
    output=(await provider.complete({model,messages,signal:AbortSignal.timeout(150000)}))?.trim();
  }catch{
    assert(false,503,'Das Modell antwortet nicht. Prüfe die Verbindung und das gewählte Modell.');
  }
  assert(output,503,'Keine Antwort erhalten. Bitte versuche eine kürzere Frage.');
  return {...meta,label:model,promptVersion:version,output,asOf:context.today,partial:context.partial};
}

function budgetBrief(data,actor){
  const rows=[];
  let gaps=0,approved=0;
  for(const p of data.projects){
    if(p.closedAt)continue;
    const report=skillForecast(data,p);
    if(!report)continue;
    approved++;
    gaps+=report.gaps.length;
    for(const r of report.rows.filter(r=>r.delta>0)){
      const top=[...r.entries].sort((a,b)=>b.actual+b.open-a.actual-a.open)[0];
      rows.push({projectId:p.id,project:p.title,version:report.version,skill:r.title,
        forecast:r.forecast,limit:r.limit,delta:r.delta,extra:budgetLead(p)===actor?r.extra:null,
        itemId:top.item.id,item:top.item.title,open:top.open,actual:top.actual});
    }
  }
  rows.sort((a,b)=>b.delta-a.delta);
  const first=rows[0];
  const lines=[];
  if(first){
    lines.push('**'+first.project+'** liegt bei **'+first.skill+'** um '+hours(first.delta)+' über dem freigegebenen Budget von '+hours(first.limit)+' (V'+first.version+').');
    lines.push('Den größten Anteil hat „'+first.item+'“ mit '+hours(first.actual)+' Ist und '+hours(first.open)+' Restaufwand. '+
      (first.open?'Prüfe zuerst die Restschätzung für dieses Item.':'Prüfe zuerst die erfassten Stunden für dieses Item.'));
  }else lines.push(approved?'Bei den zugeordneten Stunden liegt keine Kompetenz über Budget.':'Für die ausgewählten laufenden Projekte liegt keine freigegebene Kalkulation vor.');
  if(gaps)lines.push('Die Prognose ist unvollständig. Bei '+gaps+' '+(gaps===1?'Item fehlt':'Items fehlt')+' eine Schätzung oder eine eindeutige Kompetenz.');
  return {output:lines.join('\n\n'),visual:{kind:'budget',rows}};
}
