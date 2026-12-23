// Every source presents a root, folders with parent IDs and versioned files.
// Only local libraries expose writes. No provider credentials enter the browser.
export function assetLibraries(data,projectId){
  const libraries=[
    ...(projectId?[{id:'project',title:'Projekt',symbol:'project',projectId}]:[]),
    {id:'global',title:'Global',symbol:'building',projectId:null},
    {id:'templates',title:'Vorlagen',symbol:'templates',projectId:null}
  ];
  const providers={github:['GitHub','repository'],google_drive:['Google Drive','drive'],m365:['Microsoft 365','cloud']};
  for(const entry of data.assetSources||[]){
    if(entry.connected!==true||!Object.hasOwn(providers,entry.provider)||entry.projectId&&entry.projectId!==projectId)continue;
    const [title,symbol]=providers[entry.provider];
    libraries.push({id:'source-'+entry.id,title,symbol,external:true,folders:entry.folders||[],files:entry.files||[]});
  }
  return libraries;
}
export function localLibrary(asset){
  return asset.library||(asset.isTemplate?'templates':asset.projectId?'project':'global');
}
export function libraryQuery(library,projectId){
  const params=new URLSearchParams({library});
  if(library==='project')params.set('project',projectId);
  return params;
}
export function assetBrowser({data,library,state,editable,manageable=editable,e,b,icon,preview,previewId,person,resultsOnly}){
  const matches=entry=>localLibrary(entry)===library.id&&(entry.projectId||null)===library.projectId;
  const folders=library.external?library.folders:(data.assetFolders||[]).filter(matches);
  const files=library.external?library.files:data.assets.filter(matches);
  const folderMap=new Map(folders.map(f=>[f.id,f]));
  const trail=id=>{
    const route=[],seen=new Set();
    while(folderMap.has(id)&&!seen.has(id)){
      seen.add(id);
      const folder=folderMap.get(id);
      route.unshift(folder);
      id=folder.parentId;
    }
    return route;
  };
  if(!folderMap.has(state.folder))state.folder=null;
  const tool=(symbol,label,action,id='')=>b(icon(symbol),action,
    'data-id="'+e(id)+'" title="'+e(label)+'" aria-label="'+e(label)+'"','icon-button asset-tool');
  const folderLink=(id,title)=>b(e(title),'asset-folder','data-id="'+e(id)+'"','asset-crumb');
  const crumbs=[folderLink('',library.title),...trail(state.folder).map(f=>folderLink(f.id,f.name))];
  const formatSize=size=>!Number.isFinite(size)?'—':new Intl.NumberFormat('de-DE',{maximumFractionDigits:1})
    .format(size>=1048576?size/1048576:size>=1024?size/1024:size)+(size>=1048576?' MB':size>=1024?' KB':' B');
  const stamp=date=>date?new Date(date).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}):'—';
  const byName=new Intl.Collator('de',{numeric:true,sensitivity:'base'});
  const search=state.search.trim().toLocaleLowerCase('de');
  function visible(parent,title){
    if(!search)return (parent||null)===state.folder;
    return title.toLocaleLowerCase('de').includes(search)&&(!state.folder||trail(parent).some(f=>f.id===state.folder));
  }
  const location=parent=>search&&parent&&parent!==state.folder?'<small>'+e(trail(parent).map(f=>f.name).join(' / '))+'</small>':'';
  const versions=new Map();
  for(const file of files){
    const key=file.rootId||file.id;
    if(!versions.has(key))versions.set(key,[]);
    versions.get(key).push(file);
  }
  const dragAttrs=(kind,id)=>manageable?' draggable="true" data-asset-kind="'+kind+'" data-asset-id="'+e(id)+'"':'';
  const menu=title=>manageable?b(icon('more'),'asset-menu','aria-haspopup="menu" aria-expanded="false" aria-label="Aktionen für '+e(title)+'" title="Weitere Aktionen"','icon-button asset-tool'):'';
  function fileRow(file,older=false){
    const title=older?file.filename:file.baseTitle||file.title||file.filename;
    const canOpen=!library.external&&file.provider==='upload';
    const name=icon('file')+'<span>'+e(title)+(file.version>1&&file.filename!==title?'<small>'+e(file.filename)+'</small>':'')+location(file.folderId)+'</span>';
    const link=canOpen?b(name,'preview-project-file','data-id="'+e(file.id)+'" aria-pressed="'+(file.id===previewId)+'"','asset-link'):'<span class="asset-link">'+name+'</span>';
    return '<div class="asset-row'+(older?' prior-version':'')+'"'+(older?'':dragAttrs('file',file.rootId||file.id))+'>'+link+
      '<span class="asset-date" title="'+e(file.uploadedBy?person(file.uploadedBy):'')+'">'+stamp(file.uploadedAt)+'</span>'+
      '<span class="asset-size">'+formatSize(file.size)+'</span><span class="asset-actions">'+
      (file.version?'<small>v'+e(file.version)+'</small>':'')+
      (canOpen&&editable&&!older?tool('newVersion','Neue Version hochladen','asset-version',file.rootId):'')+
      (canOpen?tool('download','Herunterladen','download-project-file',file.id):'')+(older?'':menu(title))+'</span></div>';
  }
  function rows(){
    const dirs=folders.filter(f=>visible(f.parentId,f.name)).sort((a,b)=>byName.compare(a.name,b.name));
    const groups=[...versions.values()].filter(group=>group.some(f=>visible(f.folderId,[f.baseTitle,f.filename,f.title].join(' '))))
      .sort((a,b)=>byName.compare(a[0].baseTitle||a[0].title,b[0].baseTitle||b[0].title));
    const html=dirs.map(f=>'<div class="asset-row"'+dragAttrs('folder',f.id)+'>'+b(icon('directory')+'<span>'+e(f.name)+location(f.parentId)+'</span>',
      'asset-folder','data-id="'+e(f.id)+'"','asset-link')+'<span class="asset-date">'+stamp(f.createdAt)+'</span><span class="asset-size">—</span><span class="asset-actions">'+menu(f.name)+'</span></div>').join('')+
      groups.map(group=>{
        group.sort((a,b)=>b.version-a.version);
        return fileRow(group[0])+(group.length>1?'<details class="asset-history"><summary>Frühere Versionen ('+(group.length-1)+')</summary>'+
          group.slice(1).map(f=>fileRow(f,true)).join('')+'</details>':'');
      }).join('');
    return html||'<p class="asset-empty muted">'+(search?'Keine passenden Dateien oder Ordner.':'Dieser Ordner ist leer.')+'</p>';
  }
  if(resultsOnly)return rows();
  const drop=editable?b(icon('upload')+'<strong>Datei-Upload</strong><span>Um deine Dateien hinzuzufügen, ziehe sie hier hin und lasse los.</span><small>Maximal 10 MB pro Datei</small>',
    'asset-pick','','asset-drop')+'<input type="file" id="asset-picker" multiple hidden>':'';
  return drop+'<div role="status" class="asset-progress">'+e(state.progress)+'</div>'+
    '<div class="asset-toolbar"><nav aria-label="Ordnerpfad">'+crumbs.join(icon('right'))+'</nav>'+
    '<div class="asset-controls"><label>'+icon('search')+'<input type="search" id="asset-search" aria-label="Dateien und Ordner suchen" placeholder="Dateien und Ordner suchen" value="'+e(state.search)+'"></label>'+
    (editable?tool('upload','Dateien hochladen','asset-pick')+tool('newFolder','Neuer Ordner','asset-new-folder'):'')+'</div></div>'+
    '<div class="file-browser"><div class="asset-table"><div class="asset-row asset-head"><span>Name</span><span class="asset-date">Datum</span><span class="asset-size">Größe</span><span></span></div>'+
    '<div id="asset-results">'+rows()+'</div></div><aside class="file-preview" aria-label="Dateivorschau" '+(previewId?'':'hidden')+'>'+
    preview+'</aside></div>';
}

// Work with logical files, never a single revision. Both the confirmation
// dialog and the server derive the subtree from the same workspace snapshot.
export function assetTree(data,library,projectId,kind,id){
  const matches=entry=>localLibrary(entry)===library&&(entry.projectId||null)===projectId;
  const folders=(data.assetFolders||[]).filter(matches);
  const files=data.assets.filter(matches);
  const isFolder=kind==='folder';
  const entry=isFolder?folders.find(f=>f.id===id):files.find(f=>(f.rootId||f.id)===id);
  if(!entry)return null;
  const children=new Map();
  for(const f of folders){
    if(!children.has(f.parentId))children.set(f.parentId,[]);
    children.get(f.parentId).push(f.id);
  }
  const subtree=new Set(isFolder?[id]:[]);
  for(const parent of subtree)for(const child of children.get(parent)||[])subtree.add(child);
  const versions=files.filter(f=>isFolder?subtree.has(f.folderId):(f.rootId||f.id)===id);
  const roots=new Set(versions.map(f=>f.rootId||f.id));
  const parent=(isFolder?entry.parentId:entry.folderId)||null;
  const title=isFolder?entry.name:entry.baseTitle||entry.title||entry.filename;
  return {folders,files,subtree,versions,roots,parent,title};
}
