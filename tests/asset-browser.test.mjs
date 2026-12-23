import test from 'node:test';
import assert from 'node:assert/strict';
import {assetBrowser,assetLibraries,libraryQuery,assetTree} from '../public/asset-browser.js';

const data={
  assetFolders:[{library:'project',id:'folder',name:'Material',projectId:'one'}],
  assets:[
    {id:'legacy',projectId:'one',title:'Altbestand'},
    {id:'two',projectId:'two',title:'Anderes Projekt'},
    {id:'global',library:'global',title:'Unternehmen'},
    {id:'sample',library:'templates',title:'Muster'},
    ...[1,2].map(version=>({id:'v'+version,projectId:'one',library:'project',folderId:'folder',
      provider:'upload',rootId:'v1',version,baseTitle:'Plan',filename:'Anhang'+version}))
  ]
};
function list(id,state={}){
  return assetBrowser({data,library:assetLibraries(data,'one').find(l=>l.id===id),
    state:{search:'',...state},resultsOnly:true,e:String,b:label=>label,icon:()=>''});
}
test('Company and project libraries stay separate',()=>{
  assert.deepEqual(assetLibraries(data,null).map(l=>l.id),['global','templates']);
  assert.equal(libraryQuery('global','one').has('project'),false);
  assert.equal(libraryQuery('project','one').get('project'),'one');
  assert.match(list('project'),/Altbestand/);
  assert.doesNotMatch(list('project'),/Anderes Projekt|Unternehmen|Muster|Anhang/);
  assert.match(list('global'),/Unternehmen/);
  assert.doesNotMatch(list('global'),/Muster|Material|Altbestand/);
  assert.match(list('templates'),/Muster/);
});
test('Search includes subfolders and groups versions newest first',()=>{
  const results=list('project',{search:'anhang1'});
  assert.match(results,/Material/);
  assert.match(results,/Anhang2.*Frühere Versionen.*Anhang1/s);
  assert.doesNotMatch(list('project',{folder:'folder'}),/Altbestand/);
});
test('Only connected sources in the current scope have tabs',()=>{
  const assetSources=[{provider:'github',connected:false},{provider:'google_drive',connected:true,id:'1'},
    {provider:'m365',connected:true,projectId:'two',id:'2'}];
  assert.deepEqual(assetLibraries({...data,assetSources},'one').filter(l=>l.external).map(l=>l.title),['Google Drive']);
});
test('A folder move excludes descendants and includes all versions once',()=>{
  const workspace=structuredClone(data);
  workspace.assetFolders.push({id:'child',parentId:'folder',projectId:'one',library:'project',name:'Entwurf'});
  workspace.assets.push({id:'deep',projectId:'one',folderId:'child'});
  const tree=assetTree(workspace,'project','one','folder','folder');
  assert.deepEqual([...tree.subtree],['folder','child']);
  assert.deepEqual([...tree.roots],['v1','deep']);
  assert.equal(tree.versions.length,3);
  assert.equal(assetTree(workspace,'project','two','folder','folder'),null);
  assert.equal(assetTree(workspace,'templates',null,'file','global'),null);
});
test('File commands target the complete version chain and support legacy IDs',()=>{
  assert.equal(assetTree(data,'project','one','file','v1').versions.length,2);
  assert.equal(assetTree(data,'project','one','file','v2'),null);
  assert.equal(assetTree(data,'project','one','file','legacy').title,'Altbestand');
});
