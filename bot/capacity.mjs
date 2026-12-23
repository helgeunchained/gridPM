import {capacity,weekOf,hours} from '../public/capacity.js';
export function planningPeriod(today,question){
  const day=new Date(today+'T00:00:00Z');
  const iso=d=>d.toISOString().slice(0,10);
  if(/nächste\w* woche/i.test(question)){
    day.setUTCDate(day.getUTCDate()+7-(day.getUTCDay()+6)%7);
    const from=iso(day);
    day.setUTCDate(day.getUTCDate()+6);
    return {from,through:iso(day)};
  }
  if(/diese\w* woche/i.test(question))return weekOf(today);
  if(/heute/i.test(question))return {from:today,through:today};
  if(/(?:diese\w*|nächste\w*) monat/i.test(question)){
    const y=day.getUTCFullYear(),m=day.getUTCMonth()+Number(/nächste/i.test(question));
    return {from:iso(new Date(Date.UTC(y,m,1))),through:iso(new Date(Date.UTC(y,m+1,0)))};
  }
  const month='januar februar märz april mai juni juli august september oktober november dezember'.split(' ').findIndex(m=>new RegExp('\\b'+m+'\\b','i').test(question));
  if(month<0)return null;
  const year=Number(question.match(/\b20\d\d\b/)?.[0]||day.getUTCFullYear());
  return {from:iso(new Date(Date.UTC(year,month,1))),through:iso(new Date(Date.UTC(year,month+1,0)))};
}
export function capacityQuestion(question){
  return /auslastung|kapazität|verfügbar|verfügbarkeit|zeit für|hat .*zeit|freie? stunden|wer .*\bfrei\b|freie? kapazitäten|stunden .*frei|ausgelastet|verplant/i.test(question);
}
export function capacityAnswer(data,scope,question,previousPeriod){
  const asOf=data.asOf||new Date().toISOString().slice(0,10);
  const period=planningPeriod(asOf,question)||previousPeriod||weekOf(asOf);
  const project=data.projects.find(p=>p.id===scope);
  const source=project?{...data,projects:[project],calendar:data.calendar.filter(c=>c.projectId===scope)}:data;
  const {rows,unassigned}=capacity(source,period);
  const q=question.toLowerCase();
  const named=rows.filter(r=>q.includes(r.person.name.toLowerCase()));
  const selected=named.length?named:rows.filter(r=>!project||r.details.length||r.issues.length||project.items.some(i=>[i.assignee,i.responsible,i.projectLead].includes(r.person.id)));
  const visual={kind:'capacity',...period,rows:selected.map(r=>({personId:r.person.id,name:r.person.name,available:r.available,work:r.work,
    meeting:r.meeting,free:r.free,percent:r.percent,over:r.over.length,issues:r.issues.length}))};
  const ranked=selected.filter(r=>r.free!=null).sort((a,b)=>b.free-a.free);
  const equal=ranked.filter(r=>r.free===ranked[0].free);
  const output=[project?'Die Zahlen gelten nur für **'+project.title+'**. Für die Gesamtauslastung wähle „Unternehmen“.':'',
    ...(equal.length>1?[equal.length+' Personen haben rechnerisch jeweils '+hours(Math.abs(equal[0].free))+(equal[0].free<0?' Überlast.':' übrig.')]:ranked.slice(0,1).map(r=>'**'+r.person.name+'** hat '+hours(Math.abs(r.free))+(r.free<0?' Überlast.':' rechnerisch übrig.')+(r.over.length?' Einzelne Tage sind überplant.':''))),
    ranked.length<selected.length?'Für Personen ohne Wochenstunden fehlt die Berechnungsgrundlage.':'',
    !selected.length?'Keine zugeordneten Personen gefunden.':'',
    unassigned.length||selected.some(r=>r.issues.length)?'Vorläufige Werte. Es gibt offene Planungslücken oder nicht zugeordnete Arbeit.':''].filter(Boolean).join('\n');
  return {output,visual,asOf,partial:false};
}
