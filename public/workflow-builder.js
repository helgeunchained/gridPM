import { bootstrapIcon } from './bootstrap-icons.js';
import { connectorRoute, connectorAnchors, connectorPath, connectorPreview } from './connectors.js';
import { canvasCardWidth, creatableItemTypes } from './project-data.js';

export function mountWorkflowBuilder(host, { workflow, template, existing, methods, typeNames, typeIcons, card, icon, escape, save }) {
  const e = escape;
  const draft = structuredClone(template || { items: [], links: [] });
  const title = host.querySelector('[name="workflow-title"]');
  const method = host.querySelector('[name="workflow-method"]');
  const viewport = host.querySelector('.workflow-builder-camera');
  const grid = viewport.querySelector('.canvas-grid');
  const editor = host.querySelector('.workflow-builder-inspector');
  const tooltip = host.querySelector('.workflow-builder-hint');
  const picker = host.querySelector('.workflow-builder-picker');
  const trash = host.querySelector('.workflow-builder-trash');
  const undo = [];
  const selected = new Set();
  let selectedLink = null;
  let mode = 'select';
  let source = null;
  let snap = false;
  let gesture;
  let camera = { x: 30, y: 36, zoom: 1 };

  const types = () => creatableItemTypes(method.value).filter(type => type !== 'product_backlog');
  method.replaceChildren(...methods.map(([id,label]) => new Option(label, id)));
  if (workflow) method.value = workflow.method;
  method.disabled = existing;
  title.value = workflow?.title || '';
  const snapshot=()=>JSON.stringify([title.value,method.value,draft]);
  const initial=snapshot();
  host.hasChanges=()=>snapshot()!==initial||(!editor.hidden&&editor.dataset.changed==='true');
  host.reloadDraft=()=>host.hasChanges()?{
    id:workflow?.id,version:workflow?.version,title:title.value,method:method.value,
    items:draft.items,links:draft.links,camera,selected:[...selected],
    inspector:editor.hidden?null:[editor.elements.itemTitle.value,editor.elements.description.value]
  }:null;
  host.restoreDraft=saved=>{
    if(saved.id!==workflow?.id||saved.version!==workflow?.version)return false;
    if(saved.items.some(item=>!Number.isFinite(item.x)||!Number.isFinite(item.y)))return false;
    title.value=saved.title;
    if(!existing)method.value=saved.method==='scrum'?'agile':saved.method;
    draft.items=saved.items;
    draft.links=saved.links;
    camera=saved.camera;
    selected.clear();
    saved.selected.forEach(id=>selected.add(id));
    paint();transform();inspect();
    if(saved.inspector&&!editor.hidden){
      [editor.elements.itemTitle.value,editor.elements.description.value]=saved.inspector;
      editor.dataset.changed='true';
    }else editor.hidden=true;
    return true;
  };
  editor.addEventListener('input',()=>{editor.dataset.changed='true';});
  const remember = () => {
    undo.push(structuredClone(draft));
    if (undo.length > 40) undo.shift();
    host.querySelector('[data-builder="undo"]').disabled = false;
  };
  const screen = (x,y) => {
    const rect = viewport.getBoundingClientRect();
    return { x: x-rect.left, y: y-rect.top };
  };
  const world = (x,y) => {
    const p = screen(x,y);
    return { x: (p.x-camera.x)/camera.zoom, y: (p.y-camera.y)/camera.zoom };
  };
  function transform() {
    grid.style.transform = `translate(${camera.x}px,${camera.y}px) scale(${camera.zoom})`;
    viewport.style.backgroundSize = `${18*camera.zoom}px ${18*camera.zoom}px`;
    viewport.style.backgroundPosition = `${camera.x}px ${camera.y}px`;
    host.querySelector('[data-builder="reset"]').textContent = Math.round(camera.zoom*100)+' %';
  }
  function zoom(next, point = {x: viewport.clientWidth/2, y: viewport.clientHeight/2}) {
    next = Math.max(.12, Math.min(3, next));
    const ratio = next/camera.zoom;
    camera = { x: point.x-(point.x-camera.x)*ratio, y: point.y-(point.y-camera.y)*ratio, zoom: next };
    transform();
  }
  function fit() {
    if (!draft.items.length) { camera = {x:30,y:36,zoom:1}; transform(); return; }
    const left = Math.min(...draft.items.map(item => item.x));
    const top = Math.min(...draft.items.map(item => item.y));
    const width = Math.max(...draft.items.map(item => item.x+canvasCardWidth(item)))-left;
    const height = Math.max(...draft.items.map(item => item.y+110))-top;
    const scale = Math.max(.12,Math.min(1,(viewport.clientWidth-64)/width,(viewport.clientHeight-100)/height));
    camera = { x: (viewport.clientWidth-width*scale)/2-left*scale, y: 36-top*scale, zoom: scale };
    transform();
  }
  function cardBoxes() {
    return new Map([...grid.querySelectorAll('[data-workflow-card]')].map(node => {
      const body = node.querySelector('.card-button');
      return [node.dataset.workflowCard, {
        x: node.offsetLeft+body.offsetLeft, y: node.offsetTop+body.offsetTop,
        width: body.offsetWidth, height: body.offsetHeight
      }];
    }));
  }
  function connections() {
    const svg = grid.querySelector('svg.connections');
    const boxes=cardBoxes();
    let handles='';
    svg.innerHTML = '<defs><marker id="workflow-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" fill="context-stroke"/></marker></defs>'+draft.links.map((link,index) => {
      const a = boxes.get(link.source), b = boxes.get(link.target);
      if (!a || !b) return '';
      const points=connectorRoute(a,b,[...boxes.values()].filter(box=>box!==a&&box!==b)), path=connectorPath(points);
      if(selectedLink===link && link.type==='blocks'){
        handles=[['source',points[0],'Startpunkt'],['target',points.at(-1),'Endpunkt']].map(([end,[x,y],label])=>
          '<button type="button" class="link-port link-handle wf-link-handle" data-workflow-end="'+end+'" aria-label="'+label+' umhängen" title="'+label+' umhängen" style="left:'+x+'px;top:'+y+'px"></button>').join('');
      }
      return '<path class="workflow-link'+(selectedLink===link?' chosen':'')+'" marker-end="url(#workflow-arrow)" d="'+path+'"/>'+
        '<path class="workflow-link-hit" data-workflow-link="'+index+'" d="'+path+'"/>';
    }).join('');
    const ports=grid.querySelector('.workflow-ports');
    ports.innerHTML=[...boxes].map(([id,box])=>connectorAnchors(box).map(([x,y,side])=>
      '<button type="button" class="link-port wf-port" data-workflow-port="'+e(id)+'" aria-label="'+
      e('Verbinden: '+draft.items.find(item=>item.id===id).title+', '+side)+'" title="Verbindung ziehen" style="left:'+x+'px;top:'+y+'px"></button>').join('')).join('')+handles;
  }
  function paint() {
    grid.innerHTML = '<svg class="connections" width="1" height="1" aria-hidden="true"></svg><div class="workflow-ports"></div>'+draft.items.map(item =>
      '<div class="node workflow-builder-node'+(selected.has(item.id)||source===item.id?' chosen':'')+'" data-workflow-card="'+e(item.id)+
      '" tabindex="0" role="button" aria-label="'+e(item.title)+'" style="left:'+item.x+'px;top:'+item.y+'px;width:'+canvasCardWidth(item)+'px">'+
      card({ ...item.props, id:item.id, title:item.title, type:item.type, status:'todo' }, true)+'</div>').join('');
    connections();
    method.disabled = existing || draft.items.length > 0;
    host.querySelector('.workflow-builder-empty').hidden = draft.items.length > 0;
    host.querySelector('[data-builder="remove"]').disabled = !selected.size && !selectedLink;
  }
  function inspect(focus = false) {
    const item = selected.size===1 && draft.items.find(entry => selected.has(entry.id));
    editor.hidden = !item;
    if (!item) return;
    delete editor.dataset.changed;
    editor.querySelector('h3').textContent = typeNames[item.type];
    editor.elements.itemTitle.value = item.title;
    editor.elements.description.value = item.props.description || '';
    if (focus) editor.elements.itemTitle.focus();
  }
  function setMode(next) {
    mode = next;
    source = null;
    viewport.dataset.mode = mode;
    for (const button of host.querySelectorAll('[data-builder-mode]')) {
      button.setAttribute('aria-pressed',String(button.dataset.builderMode===mode));
    }
    tooltip.textContent = mode==='link'?'Ziehe von einem Anschlusspunkt zur nächsten Karte.':
      mode==='frame'?'Ziehe einen Rahmen über die Karten, die du gemeinsam verschieben möchtest.':'';
    paint();
  }
  function position(value) {
    return Math.max(-100000, Math.min(100000, snap ? Math.round(value/18)*18 : Math.round(value)));
  }
  const actionButton = (action, label, content, extra='') =>
    '<button type="button" class="tool" data-builder="'+action+'" aria-label="'+label+'" title="'+label+'" '+extra+'>'+content+'</button>';
  host.querySelector('.canvas-tools').innerHTML = '<div class="tool-group">'+
    actionButton('snap','Am Raster ausrichten',bootstrapIcon('magnet'),'aria-pressed="false"')+
    actionButton('undo','Rückgängig',icon('undo'),'disabled')+'</div><div class="tool-group">'+
    actionButton('select','Auswählen',icon('cursor'),'data-builder-mode="select" aria-pressed="true"')+
    actionButton('pan','Arbeitsfläche verschieben',bootstrapIcon('hand-index'),'data-builder-mode="pan" aria-pressed="false"')+
    actionButton('frame','Mehrere Karten auswählen',bootstrapIcon('bounding-box'),'data-builder-mode="frame" aria-pressed="false"')+
    actionButton('link','Karten verbinden',icon('connect'),'data-builder-mode="link" aria-pressed="false"')+'</div><div class="tool-group">'+
    actionButton('add','Item hinzufügen',bootstrapIcon('plus-lg'),'aria-expanded="false"')+
    actionButton('remove','Auswahl löschen',bootstrapIcon('trash'),'disabled')+'</div>';
  host.querySelector('.canvas-zoom').innerHTML = actionButton('out','Verkleinern',bootstrapIcon('dash-lg'))+
    actionButton('reset','Zoom zurücksetzen','100 %')+actionButton('in','Vergrößern',bootstrapIcon('plus-lg'))+actionButton('fit','Alle Items einpassen',bootstrapIcon('arrows-fullscreen'));

  function saveLink(from,to,previous=null) {
    if (!from || !to || from===to) return;
    if (draft.links.some(link=>link.source===from&&link.target===to&&link.type==='blocks')) return;
    const visited = new Set([to]);
    const queue = [to];
    while (queue.length) {
      const current = queue.pop();
      if (current===from) { tooltip.textContent='Diese Verbindung würde einen Kreis erzeugen.'; return; }
      for(const link of draft.links) {
        if(link!==previous&&link.type==='blocks'&&link.source===current&&!visited.has(link.target)){
          visited.add(link.target);queue.push(link.target);
        }
      }
    }
    remember();
    const link={source:from,target:to,type:'blocks'};
    if(previous)draft.links[draft.links.indexOf(previous)]=link;
    else draft.links.push(link);
    selected.clear();selectedLink=link;source=null;
    tooltip.textContent='Ziehe einen Endpunkt, um die Verbindung umzuhängen.';
    paint();inspect();
  }
  let pendingEnd=null;
  function chooseItem(id) {
    if (pendingEnd && selectedLink) {
      const end=pendingEnd;pendingEnd=null;
      saveLink(end==='source'?id:selectedLink.source,end==='target'?id:selectedLink.target,selectedLink);
      return;
    }
    if (mode==='link') {
      if (!source) {
        source=id;selected.clear();selectedLink=null;
        tooltip.textContent='Wähle jetzt die Nachfolgerkarte.';
        paint();inspect();
      } else if (source!==id) saveLink(source,id);
      return;
    }
    selected.clear(); selected.add(id); selectedLink = null;
    paint(); inspect(true);
  }
  const targetAt = event => {
    const element=document.elementFromPoint(event.clientX,event.clientY);
    const target=element?.closest('[data-workflow-port],[data-workflow-card]');
    return target&&viewport.contains(target)?target.dataset.workflowPort||target.dataset.workflowCard:null;
  };
  viewport.addEventListener('pointermove',event=>{
    if(gesture)return;
    const id=targetAt(event);
    if(id)viewport.dataset.hoverCard=id;
    else if(!event.target.closest('.workflow-ports button'))delete viewport.dataset.hoverCard;
    for(const port of grid.querySelectorAll('.wf-port'))port.classList.toggle('near-card',port.dataset.workflowPort===id);
  });
  viewport.addEventListener('pointerleave',()=>{
    for(const port of grid.querySelectorAll('.wf-port'))port.classList.remove('near-card');
  });
  viewport.addEventListener('click',event=>{
    if(event.detail!==0)return;
    const port=event.target.closest('[data-workflow-port]');
    const end=event.target.closest('[data-workflow-end]');
    if(end){pendingEnd=end.dataset.workflowEnd;setMode('link');tooltip.textContent='Wähle die neue Anschlusskarte.';}
    if(port){if(mode!=='link')setMode('link');chooseItem(port.dataset.workflowPort);}
  });
  viewport.addEventListener('pointerdown', event => {
    if (event.button!==0 && event.button!==1) return;
    const node = event.target.closest('[data-workflow-card]');
    const link = event.target.closest('[data-workflow-link]');
    if (link && ['select','link'].includes(mode)) {
      selected.clear(); selectedLink = draft.links[Number(link.dataset.workflowLink)];
      tooltip.textContent=selectedLink.type==='blocks'?'Ziehe einen Endpunkt auf eine andere Karte.':'Diese Linie zeigt eine Zuordnung.';
      paint(); inspect(); return;
    }
    const {clientX:x,clientY:y} = event;
    const port=event.target.closest('[data-workflow-port]');
    const end=event.target.closest('[data-workflow-end]');
    if(event.button===0&&(end||port||node&&mode==='link')){
      const previous=end?selectedLink:null, moving=end?.dataset.workflowEnd;
      gesture={kind:'link',x,y,id:previous?(moving==='source'?previous.target:previous.source):port?.dataset.workflowPort||node.dataset.workflowCard,previous,moving};
    } else if (mode==='pan' || event.button===1 || (!node && mode==='select')) {
      gesture = { kind:'pan', x,y, camera:{...camera} };
    } else if (mode==='frame') {
      gesture = { kind:'frame', x,y };
      const box = viewport.querySelector('.workflow-builder-marquee');
      const p = screen(x,y);
      Object.assign(box.style,{ left:p.x+'px', top:p.y+'px', width:'0px', height:'0px' });
      box.hidden = false;
    } else if (node) {
      const id = node.dataset.workflowCard;
      if (mode==='link') { chooseItem(id); return; }
      if (!selected.has(id)) { selected.clear(); selected.add(id); }
      selectedLink = null;
      gesture = { kind:'cards', id,x,y, points:draft.items.filter(item => selected.has(item.id)).map(item => ({id:item.id,x:item.x,y:item.y})) };
    } else return;
    event.preventDefault();
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!gesture) return;
    const dx = event.clientX-gesture.x, dy = event.clientY-gesture.y;
    if (!gesture.moved && Math.hypot(dx,dy)<4) return;
    if (!gesture.moved && gesture.kind==='cards') { remember(); trash.hidden=false; }
    gesture.moved = true;
    if (gesture.kind==='pan') {
      camera.x = gesture.camera.x+dx; camera.y = gesture.camera.y+dy; transform();
    } else if (gesture.kind==='cards') {
      const anchor = gesture.points.find(point => point.id===gesture.id);
      const shiftX = position(anchor.x+dx/camera.zoom)-anchor.x;
      const shiftY = position(anchor.y+dy/camera.zoom)-anchor.y;
      for (const old of gesture.points) {
        const card = draft.items.find(item => item.id===old.id);
        Object.assign(card,{x:old.x+shiftX,y:old.y+shiftY});
        const node = grid.querySelector('[data-workflow-card="'+CSS.escape(old.id)+'"]');
        Object.assign(node.style,{left:card.x+'px',top:card.y+'px'});
        node.classList.add('chosen');
      }
      connections();
      trash.classList.toggle('over',overTrash(event));
    } else if(gesture.kind==='link'){
      viewport.classList.add('connecting');
      const target=targetAt(event);
      const boxes=cardBoxes();
      const from=boxes.get(gesture.id), to=target!==gesture.id&&boxes.get(target);
      grid.querySelector('.link-preview')?.remove();
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('class','link-preview');
      const obstacles=[...boxes.values()].filter(box=>box!==from&&box!==to);
      path.setAttribute('d',to?connectorPath(gesture.moving==='source'?connectorRoute(to,from,obstacles):connectorRoute(from,to,obstacles)):
        connectorPreview(from,world(event.clientX,event.clientY)));
      grid.querySelector('.connections').append(path);
      for(const node of grid.querySelectorAll('[data-workflow-card]'))node.classList.toggle('connector-target',Boolean(to)&&node.dataset.workflowCard===target);
    } else {
      const p = screen(gesture.x,gesture.y);
      Object.assign(viewport.querySelector('.workflow-builder-marquee').style,{
        left:p.x+Math.min(0,dx)+'px',top:p.y+Math.min(0,dy)+'px',width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'
      });
    }
  });
  function overTrash(event) {
    const rect = trash.getBoundingClientRect();
    return event.clientX>=rect.left && event.clientX<=rect.right && event.clientY>=rect.top && event.clientY<=rect.bottom;
  }
  function endPointer(event) {
    if (!gesture) return;
    const finished = gesture; gesture = null;
    const discard = !trash.hidden && event.type==='pointerup' && overTrash(event);
    trash.hidden = true;
    trash.classList.remove('over');
    if (discard) { remove(false); return; }
    if(finished.kind==='link'){
      viewport.classList.remove('connecting');
      grid.querySelector('.link-preview')?.remove();
      for(const node of grid.querySelectorAll('.connector-target'))node.classList.remove('connector-target');
      if(event.type!=='pointerup')return;
      if(finished.moved){
        const target=targetAt(event);
        if(finished.moving==='source')saveLink(target,finished.id,finished.previous);
        else saveLink(finished.id,target,finished.previous);
      }else if(finished.moving){
        pendingEnd=finished.moving;setMode('link');tooltip.textContent='Wähle die neue Anschlusskarte.';
      }else{
        if(mode!=='link')setMode('link');
        chooseItem(finished.id);
      }
      return;
    }
    viewport.querySelector('.workflow-builder-marquee').hidden = true;
    if (finished.kind==='frame') {
      selected.clear(); selectedLink = null;
      if (finished.moved && event.type==='pointerup') {
        const a = screen(finished.x,finished.y), b = screen(event.clientX,event.clientY);
        for (const node of grid.querySelectorAll('[data-workflow-card]')) {
          const rect = node.getBoundingClientRect(), p = screen(rect.left+rect.width/2,rect.top+rect.height/2);
          if (p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)) selected.add(node.dataset.workflowCard);
        }
      }
      setMode('select'); inspect(); return;
    }
    if (!finished.moved && finished.kind==='cards' && event.type==='pointerup') { chooseItem(finished.id); return; }
    if (!finished.moved && finished.kind==='pan' && mode==='select') { selected.clear(); selectedLink = null; }
    paint(); inspect();
  }
  viewport.addEventListener('pointerup',endPointer);
  viewport.addEventListener('pointercancel',endPointer);
  viewport.addEventListener('wheel', event => {
    if (event.target.closest('button')) return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) zoom(camera.zoom*Math.exp(-event.deltaY*.012),screen(event.clientX,event.clientY));
    else { camera.x-=event.deltaX; camera.y-=event.deltaY; transform(); }
  },{passive:false});
  viewport.addEventListener('keydown', event => {
    const node = event.target.closest('[data-workflow-card]');
    if (node && ['Enter',' '].includes(event.key)) { event.preventDefault(); chooseItem(node.dataset.workflowCard); }
    if (['Delete','Backspace'].includes(event.key)) { event.preventDefault(); remove(); }
  });

  function remove(record=true) {
    if (!selected.size && !selectedLink) return;
    if (record) remember();
    draft.items = draft.items.filter(item => !selected.has(item.id));
    draft.links = draft.links.filter(link => link!==selectedLink&&!selected.has(link.source)&&!selected.has(link.target));
    selected.clear(); selectedLink = null; source = null;
    paint(); inspect();
  }
  editor.addEventListener('submit', event => {
    event.preventDefault();
    if (selected.size!==1) return;
    const item = draft.items.find(entry => selected.has(entry.id));
    const text = editor.elements.itemTitle.value.trim();
    if (!text) { editor.elements.itemTitle.focus(); return; }
    remember();
    item.title = text;
    item.props.description = editor.elements.description.value;
    editor.hidden = true;
    paint();
  });
  method.addEventListener('change', () => { picker.hidden = true; host.querySelector('[data-builder="add"]').setAttribute('aria-expanded','false'); });
  host.addEventListener('click', event => {
    const button = event.target.closest('[data-builder]');
    if (!button) return;
    const action = button.dataset.builder;
    if (button.dataset.builderMode) { setMode(action); inspect(); return; }
    if (action==='snap') { snap=!snap; button.setAttribute('aria-pressed',String(snap)); }
    if (action==='in') zoom(camera.zoom*1.2);
    if (action==='out') zoom(camera.zoom/1.2);
    if (action==='reset') zoom(1);
    if (action==='fit') fit();
    if (action==='remove') remove();
    if (action==='inspect-close') editor.hidden = true;
    if (action==='undo' && undo.length) {
      Object.assign(draft,undo.pop()); selected.clear(); selectedLink=null; source=null;
      button.disabled = !undo.length; paint(); inspect();
    }
    if (action==='add') {
      picker.hidden = !picker.hidden;
      button.setAttribute('aria-expanded',String(!picker.hidden));
      picker.innerHTML = types().map(type => '<button type="button" class="button" data-builder="add-type" data-type="'+type+'">'+icon(typeIcons[type])+e(typeNames[type])+'</button>').join('');
      if (!picker.hidden) picker.querySelector('button')?.focus();
    }
    if (action==='add-type') {
      remember(); setMode('select');
      const type = button.dataset.type;
      const id = crypto.randomUUID();
      const width = canvasCardWidth({type});
      const center = {x:(viewport.clientWidth/2-camera.x)/camera.zoom-width/2,y:(viewport.clientHeight/2-camera.y)/camera.zoom-44};
      const candidates = [center];
      for (let distance=1; distance<=draft.items.length+1; distance++) {
        const dx = distance*(width+36), dy = distance*144;
        candidates.push({x:center.x+dx,y:center.y},{x:center.x-dx,y:center.y},{x:center.x,y:center.y+dy},{x:center.x,y:center.y-dy});
      }
      const free = candidates.map(({x,y})=>({x:position(x),y:position(y)})).filter(p=>!draft.items.some(item =>
        p.x<item.x+canvasCardWidth(item)+18&&p.x+width+18>item.x&&p.y<item.y+116&&p.y+116>item.y));
      const p = free.find(point=>point.x*camera.zoom+camera.x>=0&&(point.x+width)*camera.zoom+camera.x<=viewport.clientWidth&&
        point.y*camera.zoom+camera.y>=0&&(point.y+108)*camera.zoom+camera.y<=viewport.clientHeight-70) || free[0];
      if (!p) { tooltip.textContent='Im Workflow-Editor wurde kein freier Platz gefunden.'; return; }
      draft.items.push({id,type,title:typeNames[type],props:{},...p});
      const right=(p.x+width)*camera.zoom+camera.x, bottom=(p.y+108)*camera.zoom+camera.y;
      if(p.x*camera.zoom+camera.x<0||p.y*camera.zoom+camera.y<0||right>viewport.clientWidth||bottom>viewport.clientHeight-70)fit();
      picker.hidden = true;
      host.querySelector('[data-builder="add"]').setAttribute('aria-expanded','false');
      chooseItem(id);
    }
    if (action==='save') {
      if (!title.reportValidity()) return;
      if (!draft.items.length) { tooltip.textContent = 'Füge mindestens ein Item hinzu.'; return; }
      if (!editor.hidden && editor.elements.itemTitle.reportValidity()) editor.requestSubmit();
      if (!editor.hidden) return;
      button.disabled = true;
      Promise.resolve(save({title:title.value.trim(),method:method.value,items:draft.items,links:draft.links})).finally(() => { button.disabled=false; });
    }
  });
  paint();
  fit();
  document.fonts.ready.then(() => { if (host.isConnected) connections(); });
}
