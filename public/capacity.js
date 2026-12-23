import {budgetBase,companyTags,entityTagIds} from './project-data.js';
import {scheduleDay as day,scheduleDate as date} from './schedule.js';
import {berlinDateTime,occurs,participants} from './planning.js';

export function weekOf(value,offset=0){
  const first=day(value)-(new Date(value+'T12:00Z').getUTCDay()+6)%7+7*offset;
  return {from:date(first),through:date(first+6)};
}
export function effortParts(project,item){
  const ids=new Set(project.links.filter(l=>l.type==='contains'&&l.source===item.id).map(l=>l.target));
  const tasks=item.type==='work_package'?project.items.filter(t=>ids.has(t.id)&&t.type==='task'&&!t.archivedAt):[];
  let allocated=0,actual=0,open=0;
  for(const t of tasks){
    allocated+=t.estimateMinutes??((t.remainingMinutes??0)+(t.actualMinutes??0));
    actual+=t.actualMinutes??0;
    open+=effortParts(project,t).own??0;
  }
  const estimate=item.estimateMinutes;
  const residual=estimate==null?null:Math.max(0,estimate-allocated);
  const own=item.status==='done'?0:item.remainingMinutes??(residual==null?null:Math.max(0,residual-(item.actualMinutes??0)));
  return {allocated,own,actual:actual+(item.actualMinutes??0),open:open+(own??0),tasks};
}
const workday=d=>((d+3)%7+7)%7<5;
function meetings(events,days){
  const slots=new Map();
  for(const event of events){
    const base=berlinDateTime(event.startsAt);
    const duration=(Date.parse(event.endsAt)-Date.parse(event.startsAt))/60000;
    const start=Number(base.slice(11,13))*60+Number(base.slice(14,16));
    for(const d of days){
      const windows=[];
      const first=duration>0?Math.max(day(base),d-Math.ceil(duration/1440)):d;
      for(let origin=first;origin<=d;origin++){
        if(!occurs(event,date(origin)))continue;
        const a=start-(d-origin)*1440,b=a+duration;
        if(!Number.isFinite(duration))windows.push(null);
        else if(b>0)windows.push([Math.max(0,a),Math.min(1440,b)]);
      }
      if(windows.length)for(const id of participants(event)){
        const key=id+':'+d;
        slots.set(key,[...(slots.get(key)||[]),...windows]);
      }
    }
  }
  return slots;
}
export function capacity(data,{from,through}){
  const days=[];
  for(let d=day(from);d<=day(through);d++)if(workday(d))days.push(d);
  const slots=meetings(data.calendar||[],days);
  const rows=data.people.map(person=>{
    const absent=d=>(data.absences||[]).some(a=>a.personId===person.id&&a.from<=date(d)&&a.through>=date(d));
    const perDay=person.weeklyHours==null?null:person.weeklyHours*12;
    const row={person,perDay,absent,available:perDay==null?null:0,away:0,meeting:0,work:0,details:[],issues:[],byDay:new Map()};
    for(const d of days){
      if(absent(d)){row.away+=perDay||0;continue;}
      if(perDay!=null)row.available+=perDay;
      let end=0,m=0;
      const events=slots.get(person.id+':'+d)||[];
      if(events.includes(null))row.issues.push('Termin ohne Endzeit am '+date(d));
      for(const [a,b] of events.filter(Boolean).sort((a,b)=>a[0]-b[0])){
        m+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b);
      }
      row.meeting+=m;
      row.byDay.set(d,m);
    }
    return row;
  });
  const unassigned=[];
  for(const project of data.projects.filter(p=>!p.closedAt)){
    for(const item of project.items){
      if(item.archivedAt||item.status==='done'||!['task','work_package'].includes(item.type))continue;
      const {own,tasks}=effortParts(project,item);
      if(own===0||own==null&&tasks.length)continue;
      const start=item.startsOn||item.dueOn,end=item.dueOn||start;
      if(start>through)continue;
      const row=rows.find(r=>r.person.id===(item.type==='task'?item.assignee:item.responsible));
      const label=project.title+' / '+item.title;
      if(!row){unassigned.push(label);continue;}
      if(!start||own==null||end<from){
        row.issues.push(label+' – '+(!start?'Termin fehlt':own==null?'Schätzung fehlt':'offen vor Zeitraum')+(own?' ('+hours(own)+')':''));
        continue;
      }
      const eligible=[];
      for(let d=day(start);d<=day(end);d++)if(workday(d)&&!row.absent(d))eligible.push(d);
      if(!eligible.length){row.issues.push(label+' – kein Arbeitstag ('+hours(own)+')');continue;}
      let minutes=0;
      eligible.forEach((d,i)=>{
        if(d<day(from)||d>day(through))return;
        const m=Math.floor(own/eligible.length)+Number(i<own%eligible.length);
        minutes+=m;
        row.byDay.set(d,(row.byDay.get(d)||0)+m);
      });
      if(minutes){
        row.work+=minutes;
        row.details.push({label,minutes,package:item.type==='work_package',id:item.id,project:project.id});
      }
    }
  }
  for(const r of rows){
    r.free=r.available==null?null:r.available-r.meeting-r.work;
    r.percent=r.available>0?Math.round(100*(r.meeting+r.work)/r.available):null;
    r.over=r.perDay==null?[]:[...r.byDay].filter(([,m])=>m>r.perDay).map(([d])=>date(d));
  }
  return {rows,unassigned};
}
export function hours(m){
  return m==null?'—':(m/60).toLocaleString('de-DE',{maximumFractionDigits:2})+' h';
}

function skillResolver(data,project,limits=new Map()){
  const skills=new Map(companyTags(data).filter(t=>t.kind==='competency').map(t=>[t.id,t.name]));
  const people=new Map(data.people.map(p=>[p.id,p]));
  const parents=new Map(project.links.filter(l=>l.type==='contains').map(l=>[l.target,l.source]));
  const packages=new Map(project.items.filter(i=>i.type==='work_package'&&!i.archivedAt).map(i=>[i.id,i]));
  const tags=entry=>entry?[...new Set(entityTagIds(data,entry).filter(id=>skills.has(id)||limits.has(id)))]:[];
  return item=>{
    const personId=item.type==='task'?item.assignee:item.responsible;
    const direct=tags(item),person=tags(people.get(personId)),parent=tags(packages.get(parents.get(item.id)));
    let ids=direct.length?direct:person.length?person:parent;
    if(ids.length>1&&direct.length&&person.length){
      const matches=ids.filter(id=>person.includes(id));
      if(matches.length===1)ids=matches;
    }
    return {personId,ids,title:skills.get(ids[0])};
  };
}

// Original estimates include completed work. Actuals and remaining work
// belong to the forecast and must not change this calculation.
export function estimatedSkills(data,project){
  const resolve=skillResolver(data,project);
  const groups=new Map(),gaps=[];
  for(const item of project.items){
    if(item.archivedAt||!['task','work_package'].includes(item.type))continue;
    const tasks=item.type==='work_package'?effortParts(project,item).tasks:[];
    if(item.estimateMinutes==null){
      if(!tasks.length)gaps.push({item,reason:'Schätzung fehlt'});
      continue;
    }
    const minutes=Math.max(0,item.estimateMinutes-tasks.reduce((sum,t)=>sum+(t.estimateMinutes||0),0));
    if(!minutes)continue;
    const {ids,title}=resolve(item);
    if(ids.length!==1){
      gaps.push({item,reason:(ids.length?'Mehrere Kompetenzen':'Kompetenz fehlt')+' / '+hours(minutes)});
      continue;
    }
    const id=ids[0];
    if(!groups.has(id))groups.set(id,{id,title,minutes:0,entries:[]});
    const group=groups.get(id);
    group.minutes+=minutes;
    group.entries.push({item,minutes});
  }
  const rows=[...groups.values()].sort((a,b)=>a.title.localeCompare(b.title,'de'));
  for(const r of rows)r.quantity=Math.round(r.minutes/6)*10;
  return {rows,gaps};
}

// Compare the entire project with one approved version, independent of the
// visible capacity week. Quantities are hundredths of an hour, rates cents/h.
export function skillForecast(data,project){
  const base=budgetBase(project);
  if(!base)return null;
  const rows=new Map(),gaps=[];
  const resolve=skillResolver(data,project,rows);
  function row(id,title){
    if(!rows.has(id))rows.set(id,{id,title,limit:0,actual:0,open:0,entries:[]});
    return rows.get(id);
  }
  for(const l of base.lines||base.skillLimits||[]){
    if(l.kind!=='skill')continue;
    const r=row(l.id,l.title);
    r.limit+=l.quantity*60;
    r.rate=l.cost;
  }
  for(const item of project.items){
    if(item.archivedAt||!['task','work_package'].includes(item.type))continue;
    const {own,tasks}=effortParts(project,item);
    const actual=item.actualMinutes||0,open=own??0;
    const missing=own==null&&!tasks.length;
    if(!actual&&!open&&!missing)continue;
    const {personId,ids,title}=resolve(item);
    const entry={item,personId,actual,open};
    const reasons=[];
    if(missing)reasons.push('Schätzung fehlt');
    if(ids.length!==1)reasons.push(ids.length?'Mehrere Kompetenzen':'Kompetenz fehlt');
    if(reasons.length)gaps.push({...entry,reason:reasons.join(' / ')});
    if(ids.length!==1||!actual&&!open)continue;
    const r=row(ids[0],title);
    r.actual+=actual;
    r.open+=open;
    r.entries.push(entry);
  }
  for(const r of rows.values()){
    r.limit/=100;
    r.forecast=r.actual+r.open;
    r.delta=Math.round((r.forecast-r.limit)*100)/100;
    r.extra=r.rate==null?null:Math.round(Math.max(0,r.delta)*r.rate/60);
  }
  return {version:base.number,gaps,rows:[...rows.values()].sort((a,b)=>b.delta-a.delta)};
}
