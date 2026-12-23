// Persist IDs with the original wording so a renamed item stays reachable from history.
export function references(projects,text,people=[]){
  const source=text.toLowerCase(),refs=[];
  for(const person of people){
    if(person.name&&source.includes(person.name.toLowerCase()))refs.push({label:person.name,personId:person.id});
  }
  for(const p of projects){
    if(p.projectNumber&&source.includes(p.projectNumber.toLowerCase()))refs.push({label:p.projectNumber,projectId:p.id});
    if(source.includes(p.title.toLowerCase()))refs.push({label:p.title,projectId:p.id});
    for(const i of p.items){
      if(i.archivedAt||!i.title||i.type==='charter'&&i.title===p.title)continue;
      if(source.includes(i.title.toLowerCase()))refs.push({label:i.title,projectId:p.id,itemId:i.id});
    }
  }
  return refs.sort((a,b)=>b.label.length-a.label.length);
}
export function splitReferences(text,refs,focus){
  const parts=[],lower=text.toLowerCase();
  const matches=[];
  for(const ref of refs){
    const label=ref.label.toLowerCase();
    if(!label)continue;
    let at=lower.indexOf(label);
    while(at!==-1){
      const end=at+label.length;
      if(!/[\p{L}\p{N}]/u.test(text[at-1]||'')&&!/[\p{L}\p{N}]/u.test(text[end]||''))matches.push({at,end,ref});
      at=lower.indexOf(label,end);
    }
  }
  matches.sort((a,b)=>a.at-b.at||b.end-a.end);
  let cursor=0;
  for(let i=0;i<matches.length;i++){
    const {at,end,ref}=matches[i];
    if(at<cursor)continue;
    const choices=[ref];
    while(matches[i+1]?.at===at&&matches[i+1].end===end)choices.push(matches[++i].ref);
    if(cursor<at)parts.push({text:text.slice(cursor,at)});
    const scoped=choices.filter(r=>focus&&r.projectId===focus);
    parts.push({text:text.slice(at,end),choices:scoped.length?scoped:choices});
    cursor=end;
  }
  if(cursor<text.length)parts.push({text:text.slice(cursor)});
  return parts;
}
