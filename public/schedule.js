const dayLength=86400000;
export const scheduleDay=value=>value?Date.parse(value.slice(0,10))/dayLength:NaN;
export const scheduleDate=day=>Number.isFinite(day)?new Date(day*dayLength).toISOString().slice(0,10):null;

export function ganttItemOrder(project){
  const valid=new Set(project.items.filter(item=>!['budget','stakeholders'].includes(item.type)).map(item=>item.id));
  const order=[];
  for(const id of [...(project.ganttItemOrder||[]),...valid]){
    if(valid.delete(id))order.push(id);
  }
  return order;
}

export function schedulePlan(project){
  const items=project.items.filter(item=>!item.archivedAt&&!['budget','stakeholders'].includes(item.type));
  const links=project.links.filter(link=>link.type==='blocks').map(({source,target})=>({source,target}));
  for(const item of items){
    for(const source of [...(item.requiredApprovalIds||[]),...(item.type==='milestone'?item.deliverableIds||[]:[])]){
      links.push({source,target:item.id});
    }
  }
  return {
    startsOn:project.startsOn||null,
    deadline:project.deadline||null,
    items:items.map(item=>({
      id:item.id,title:item.title,type:item.type,criticalPath:!!item.criticalPath,
      startsOn:item.type==='charter'?project.startsOn||null:item.startsOn||null,
      endsOn:item.type==='charter'?project.deadline||null:item.dueOn||item.endsOn||item.releasedOn||null
    })),
    links:[...new Map(links.map(link=>[JSON.stringify([link.source,link.target]),link])).values()]
  };
}

export function projectSchedule(project,asOf){
  const plan=schedulePlan(project);
  const today=scheduleDay(asOf);
  const live=new Map(project.items.filter(item=>!item.archivedAt).map(item=>[item.id,item]));
  const planned=new Map(plan.items.map(item=>[item.id,item]));
  const inbound=new Map();
  for(const {source,target} of plan.links){
    if(!inbound.has(target))inbound.set(target,[]);
    inbound.get(target).push(source);
  }
  const visiting=new Set();
  const forecast=new Map();
  function predict(id){
    if(forecast.has(id))return forecast.get(id);
    const item=live.get(id);
    if(!item||visiting.has(id))return {unknown:[id]};
    const row=planned.get(id);
    const start=scheduleDay(row.startsOn), end=scheduleDay(row.endsOn);
    if(item.status==='done'){
      const actual=scheduleDay(item.completedOn||item.releasedOn||item.activity?.findLast(entry=>
        ['Als erledigt markiert','Liefergegenstand freigegeben','Freigabe erteilt'].includes(entry.action))?.at);
      const result={start,end:Number.isFinite(actual)?actual:item.type==='charter'?start:end,done:true,unknown:[]};
      forecast.set(id,result);
      return result;
    }
    visiting.add(id);
    const predecessors=(inbound.get(id)||[]).map(source=>[source,predict(source)]);
    visiting.delete(id);
    const unknown=new Set(predecessors.flatMap(([source,entry])=>
      entry.unknown.length?entry.unknown:!entry.done&&!Number.isFinite(entry.end)?[source]:[]));
    const point=['milestone','approval'].includes(item.type);
    const nominalStart=Number.isFinite(start)?start:end;
    const duration=Number.isFinite(start)&&Number.isFinite(end)?Math.max(0,end-start):point?0:NaN;
    // A milestone or a gate can occur on the day its prerequisite finishes.
    const constraints=predecessors.filter(([,entry])=>Number.isFinite(entry.end))
      .map(([source,entry])=>[source,entry.end+(point?0:1)]);
    const earliest=Math.max(nominalStart,...constraints.map(([,date])=>date));
    const late=Number.isFinite(end)&&end<today;
    if(late||(item.status==='blocked'&&!predecessors.length))unknown.add(id);
    const delaySources=constraints.filter(([,date])=>date===earliest&&date>nominalStart).map(([source])=>source);
    if(!Number.isFinite(end)||delaySources.length&&!Number.isFinite(duration))unknown.add(id);
    const result={start:earliest,end:unknown.size?NaN:delaySources.length?earliest+duration:end,unknown:[...unknown],delaySources};
    forecast.set(id,result);
    return result;
  }
  for(const item of plan.items)predict(item.id);
  const targets=plan.items.filter(item=>item.type!=='charter'&&
    (project.method==='agile'?item.type==='milestone'||item.type==='increment'&&!!item.endsOn:
      item.endsOn||['milestone','deliverable','project_goal'].includes(item.type)&&inbound.has(item.id)));
  const unknown=[...new Set(targets.flatMap(item=>forecast.get(item.id)?.unknown||[]))];
  const known=targets.map(item=>forecast.get(item.id)?.end).filter(Number.isFinite);
  const latestKnown=known.length?Math.max(...known):NaN;
  return {plan,forecast,unknown,latestKnown,end:unknown.length?NaN:latestKnown};
}
