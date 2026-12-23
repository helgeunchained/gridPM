import {projectBudget,projectAnchor} from './project-data.js';

export function matchEntries(entries,query,limit=35){
 const tokens=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 if(!tokens.length)return entries.slice(0,limit);
 const matches=[];
 for(const entry of entries){
  const title=String(entry.title||'').toLowerCase(),all=[title,entry.context,entry.body].join(' ').toLowerCase();
  if(tokens.every(t=>all.includes(t)))matches.push({entry,rank:title===tokens.join(' ')?0:title.startsWith(tokens[0])?1:tokens.every(t=>title.includes(t))?2:3});
 }
 return matches.sort((a,b)=>a.rank-b.rank).slice(0,limit).map(m=>m.entry);
}

export function suggestion(text,people,today){
 const names=people.filter(p=>{
  const needle='@'+p.name.toLowerCase(),index=text.toLowerCase().indexOf(needle);
  return index>=0&&!/[\p{L}\p{N}]/u.test(text[index+needle.length]||'');
 });
 const day=new Date(today+'T12:00Z');
 const weekdays=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
 const word=text.toLowerCase().match(/(?<![\p{L}\p{N}])(heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/u)?.[1];
 const distance=['heute','morgen','übermorgen'].indexOf(word);
 if(word)day.setUTCDate(day.getUTCDate()+(distance>=0?distance:(weekdays.indexOf(word)-day.getUTCDay()+7)%7));
 return {person:names.length===1?names[0].id:'',due:word?day.toISOString().slice(0,10):''};
}

// Only evaluate the visible project snapshot. No background messages or remote calls.
export function healthChecks(p,today){
 const result=[],budget=projectBudget(p),limit=budget.approved??budget.planned??budget.target;
 if(limit>0&&budget.actual>=limit*.9)result.push({reason:'budget',amount:budget.actual,limit});
 const soon=new Date(Date.parse(today+'T00:00Z')+3*86400000).toISOString().slice(0,10);
 for(const item of p.items){
  if(item.archivedAt||item.status==='done'||item.approval?.decision==='approved'||projectAnchor(item)||['stakeholders','budget'].includes(item.type))continue;
  const due=item.dueOn||item.endsOn;
  const delay=Math.max(0,...(item.risks||[]).filter(r=>!r.resolved).map(r=>r.delay||0));
  const missing=['work_package','task','user_story','milestone','deliverable','spike'].includes(item.type)&&!item.assignee&&!item.responsible;
  const reason=item.status==='blocked'?'blocked':due&&due<today?'late':delay?'delay':due&&due<=soon&&item.status==='todo'?'soon':'';
  if(reason||missing)result.push({item,reason,missing,delay,due});
 }
 const order=['budget','blocked','late','delay','soon',''];
 return result.sort((a,b)=>order.indexOf(a.reason)-order.indexOf(b.reason)||(a.due||'').localeCompare(b.due||''));
}
