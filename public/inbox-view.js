import {projectEvents,inInbox,unreadCount} from './inbox.js';

const dayKey=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'});
const dateLabel=new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'Europe/Berlin'});
const dateTime=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
const labels={all:'Alle',unread:'Ungelesen',saved:'Gespeichert',done:'Erledigt',muted:'Stumm'};
const filters={all:inInbox,unread:r=>inInbox(r)&&!r.read,saved:r=>r.saved,done:r=>r.done,muted:r=>r.muted};
const actions={read:'Als gelesen markieren',unread:'Als ungelesen markieren',done:'Erledigen',restore:'Zurück in den Eingang',
  save:'Speichern',unsave:'Nicht mehr speichern',mute:'Stummschalten',unmute:'Wieder aktivieren'};
const scope={report:'Agentenjob',budget:'Kompetenzbudget',item:'Item',chat:'Kanal',calendar:'Termin',file:'Datei',post:'Beitrag',plan:'Basispläne',project:'Projektabschluss'};

export function filteredEvents(rows,tab,query,order){
  const words=query.trim().toLocaleLowerCase('de').split(/\s+/);
  return rows.filter(r=>{
    if(!filters[tab](r))return false;
    const text=[r.project,r.title,r.detail,r.type,r.authorName].join(' ').toLocaleLowerCase('de');
    return words.every(word=>text.includes(word));
  }).sort((a,b)=>!a.at||!b.at?Number(!!b.at)-Number(!!a.at):(Date.parse(b.at)-Date.parse(a.at))*(order==='new'?1:-1));
}

export function inboxBundles(rows){
  const groups=new Map(),bundles=[];
  for(const entry of rows){
    if(entry.source!=='item'||entry.type!=='Aktivität'||entry.priority||!entry.topic){
      bundles.push([entry]);continue;
    }
    if(!groups.has(entry.topic)){
      const bundle=[];bundles.push(bundle);groups.set(entry.topic,bundle);
    }
    groups.get(entry.topic).push(entry);
  }
  return bundles;
}

export function createInbox({app,e,icon,avatar,typeIcons,time,projectLink,personLink,linkedText,context,save,open}){
  let actor,tab='all',query='',order='new',group='focus',rows=[],visible=[],busy=false;
  const selected=new Set();
  const button=(op,caption,attrs='',cls='')=>'<button type="button" class="'+cls+'" data-inbox="'+op+'" '+attrs+'>'+caption+'</button>';
  const tool=(op,symbol,title=actions[op])=>button(op,icon(symbol),'title="'+e(title)+'" aria-label="'+e(title)+'"','inbox-tool');
  const select=(key,label,value,items)=>'<label>'+label+'<select data-inbox-setting="'+key+'">'+Object.entries(items)
    .map(([id,text])=>'<option value="'+id+'" '+(id===value?'selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  function tabs(){
    return Object.entries(labels).map(([id,label])=>button('filter',label+
      (id==='unread'?'<span>'+unreadCount(rows)+'</span>':''),'data-filter="'+id+'" aria-pressed="'+(tab===id)+'"')).join('');
  }
  function page(){
    const ctx=context();
    if(actor!==ctx.actor){actor=ctx.actor;tab='all';query='';order='new';group='focus';selected.clear();}
    rows=projectEvents(ctx.workspace,actor);
    const count=unreadCount(rows);
    return '<main class="company-content inbox-page"><header><h1>Benachrichtigungen</h1>'+
      (count?'<span class="inbox-count">'+count+' ungelesen</span>':'')+'</header>'+
      '<div class="inbox-controls"><nav aria-label="Nachrichtenfilter">'+tabs()+'</nav>'+
      '<label class="inbox-search">'+icon('search')+'<input type="search" aria-label="Benachrichtigungen durchsuchen" placeholder="Benachrichtigungen durchsuchen" value="'+e(query)+'"></label>'+
      select('order','Sortierung',order,{new:'Neueste zuerst',old:'Älteste zuerst'})+
      select('group','Gruppierung',group,{focus:'Priorität',day:'Datum',project:'Projekt',type:'Ereignis',none:'Keine'})+'</div>'+
      '<div class="inbox-results">'+results()+'</div></main>';
  }
  function row(r){
    const checked=selected.has(r.id);
    const involved=[...new Set([r.author,...(r.attendees||[])].filter(Boolean))];
    const date=r.at?new Date(r.at):null;
    const meta=date?dateTime.format(date):'Ohne Zeitangabe';
    const when=!date&&r.priority?'Offen':date?(group==='day'?time(r.at):meta):'—';
    const summary=[r.authorName,r.detail].filter(Boolean).join(' – ');
    const badges=[r.done?'Erledigt':'',r.muted?'Stumm':''].filter(Boolean).join(', ');
    const muteTitle=scope[r.source]+(r.muted?' wieder aktivieren':' stummschalten');
    return '<li class="inbox-row'+(checked?' is-selected':'')+(r.delivery?' delivery-event':'')+(r.read?'':' is-unread')+'" data-event="'+e(r.id)+'">'+
      '<input type="checkbox" aria-label="'+e(r.title)+' auswählen" '+(checked?'checked':'')+'>'+
      '<span class="inbox-symbol">'+icon(typeIcons[r.itemType]||r.symbol)+'</span>'+
      '<div class="inbox-subject"><small>'+projectLink(r.projectId)+(badges?' / '+badges:'')+'<span>'+e(r.type)+'</span></small>'+
      button('open','<strong>'+e(r.title)+'</strong>','title="'+e([r.title,summary].filter(Boolean).join(' – '))+'"','inbox-open')+
      (summary?'<span>'+[r.authorName?personLink(r.author):'',linkedText(r.detail,r.projectId)].filter(Boolean).join(' – ')+'</span>':'')+'</div>'+
      '<span class="inbox-kind">'+e(r.type)+'</span><span class="inbox-people">'+involved.slice(0,3).map(id=>avatar(id)).join('')+
        (involved.length>3?'<small>+'+(involved.length-3)+'</small>':'')+'</span>'+
      '<time title="'+e(meta)+'">'+e(when)+'</time><div class="inbox-row-actions">'+
      tool(r.read?'unread':'read',r.read?'mail':'mailOpen')+tool(r.done?'restore':'done',r.done?'undo':'check')+
      tool(r.muted?'unmute':'mute',r.muted?'bell':'mute',muteTitle)+tool(r.saved?'unsave':'save','bookmark')+'</div></li>';
  }
  function toolbar(){
    const picked=visible.filter(r=>selected.has(r.id));
    const many=picked.length>0;
    const op=(field,yes,no)=>picked.every(r=>r[field])?no:yes;
    const bulk=[op('done','done','restore'),op('muted','mute','unmute'),op('read','read','unread'),op('saved','save','unsave')];
    return '<input type="checkbox" data-select-visible aria-label="Alle gefilterten Einträge auswählen" '+(many&&picked.length===visible.length?'checked':'')+'>'+
      '<strong aria-live="polite">'+(many?picked.length+' ausgewählt':visible.length+(visible.length===1?' Eintrag':' Einträge'))+'</strong>'+
      (many?bulk.map(key=>button(key,actions[key])).join('')+button('clear','Auswahl aufheben'):
      (visible.some(r=>!r.read)?button('read-visible','Alle als gelesen markieren'):''));
  }
  function results(){
    visible=filteredEvents(rows,tab,query,order);
    const ids=new Set(visible.map(r=>r.id));
    for(const id of selected)if(!ids.has(id))selected.delete(id);
    const cleanup=tab==='all'&&!query&&!context().workspace.inbox?.dismissed&&visible.filter(r=>r.read&&!r.saved&&!r.priority).length>=10;
    const groups=new Map();
    const today=dayKey.format(new Date());
    const yesterday=new Date(today+'T12:00Z');yesterday.setUTCDate(yesterday.getUTCDate()-1);
    for(const r of visible){
      const day=r.at?dayKey.format(new Date(r.at)):'';
      const key=group==='focus'?(r.priority?'focus':'updates'):group==='day'?day:group==='type'?r.type:group==='project'?r.projectId:'';
      const label=group==='focus'?(r.priority?'Für dich':'Änderungen'):group==='day'?(!day?'Ohne Zeitangabe':day===today?'Heute':day===dayKey.format(yesterday)?'Gestern':dateLabel.format(new Date(r.at)))
        :group==='type'?r.type:group==='project'?r.project:'';
      if(!groups.has(key))groups.set(key,{label,list:[]});
      groups.get(key).list.push(r);
    }
    const banner=cleanup?'<aside class="inbox-clean">'+icon('mailOpen')+'<div><strong>Posteingang aufräumen</strong>'+
      '<p>Gelesene Änderungen aufräumen. Gespeicherte und persönliche Hinweise bleiben erhalten.</p></div>'+
      button('cleanup','Gelesene erledigen')+tool('dismiss','closeX','Hinweis ausblenden')+'</aside>':'';
    if(!visible.length)return '<div class="inbox-empty">'+icon('bell')+'<h2>'+(query?'Keine Treffer':tab==='unread'?'Alles gelesen':'Keine Einträge')+'</h2>'+
      (query?button('reset','Suche zurücksetzen'):tab!=='all'?button('reset','Zum Eingang'):'')+'</div>';
    const renderRows=list=>inboxBundles(list).map(batch=>{
      if(batch.length===1)return row(batch[0]);
      const unread=batch.filter(r=>!r.read).length;
      return '<li class="flow-bundle"><details '+(batch.some(r=>selected.has(r.id))?'open':'')+'><summary>'+
        e(batch[0].title)+'<small>'+e(batch[0].project)+' / '+batch.length+' Änderungen'+(unread?' / '+unread+' ungelesen':'')+'</small></summary>'+
        '<ul>'+batch.map(row).join('')+'</ul></details></li>';
    }).join('');
    return banner+'<div class="inbox-list"><div class="inbox-bulk">'+toolbar()+'</div>'+
      [...groups.values()].sort((a,b)=>group==='focus'?Number(!!b.list[0].priority)-Number(!!a.list[0].priority):0).map(({label,list})=>(label?'<h2>'+(group==='project'?projectLink(list[0].projectId):e(label))+' <span>'+list.length+'</span></h2>':'')+
        '<ul>'+renderRows(list)+'</ul>').join('')+'</div>';
  }
  function updateSelection(){
    const bar=app.querySelector('.inbox-bulk');
    bar.innerHTML=toolbar();
    bar.querySelector('input').indeterminate=selected.size>0&&selected.size<visible.length;
    app.querySelectorAll('.inbox-row').forEach(el=>{
      const active=selected.has(el.dataset.event);
      el.classList.toggle('is-selected',active);
      el.querySelector('input').checked=active;
    });
  }
  function refresh(){
    const target=app.querySelector('.inbox-results');
    if(!target)return;
    target.innerHTML=results();
    app.querySelector('.inbox-controls nav').innerHTML=tabs();
  }
  app.addEventListener('input',event=>{
    if(!event.target.matches('.inbox-search input'))return;
    query=event.target.value;selected.clear();refresh();
  });
  app.addEventListener('change',event=>{
    const input=event.target;
    if(!input.closest('.inbox-page'))return;
    if(input.dataset.inboxSetting){
      if(input.dataset.inboxSetting==='order')order=input.value;
      else group=input.value;
      refresh();return;
    }
    if(!input.matches('input[type=checkbox]'))return;
    const row=input.closest('[data-event]');
    for(const id of row?[row.dataset.event]:visible.map(r=>r.id))input.checked?selected.add(id):selected.delete(id);
    updateSelection();
    if(!row)app.querySelector('[data-select-visible]').focus({preventScroll:true});
  });
  app.addEventListener('click',async event=>{
    const btn=event.target.closest('[data-inbox]');
    if(!btn||busy)return;
    let op=btn.dataset.inbox;
    if(op==='filter'||op==='reset'){
      tab=btn.dataset.filter||'all';
      if(op==='reset'){if(query)tab=app.querySelector('[data-filter][aria-pressed=true]').dataset.filter;query='';app.querySelector('.inbox-search input').value='';}
      selected.clear();refresh();
      app.querySelector('.inbox-controls [aria-pressed=true]').focus({preventScroll:true});return;
    }
    if(op==='clear'){selected.clear();updateSelection();return;}
    const source=btn.closest('[data-event]')?.dataset.event;
    const item=visible.find(r=>r.id===source);
    let ids=source?[source]:[...selected];
    if(op==='cleanup'){ids=visible.filter(r=>r.read&&!r.saved&&!r.priority).map(r=>r.id);op='done';}
    if(op==='read-visible'){ids=visible.filter(r=>!r.read).map(r=>r.id);op='read';}
    const opening=op==='open';
    if(opening&&item.read){open(item);return;}
    busy=true;
    const person=actor;
    const list=app.querySelector('.inbox-page');
    try{
      const ok=await save(opening?'read':op,ids);
      if(!ok||context().actor!==person||!list?.isConnected)return;
      selected.clear();
      if(opening)open(item);
      else {
        context().render();
        const focus=source&&[...app.querySelectorAll('.inbox-row')].find(el=>el.dataset.event===source);
        (focus?.querySelector('.inbox-open')||app.querySelector('.inbox-controls [aria-pressed=true]'))?.focus({preventScroll:true});
      }
    }finally{busy=false;}
  });
  page.openEvent=event=>{
    if(!event.read)save('read',[event.id]);
    open(event);
  };
  page.snapshot=()=>({actor,tab,query,order,group,selected:[...selected]});
  page.restore=state=>{
    ({actor,tab,query,order,group}=state);
    selected.clear();state.selected.forEach(id=>selected.add(id));
  };
  return page;
}
