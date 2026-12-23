import {bootstrapIcon} from './bootstrap-icons.js';
import {stakeholderTextFields,workflowsFor,companyTags,entityTagIds,tagColors} from './project-data.js';

export const stanceLabels={supportive:'Unterstützend',neutral:'Neutral',critical:'Kritisch'};
export const influenceLabels={low:'Gering',medium:'Mittel',high:'Hoch'};
export const berlin='Europe/Berlin';

export function berlinDateTime(value) {
  const format=new Intl.DateTimeFormat('sv-SE',{
    timeZone:berlin,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  });
  return format.format(new Date(value)).replace(' ','T');
}
export function localToIso(value) {
  if(!value)return '';
  const nominal=Date.parse(value+'Z');
  if(!Number.isFinite(nominal))return '';
  const format=new Intl.DateTimeFormat('en',{timeZone:berlin,timeZoneName:'longOffset'});
  const offsets=new Set([-86400000,0,86400000].map(delta=>format.formatToParts(new Date(nominal+delta)).find(p=>p.type==='timeZoneName')?.value.replace('GMT','')||'+00:00'));
  return [...offsets].map(offset=>value+':00'+offset).find(instant=>berlinDateTime(instant)===value)||'';
}
export function monthGrid(month) {
  const first=new Date(month+'-01T12:00:00Z');
  const start=new Date(first);
  start.setUTCDate(1-(first.getUTCDay()+6)%7);
  const last=new Date(first);
  last.setUTCMonth(last.getUTCMonth()+1,0);
  const days=Math.ceil(((last-start)/86400000+1)/7)*7;
  return Array.from({length:days},(_,index)=>{
    const date=new Date(start);date.setUTCDate(date.getUTCDate()+index);
    return date.toISOString().slice(0,10);
  });
}
export function moveMonth(month,offset) {
  const date=new Date(month+'-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth()+offset);
  return date.toISOString().slice(0,7);
}
export function occurs(event,date) {
  const base=berlinDateTime(event.startsAt).slice(0,10);
  if(date===base)return true;
  if(date<base||(event.until&&date>event.until))return false;
  const weekday=new Date(date+'T12:00:00Z').getUTCDay();
  if(event.frequency==='monthly')return date.slice(8)===base.slice(8);
  if(event.frequency==='weekly')return weekday===new Date(base+'T12:00:00Z').getUTCDay();
  if(event.recurrence?.includes('BYDAY=MO,TU,WE,TH,FR'))return weekday>0&&weekday<6;
  return false;
}
export function calendarMarkup({data,project,month,day,suggestions="",e,b,time,formatDate,personLink,itemLink,linkedText,actionCard}) {
  const events=data.calendar.filter(event=>event.projectId===project.id);
  const deadlines=project.items.filter(item=>item.dueOn).map(item=>({date:item.dueOn,title:item.title,id:item.id}));
  const attendees=new Set(project.items.flatMap(item=>[item.assignee,item.responsible,item.projectLead,...(item.stakeholderIds||[])]).filter(Boolean));
  for(const event of events)for(const id of event.attendeeIds||[])attendees.add(id);
  const absences=data.absences.filter(absence=>attendees.has(absence.personId));
  const title=new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'));
  const scheduled=date=>events.filter(event=>occurs(event,date)).sort((a,b)=>a.startsAt.localeCompare(b.startsAt));
  const due=date=>deadlines.filter(item=>item.date===date);
  const away=date=>absences.filter(absence=>absence.from<=date&&absence.through>=date);
  const projectDue=date=>project.deadline===date;
  const rows=monthGrid(month).map(date=>{
    const labels=[...scheduled(date).map(event=>'<span class="calendar-chip">'+e(time(event.startsAt))+' '+linkedText(event.title)+'</span>'),
      ...(projectDue(date)?['<span class="calendar-chip deadline">Projekt-Deadline</span>']:[]),
      ...due(date).map(item=>'<span class="calendar-chip deadline">'+itemLink(item)+'</span>'),
      ...away(date).map(entry=>'<span class="calendar-chip away">'+personLink(entry.personId)+' abwesend</span>')];
    return actionCard('<strong>'+Number(date.slice(8))+'</strong>'+labels.slice(0,3).join('')+(labels.length>3?'<small>+'+(labels.length-3)+'</small>':''),
      'calendar-day','data-id="'+date+'" aria-label="'+e(formatDate(date))+'" aria-pressed="'+(date===day)+'"','day-cell'+(date.startsWith(month)?'':' other-month')+(date===day?' selected':''));
  });
  const agenda=[
    ...scheduled(day).map(event=>'<li><span><strong>'+e(time(event.startsAt))+' '+linkedText(event.title)+'</strong><small>'+(event.attendeeIds||[]).map(id=>personLink(id)).join(', ')+'</small></span>'+
      (event.id&&!event.fromTitle?b('Bearbeiten','calendar-edit','data-id="'+e(event.id)+'"','text-button'):'')+'</li>'),
    ...(projectDue(day)?['<li><strong>Projekt-Deadline</strong></li>']:[]),
    ...due(day).map(item=>'<li>'+b(e(item.title),'item','data-id="'+e(item.id)+'"','text-button')+'<small>Soll-Datum</small></li>'),
    ...away(day).map(entry=>'<li><strong>'+personLink(entry.personId)+'</strong><small>Abwesenheit bis '+e(formatDate(entry.through))+'</small></li>')
  ];
  return '<div class="planning-head"><div class="button-row">'+b(bootstrapIcon('chevron-left'),'calendar-prev','aria-label="Voriger Monat"','button')+'<h3>'+e(title)+'</h3>'+b(bootstrapIcon('chevron-right'),'calendar-next','aria-label="Nächster Monat"','button')+'</div>'+
    b(bootstrapIcon('plus-lg')+' Neuer Termin','calendar-new','','button primary')+'</div><div class="calendar-layout"><div class="calendar-grid">'+
    ['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>'<span class="weekday">'+d+'</span>').join('')+rows.join('')+
    '</div><aside class="agenda"><h3>'+e(formatDate(day))+'</h3>'+(agenda.length?'<ul>'+agenda.join('')+'</ul>':'<p class="muted">Keine Termine oder Fristen.</p>')+suggestions+'</aside></div>';
}
export function stakeholderMarkup({data,item,personId,editable,e,b,name,avatar}) {
  const profiles=item.stakeholderProfiles||{};
  const contacts=Object.entries(profiles).filter(([,p])=>p.contactName).map(([id,p])=>({id,name:p.contactName}));
  const selected=[...(item.stakeholderIds||[]),...contacts.map(c=>c.id)];
  const chip=id=>{
    const external=profiles[id]?.contactName;
    const initials=external?.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
    return b((external?'<span class="avatar">'+e(initials)+'</span>':avatar(id))+'<span>'+e(external||name(id))+'</span>',
      'stakeholder-select','title="'+e(external||name(id))+'" aria-label="'+e(external||name(id))+'" data-person="'+e(id)+'" draggable="'+editable+'" aria-pressed="'+(selectedPerson===id)+'"','button map-person');
  };
  const selectedPerson=personId||selected[0]||'';
  const profile=profiles[selectedPerson]||{};
  const options=(set,value)=>Object.entries(set).map(([id,label])=>'<option value="'+id+'" '+(id===value?'selected':'')+'>'+label+'</option>').join('');
  return '<div class="stakeholder-layout" data-map-item="'+e(item.id)+'"><div><div class="stakeholder-map">'+Object.entries(influenceLabels).reverse().map(([influence,label])=>
    '<div class="stakeholder-axis">'+label+'er Einfluss</div>'+Object.entries(stanceLabels).map(([stance,heading])=>'<section data-influence="'+influence+'" data-stance="'+stance+'" aria-label="'+label+' / '+heading+'">'+
      (editable?'<button class="map-add" type="button" aria-label="Stakeholder hinzufügen, '+label+'er Einfluss, '+heading+'" title="Stakeholder hinzufügen">'+bootstrapIcon('plus-lg')+'</button>':'')+
      selected.filter(id=>(profiles[id]?.influence||'medium')===influence&&(profiles[id]?.stance||'neutral')===stance)
        .map(chip).join('')+'</section>').join('')
    ).join('')+'<span></span>'+Object.values(stanceLabels).map(label=>'<div class="stakeholder-axis">'+label+'</div>').join('')+'</div></div>'+
    '<form id="stakeholder-form"><label>Stakeholder<select name="personId" '+(editable?'':'disabled')+'>'+
    [...data.people,...contacts].filter(member=>editable||selected.includes(member.id)).map(member=>'<option value="'+e(member.id)+'" '+(member.id===selectedPerson?'selected':'')+'>'+e(member.name)+'</option>').join('')+
    '</select></label><div class="two-fields"><label>Haltung<select name="stance" '+(editable?'':'disabled')+'>'+options(stanceLabels,profile.stance||'neutral')+'</select></label>'+
    '<label>Einfluss<select name="influence" '+(editable?'':'disabled')+'>'+options(influenceLabels,profile.influence||'medium')+'</select></label></div>'+
    stakeholderTextFields.map(([key,label])=>'<label>'+label+'<textarea name="'+key+'" rows="2" '+(editable?'':'readonly')+'>'+e(profile[key])+'</textarea></label>').join('')+
    (editable?'<button class="button primary">Stakeholder speichern</button>':'')+'</form></div>';
}
export const orgTypes={resource:['Ressource','people'],lead:['Leitung','lead'],staff:['Stab','staff']};
export const orgNodeSize={width:220,height:86};
export const orgParent=(chart,team)=>Object.hasOwn(chart.parents||{},team.id)?chart.parents[team.id]:team.parentId;
export const orgMembers=(data,chart,team)=>chart.members?.[team.id]||data.people.filter(person=>person.teamId===team.id).map(person=>person.id);
export function orgAnchoredResource(chart,team,teams){
  return team.orgKind==='resource'&&teams.some(parent=>parent.id===orgParent(chart,team)&&
    chart.teamIds.includes(parent.id)&&(parent.orgKind||'lead')==='lead');
}
export function orgRoute(from,to,kind){
  const staff=kind===true||kind==='staff';
  const {width,height}=orgNodeSize;
  if(kind==='attached'){
    const spine=from.x+14;
    const bottom=from.y+height;
    return 'M'+(from.x+width/2)+' '+bottom+' V'+(bottom+9)+' H'+spine+' V'+(to.y+height/2)+' H'+to.x;
  }
  if(staff){
    const right=to.x>=from.x;
    const start=from.x+(right?width:0),end=to.x+(right?0:width);
    const y=from.y+height/2,nextY=to.y+height/2;
    const bend=(start+end)/2;
    return 'M'+start+' '+y+' H'+bend+' V'+nextY+' H'+end;
  }
  const x=from.x+width/2,y=from.y+height,endX=to.x+width/2;
  const branch=y+Math.min(18,Math.max(0,(to.y-y)/2));
  return 'M'+x+' '+y+' V'+branch+' H'+endX+' V'+to.y;
}
export function orgFrameStyle(frame){
  return 'left:'+frame.x+'px;top:'+frame.y+'px;width:'+frame.width+'px;height:'+frame.height+'px';
}
export function resourceLoadMarkup(person,e){
  const {weeklyHours,plannedWeeklyHours}=person;
  const known=typeof weeklyHours==='number'&&weeklyHours>0&&typeof plannedWeeklyHours==='number';
  const percent=known?Math.min(100,Math.max(0,Math.round(100*plannedWeeklyHours/weeklyHours))):null;
  const label=known?'Auslastung: '+plannedWeeklyHours+' von '+weeklyHours+' Wochenstunden':'Auslastung nicht erfasst';
  return '<span class="resource-load'+(percent===null?' is-unknown':'')+'" title="'+e(label)+'">'+
    (percent===null?'<span role="img" aria-label="'+e(label)+'"></span>':
      '<meter min="0" max="100" value="'+percent+'" aria-label="'+e(label)+'"></meter>')+'</span>';
}
export function organizationMarkup({data,e,b,personLink,editable,snapToGrid=true},chartId,icon) {
  const chart=data.organizationCharts.find(entry=>entry.id===chartId)||data.organizationCharts[0];
  if(!chart)return '<p class="muted org-empty-state">Es gibt noch kein Organigramm.</p>';
  const teams=chart.teamIds.map(id=>data.teams.find(team=>team.id===id)).filter(Boolean);
  const known=new Set(teams.map(team=>team.id));
  const attached=new Map();
  for(const team of teams.filter(team=>orgAnchoredResource(chart,team,teams))){
    const parent=orgParent(chart,team);
    if(!attached.has(parent))attached.set(parent,[]);
    attached.get(parent).push(team.id);
  }
  const isAttached=team=>attached.get(orgParent(chart,team))?.includes(team.id);

  const points=new Map();
  let column=0;
  function branch(team,depth){
    if(points.has(team.id))return points.get(team.id).x;
    points.set(team.id,{x:44+column*256,y:54+depth*157});
    const children=teams.filter(child=>orgParent(chart,child)===team.id&&!isAttached(child)&&!points.has(child.id));
    const xs=children.map(child=>branch(child,depth+1));
    const x=xs.length?(xs[0]+xs.at(-1))/2:44+column++*256;
    points.set(team.id,chart.positions?.[team.id]||{x,y:54+depth*157});
    return x;
  }
  for(const team of teams.filter(team=>!known.has(orgParent(chart,team))))branch(team,0);
  for(const team of teams.filter(team=>!points.has(team.id)))if(!points.has(team.id)&&!isAttached(team))branch(team,0);
  function alignDepth(team,seen=new Set()){
    if(seen.has(team.id))return;
    seen.add(team.id);
    const parent=teams.find(entry=>entry.id===orgParent(chart,team));
    if(!parent)return;
    alignDepth(parent,seen);
    const point=points.get(team.id), parentPoint=points.get(parent.id);
    if(isAttached(team)){
      const index=attached.get(parent.id).indexOf(team.id);
      if(parentPoint)points.set(team.id,{x:parentPoint.x+28,y:parentPoint.y+orgNodeSize.height+36+index*(orgNodeSize.height+18)});
      return;
    }
    if(!point||!parentPoint)return;
    if(team.orgKind==='staff'){
      const gap=orgNodeSize.width+24;
      if(Math.abs(point.x-parentPoint.x)<gap)
        points.set(team.id,{...point,x:parentPoint.x+(point.x<parentPoint.x?-gap:gap),
          y:chart.positions?.[team.id]?point.y:parentPoint.y});
      return;
    }
    const stack=attached.get(parent.id)?.length||0;
    const floor=parentPoint.y+orgNodeSize.height+36+stack*(orgNodeSize.height+18);
    if(point.y<floor)points.set(team.id,{...point,y:floor});
  }
  teams.forEach(team=>alignDepth(team));
  const paths=teams.filter(team=>points.has(orgParent(chart,team))).map(team=>{
    const parent=orgParent(chart,team);
    return '<path data-org-from="'+e(parent)+'" data-org-to="'+e(team.id)+'" class="'+(team.orgKind==='staff'?'staff':'')+'" d="'+orgRoute(points.get(parent),points.get(team.id),isAttached(team)?'attached':team.orgKind)+'"/>';
  }).join('');
  const cards=teams.map(team=>{
    const kind=team.orgKind||'lead';
    const [label,symbol]=orgTypes[kind];
    const {x,y}=points.get(team.id);
    const members=orgMembers(data,chart,team).map(id=>data.people.find(person=>person.id===id)).filter(Boolean);
    const leader=data.people.find(person=>person.id===chart.leaders?.[team.id]);
    const primary=kind==='lead'?leader:members.length===1?members[0]:null;
    const profile=(person,content,cls)=>b(content,'resource-profile','data-id="'+e(person.id)+'" title="'+e(person.name)+'"',cls);
    const editAttrs='data-chart="'+e(chart.id)+'" data-id="'+e(team.id)+'"';
    const title=icon(symbol)+'<strong>'+e(team.name)+'</strong><span>'+label+'</span>';
    return '<article class="org-card '+kind+(primary?' has-person':'')+'" data-org-node="'+e(team.id)+'" data-org-parent="'+e(orgParent(chart,team)||'')+'" data-org-kind="'+e(kind)+'" '+(isAttached(team)?'data-org-attached="true" ':'')+'style="left:'+x+'px;top:'+y+'px">'+
      '<div class="org-card-top">'+(primary?profile(primary,title,'org-card-head'):
        editable?b(title,'org-team',editAttrs,'org-card-head'):'<div class="org-card-head">'+title+'</div>')+
      (primary&&editable?b(icon('pencil'),'org-team',editAttrs+' aria-label="Organigrammkarte bearbeiten" title="Organigrammkarte bearbeiten"','tool org-card-edit'):'')+'</div>'+
      (primary?'<small>'+personLink(primary.id)+'</small>':
        members.length?'<div class="org-member-links">'+members.map(person=>'<span class="org-member-link">'+personLink(person.id)+profile(person,resourceLoadMarkup(person,e),'text-button')+'</span>').join('')+'</div>':
        '<small>'+e(kind==='lead'?'Führungskraft zuweisen':'Keine Personen zugeordnet')+'</small>')+
      (primary?resourceLoadMarkup(primary,e):'')+
      '<small class="org-tags">'+companyTags(data).filter(tag=>entityTagIds(data,team).includes(tag.id)).map(tag=>
        '<span class="tag-pill tag-'+(tagColors.includes(tag.color)?tag.color:'slate')+'">'+e(tag.name)+'</span>').join(' ')+'</small></article>';
  }).join('');
  const tool=(symbol,label,action,attrs='')=>b(icon(symbol),action,
    'aria-label="'+e(label)+'" title="'+e(label)+'" '+attrs,'tool');
  const tools=Object.entries(orgTypes).map(([id,[label,symbol]])=>
    tool(symbol,label+' hinzufügen','org-placement','data-id="'+id+'" aria-pressed="false"')).join('');
  const frames=(chart.frames||[]).map(frame=>'<div class="org-team-frame" data-org-frame="'+e(frame.id)+'" style="'+orgFrameStyle(frame)+'">'+
    '<div class="frame-bar org-team-frame-head">'+
    (editable?b('<span aria-hidden="true">'+bootstrapIcon('grip-vertical')+'</span> '+e(frame.title),'org-frame-grip',
      'aria-label="Rahmen verschieben" title="Rahmen verschieben"','frame-grip'):e(frame.title))+
    (editable?b(icon('pencil'),'org-frame-edit','data-id="'+e(frame.id)+'" aria-label="Rahmen umbenennen" title="Rahmen umbenennen"','frame-button')+
      b(bootstrapIcon('x-lg'),'org-frame-remove','data-id="'+e(frame.id)+'" aria-label="Rahmen auflösen" title="Rahmen auflösen"','frame-button'):'')+
    '</div>'+(editable?b(bootstrapIcon('arrows-angle-expand'),'org-frame-resize','aria-label="Rahmen skalieren" title="Rahmen skalieren"','frame-button frame-resize'):'')+'</div>').join('');
  return '<section class="org-workspace">'+
    '<div class="org-board"><div class="org-viewport" data-chart="'+e(chart.id)+'" tabindex="0" role="region" aria-label="Organigramm"><div class="org-space"><div class="org-world">'+
    frames+'<svg class="org-links" width="1" height="1" aria-hidden="true">'+paths+'</svg>'+cards+
    (cards?'':editable?'<button type="button" class="org-empty jp-begin" data-begin-org>Erste Stelle anlegen</button>':'<p class="org-empty">Noch keine Stellen.</p>')+'</div></div></div>'+
    '<div class="org-actions"><div class="org-tools" aria-label="Organigramm-Werkzeuge">'+
    (editable?tool(snapToGrid?'magnet-fill':'magnet','Am Raster ausrichten','org-snap','aria-pressed="'+snapToGrid+'"'):'')+tool('hand','Organigramm verschieben','org-hand','aria-pressed="false"')+
    (editable?tools+tool('frame','Teamrahmen zeichnen','org-placement','data-id="frame" aria-pressed="false"')+
      tool('sort-down','Organigramm anordnen','org-layout'):'')+'</div></div>'+
    '<div class="canvas-zoom org-zoom" role="group" aria-label="Organigramm-Zoom">'+
    b(bootstrapIcon('dash-lg'),'org-zoom-out','aria-label="Verkleinern" title="Verkleinern"','tool')+'<output class="org-zoom-label">100 %</output>'+
    b(bootstrapIcon('plus-lg'),'org-zoom-in','aria-label="Vergrößern" title="Vergrößern"','tool')+'</div>'+
    (editable?'<div class="canvas-trash org-trash" hidden aria-hidden="true">'+icon('trash')+'</div>':'')+
    '<p class="org-placement-hint" hidden></p><p class="canvas-link-hint org-connection-hint" role="status" hidden></p></div></section>';
}

export function approvalLibraryMarkup({data,e,b,name,personLink,editable}) {
  return '<section><div class="planning-head"><h2>Freigabe-Workflows</h2>'+(editable?b(bootstrapIcon('plus-lg')+' Workflow','approval-template','','button'):'')+'</div>'+
    '<div class="approval-library">'+workflowsFor(data).map(workflow=>'<article><h3>'+e(workflow.title)+'</h3><ol>'+workflow.steps.map(step=>'<li>'+e(step.label)+' <small>'+personLink(step.personId)+'</small></li>').join('')+'</ol>'+
      (editable?b('Bearbeiten','approval-template','data-id="'+e(workflow.id)+'"','text-button'):'')+'</article>').join('')+'</div></section>';
}

export function calendarTitleBody(title){
  return String(title||'').replace(/\[GP-\d+\]/gi,'').replace(/^(?:\s*GP-\d+\b\s*)+/i,'').trim();
}

export function resolveCalendar(data){
  const numbers=new Map(data.projects.map(p=>[p.projectNumber,p.id]));
  return (data.calendar||[]).map(event=>{
    if(event.projectId)return event;
    const codes=new Set(event.title?.toUpperCase().match(/\bGP-\d+\b/g));
    const projectId=codes.size===1&&numbers.get([...codes][0]);
    return projectId?{...event,projectId,fromTitle:true}:event;
  });
}

export function participants(event){
  if(event.cancelled||event.status==='cancelled')return [];
  return (event.attendeeIds||[]).filter(id=>!event.declinedIds?.includes(id));
}

// Half-open UTC intervals, split at Berlin midnight. Each confirmed minute
// belongs to one participant and can only be claimed by one project.
export function calendarProposals(data,projectId,actor,day,now=Date.now()){
  if(!day||!Number.isFinite(Date.parse(day))||data.absences?.some(a=>a.personId===actor&&a.from<=day&&a.through>=day))return [];
  const dateAt=n=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
  const start=Date.parse(localToIso(day+'T00:00'));
  const end=Date.parse(localToIso(dateAt(1)+'T00:00'));
  if(start>=now)return [];
  const taken=(data.bookings||[]).filter(x=>x.personId===actor&&!x.voidAt&&x.day===day)
    .flatMap(x=>x.segments||[]).sort((a,b)=>a[0]-b[0]);
  const result=[];
  for(const event of resolveCalendar(data)){
    if(!event.id||event.projectId!==projectId||!participants(event).includes(actor)||event.allDay)continue;
    const first=Date.parse(event.startsAt),duration=Date.parse(event.endsAt)-first;
    if(!(duration>0)||first>=end)continue;
    const base=berlinDateTime(first);
    const segments=[];
    let cursor=start;
    const baseOffset=(Date.parse(base.slice(0,10))-Date.parse(day))/86400000;
    const recurring=['weekly','monthly'].includes(event.frequency)||event.recurrence;
    const earliest=Math.max(baseOffset,-Math.ceil(duration/86400000)-1);
    for(let n=earliest;n<=(recurring?0:baseOffset);n++){
      const origin=dateAt(n);
      if(!occurs(event,origin))continue;
      const from=origin===base.slice(0,10)?first:Date.parse(localToIso(origin+base.slice(10)));
      if(!Number.isFinite(from)||from+duration>now)continue;
      const through=Math.min(end,from+duration);
      cursor=Math.max(cursor,from);
      for(const [a,b] of taken){
        if(a>=through)break;
        if(a>cursor)segments.push([cursor,a]);
        cursor=Math.max(cursor,b);
      }
      if(cursor<through)segments.push([cursor,through]);
      cursor=Math.max(cursor,through);
    }
    const minutes=Math.floor(segments.reduce((sum,[a,b])=>sum+b-a,0)/60000);
    if(minutes)result.push({calendarId:event.id,title:event.title,segments,minutes});
  }
  return result;
}

export function needsTimeCheck(data,actor,day,calendar){
  return data.bookings?.some(x=>x.personId===actor&&x.day===day&&!x.voidAt&&x.minutes>0&&Boolean(x.calendarId)!==calendar);
}
