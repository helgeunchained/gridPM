import {deliveryAlerts,openPlan,reviewState,budgetLead,canAccessChannel,canReadProject,canReadProjectBroadcast,projectPeople} from './project-data.js';

export function projectEvents(workspace,actor){
  const {data,inbox={}}=workspace;
  const mentions=new Map((workspace.notifications||[]).map(n=>[n.messageId,n]));
  const people=new Map(data.people.map(p=>[p.id,p.name]));
  const events=[];
  for(const p of data.projects){
    if(!canReadProject(data,p,actor))continue;
    for(const j of data.reportJobs||[])if(j.owner===actor&&j.projectId===p.id){
      for(const entry of j.history)add('report',j.id,entry.id,entry.at,'Agentenbericht',entry.title,entry.body.slice(0,180),null,'bot',{reportId:entry.id});
    }
    if(!projectPeople(data,p).some(person=>person.id===actor)&&!p.items.some(i=>i.sponsorId===actor))continue;
    function add(source,ref,key,at,type,title,detail,author,symbol,extra={}){
      const topic=JSON.stringify([p.id,source,ref]);
      const id=JSON.stringify([p.id,source,ref,key]);
      const flags=inbox.events?.[id]||{};
      const read=flags.read??(extra.closed?true:extra.noticeId?Boolean(extra.readAt):author===actor);
      events.push({id,topic,projectId:p.id,project:p.title,source,ref,at,type,title,detail,author,
        authorName:people.get(author)||'',symbol,read,done:flags.done??!!extra.closed,saved:!!flags.saved,
        muted:!!inbox.muted?.[topic],...extra});
    }
    for(const job of p.controlJobs||[]){
      if(job.by===actor&&job.enabled&&job.alert)add('budget',job.id,job.alert,job.alert,'Budgetwarnung',job.title,
        'Budgetverbrauch '+job.used+' %, Schwelle '+job.limit+' %',null,'calculator');
    }
    if(budgetLead(p)===actor)for(const w of p.budgetWarnings||[]){
      if(w.lead!==actor)continue;
      const h=m=>(m/60).toLocaleString('de-DE',{maximumFractionDigits:2})+' h';
      const cost=w.extra==null?'kein freigegebener Satz':new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(w.extra/100)+' Mehrkosten';
      const detail='V'+w.version+' / '+h(w.forecast)+' geplant / '+h(w.limit)+' freigegeben / '+cost;
      add('budget',w.skill,w.id,w.at,'Budgetwarnung',w.title+' / '+(w.closedAt?'Warnung beendet':'+'+h(w.forecast-w.limit)+' über Budget'),detail,null,'calculator',
        {closed:!!w.closedAt});
    }
    const plan=openPlan(p);
    for(const {item,risk,mine} of deliveryAlerts(data,p,actor,plan)){
      const change=risk.changes?.at(-1);
      const event=change||risk;
      const label=risk.adoption?'Termine angepasst':risk.confirmed?'Lieferverzug bestätigt':risk.resolved?'Entwarnung':change?'Risiko wieder offen':risk.date?'Liefertermin prüfen':'Terminrisiko';
      const format=value=>new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));
      const date=risk.date&&Number.isFinite(Date.parse(risk.date))&&format(risk.date);
      const adopted=risk.adoption?.changes.find(c=>c.id===mine?.id)||(!mine&&risk.adoption?.changes[0]);
      const detail=[risk.text,adopted&&'Neuer Termin '+format(adopted.newEnd)+' / Baseline '+risk.adoption.version,
        risk.adoption&&!adopted&&'Eigener Termin unverändert / Baseline '+risk.adoption.version,
        risk.confirmed&&!risk.adoption&&'Bestätigt für '+format(risk.confirmed.date),
        !risk.confirmed&&!risk.resolved&&risk.delay&&risk.delay+(risk.delay===1?' Tag':' Tage')+' Verzug',
        !risk.confirmed&&!risk.resolved&&date&&'Frühestens '+date,mine&&'Betrifft '+mine.title].filter(Boolean).join(' / ');
      add('item',item.id,['delivery',risk.id,risk.changes?.length||0],event.at,label,item.title,detail,event.by,'alert',
        {itemType:item.type,priority:event.by!==actor,delivery:true});
    }
    for(const item of p.items){
      const review=reviewState(data,item,plan);
      if(!p.closedAt&&!item.archivedAt){
        const decision=review?.ready&&review.person===actor;
        const blocked=item.status==='blocked'&&[item.assignee,item.responsible].includes(actor);
        if(decision||blocked){
          const history=decision?item.approval.history:item.activity;
          const cause=plan.before.get(item.id)?.values().next().value;
          const stamp=history?.at(-1)?.at;
          const key=decision?['review-needed',item.approval.stageIndex||0,stamp]:['blocked',cause?.id,stamp];
          add('item',item.id,key,stamp,decision?'Freigabe prüfen':'Blockiert',item.title,
            decision?'Du bist für die Freigabe zuständig.':cause?'Wartet auf '+cause.title:'Du bist für diese Aufgabe zuständig.',
            null,'items',{priority:true,itemType:item.type});
        }
      }
      const extra={archived:!!item.archivedAt,itemType:item.type};
      for(const [index,a] of (item.activity||[]).entries()){
        add('item',item.id,['activity',a.at,index],a.at,'Aktivität',item.title,
          a.action==='Canvas-Aktion rückgängig gemacht'?'Aktion im Grid rückgängig gemacht':a.action,a.actor,'items',extra);
      }
      for(const [index,a] of (item.approval?.history||[]).entries()){
        const decision={approved:'Freigegeben',review_requested:'Prüfung angefordert',changes_requested:'Nacharbeit angefordert'}[a.decision]||a.decision;
        add('item',item.id,['review',a.at,index],a.at,'Freigabe',item.title,[decision,a.note].filter(Boolean).join(' – '),a.by,'shield-check',{archived:extra.archived});
      }
      if(item.archivedAt&&!item.activity?.some(a=>a.action==='Item archiviert'))
        add('item',item.id,'archive',item.archivedAt,'Aktivität',item.title,'Item archiviert',null,'artifacts',{archived:true});
    }
    for(const plan of p.scheduleBaselines||[])add('plan',p.id,plan.createdAt,plan.createdAt,'Planung','Basisplan gespeichert',plan.reason||'',plan.createdBy,'bars');
    if(canReadProjectBroadcast(data,p,actor))for(const post of p.broadcasts||[]){
      add('post',post.id,'post',post.at,'Projektbeitrag',post.title,post.text,post.authorId,'broadcast');
      for(const reply of post.comments||[])add('post',post.id,reply.id,reply.at,'Kommentar',post.title,reply.text,reply.authorId,'chat');
    }
    for(const f of data.assets||[])if(f.projectId===p.id&&f.uploadedAt)
      add('file',f.rootId||f.id,f.id,f.uploadedAt,'Upload',f.baseTitle||f.title,'Version '+f.version,f.uploadedBy,'file',{fileId:f.id});
    for(const event of data.calendar||[])if(event.projectId===p.id)
      add('calendar',event.id||[event.startsAt,event.title],event.startsAt,event.startsAt,'Termin',event.title,'',event.createdBy,'calendar',{attendees:event.attendeeIds||[]});
    const channels=new Map(data.channels.filter(c=>canAccessChannel(data,p,c,actor)).map(c=>[c.id,c]));
    for(const m of data.messages){
      const channel=channels.get(m.channelId);
      if(!channel)continue;
      const n=mentions.get(m.id);
      const mentioned=n||m.mentions?.includes(actor);
      add('chat',channel.id,m.id,m.createdAt||n?.createdAt,mentioned?'Erwähnung':'Chat','#'+channel.name,m.body,m.authorId,'chat',
        {priority:!!mentioned&&m.authorId!==actor,messageId:m.id,noticeId:n?.id,readAt:n?.readAt});
    }
    if(p.closedAt)add('project',p.id,p.closedAt,p.closedAt,'Projekt',p.title,'Projekt abgeschlossen',null,'project');
  }
  return events;
}

export const inInbox=event=>!event.muted&&!event.done;
export const unreadCount=events=>events.filter(event=>inInbox(event)&&!event.read).length;

export function changeInbox(workspace,actor,{operation,ids}){
  const state=workspace.inbox||{};
  if(operation==='dismiss'){state.dismissed=true;return {state,mentions:[]};}
  const actions={read:{read:true},unread:{read:false,done:false},done:{done:true,read:true},restore:{done:false},
    save:{saved:true},unsave:{saved:false},mute:{},unmute:{}};
  if(!Object.hasOwn(actions,operation)||!Array.isArray(ids)||!ids.length)return null;
  const wanted=new Set(ids);
  const rows=projectEvents(workspace,actor).filter(event=>wanted.has(event.id));
  if(rows.length!==wanted.size)return null;
  state.events??={};
  state.muted??={};
  const mentions=[];
  for(const event of rows){
    if(operation==='mute')state.muted[event.topic]=true;
    else if(operation==='unmute')delete state.muted[event.topic];
    else{
      state.events[event.id]={...state.events[event.id],...actions[operation]};
      if(event.noticeId&&'read' in actions[operation])mentions.push(event.noticeId);
    }
  }
  return {state,mentions};
}
