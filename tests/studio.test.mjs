import test from 'node:test';
import assert from 'node:assert/strict';
import {studioChange,runBudgetControls,projectBookings} from '../operations.mjs';
import {projectEvents} from '../public/inbox.js';

function setup(){
 const p={id:'a',title:'Filialen',memberIds:['lea','user','guest'],items:[{id:'auftrag',type:'charter',projectLead:'lea',approvedBudget:1000},{id:'A',type:'work_package'},{id:'B',type:'task'}]};
 const data={projects:[p],bookings:[],channels:[],messages:[],people:['lea','user','guest','outside'].map(id=>({id,name:id})),companySettings:{userRoles:{guest:'observer'}}};
 const send=(op,fields={},by='lea')=>studioChange(data,p,{op,...fields},by);
 return {p,data,send};
}
test('Gruppen, Modulidentität und Teilprojekt bleiben unabhängig',()=>{
 const {p,send}=setup();
 send('part',{title:'Hamburg'});
 const scope=p.parts[0].id;
 const group={type:'group',title:'Team',id:'g',scope};
 const grid={type:'Canvas',id:'grid1',title:'Planung',folder:'g',scope};
 send('layout',{modules:[group,grid]});
 send('links',{itemId:'A',ids:[],scope});
 send('layout',{modules:[{...grid,title:'Ausbau',scope:'',folder:''}]});
 assert.equal(p.items[1].subprojectId,scope);
 assert.equal(p.modules[0].type,'Canvas');
 assert.throws(()=>send('layout',{modules:[grid]}));
 assert.throws(()=>send('layout',{modules:[]},'guest'));
 assert.throws(()=>send('layout',{modules:[]},'outside'));
});
test('Notizen bleiben getrennt und parallele Änderungen werden abgewiesen',()=>{
 const {send,p}=setup();
 send('layout',{modules:['one','two'].map(id=>({id,title:id,type:'notes'}))});
 send('doc',{previous:'',body:'<p>Text</p>',page:'one'});
 send('doc',{previous:'',body:'<table></table>',page:'two'});
 assert.throws(()=>send('doc',{previous:'',body:'Konflikt',page:'one'}));
 assert.equal(p.documents[0].body,'<p>Text</p>');
 assert.equal(p.documents.length,2);
});
test('Anforderungen lassen sich beidseitig verknüpfen, Risiken bleiben am Item',()=>{
 const {p,send}=setup();
 send('requirement',{title:'Leitsystem',priority:'Muss',person:'lea',text:'',status:'Offen',accept:'',ids:['A','B']});
 assert.deepEqual(p.items[1].requirementIds,[p.requirements[0].id]);
 send('links',{itemId:'A',ids:[]});
 assert.deepEqual(p.items[1].requirementIds,[]);
 assert.equal(p.items[2].requirementIds.length,1);
 send('risk',{itemId:'B',text:'Lieferant',delay:3},'user');
 assert.equal(p.items.length,3);
 send('risk',{itemId:'B',resolve:p.items[2].risks[0].id},'user');
 assert.equal(p.items[2].risks[0].resolved,true);
});
test('Budgetcontroller berücksichtigt Uhrzeit in Berlin und erzeugt nur eine Warnung je Lauf',()=>{
 const {send,data,p}=setup();
 data.bookings.push({projectId:p.id,cost:83000});
 const draft={title:'Prüfung',limit:80,period:'weekly',hour:9,weekday:1};
 assert.throws(()=>send('job',draft,'guest'));
 send('job',draft);
 assert.equal(runBudgetControls(data,new Date('2026-12-21T07:59:00Z'),true).length,0);
 assert.equal(runBudgetControls(data,new Date('2026-12-21T08:00:00Z'),true).length,1);
 assert.equal(runBudgetControls(data,new Date('2026-12-21T09:30:00Z'),true).length,0);
 assert.equal(projectEvents({data},'lea').filter(r=>r.source==='budget').length,1);
 assert.equal(projectEvents({data},'guest').filter(r=>r.source==='budget').length,0);
 send('job',{toggle:p.controlJobs[0].id});
 assert.equal(runBudgetControls(data,new Date('2026-12-28T10:00:00Z'),true).length,0);
});
test('Budgetvorlage setzt den Planwert nur mit Finanzrechten',()=>{
 const {p,send,data}=setup();
 const modules=[{id:'budget',title:'Budget',type:'finances'}];
 send('template',{title:'Filialbudget',modules,planned:12345});
 const budgetTemplate=data.moduleTemplates[0].id;
 assert.throws(()=>send('layout',{budgetTemplate,modules},'user'));
 send('layout',{budgetTemplate,modules});
 assert.equal(p.items[0].plannedBudget,12345);
});
test('Teilprojektbudget umfasst nur Buchungen zu den zugeordneten Items',()=>{
 const {p,data,send}=setup();
 send('part',{title:'Hamburg'});
 const scope=p.parts[0].id;
 send('partBudget',{scope,planned:'300'});
 send('links',{scope,itemId:'A',ids:[]});
 data.bookings=[{projectId:p.id,itemId:'A',cost:1200},{projectId:p.id,itemId:'B',cost:4500},{projectId:p.id,itemId:'A',minutes:30}];
 projectBookings(data,'lea');
 assert.equal(p.parts[0].planned,300);
 assert.equal(p.parts[0].bookedCents,1200);
 assert.equal(p.parts[0].unpricedMinutes,30);
 assert.equal(p.bookedCents,5700);
});

test('Leere Modulseiten speichern eigene Sichten, Text und Teilprojekt unabhängig',()=>{
 const {send,p}=setup();
 send('layout',{modules:[{id:'one',title:'Filiale',type:'risks',views:[]},{id:'two',title:'Zentrale',type:'risks',views:[]}]});
 send('doc',{previous:'',body:'<p>Text</p>',page:'one'});
 send('views',{page:'one',views:['native','issues','progress']});
 send('views',{page:'charter',views:['properties','milestones']});
 assert.deepEqual(p.charterViews,['properties','milestones']);
 assert.deepEqual(p.modules[0].views,['native','issues','progress']);
 assert.deepEqual(p.modules[1].views,[]);
 assert.equal(p.documents[0].body,'<p>Text</p>');
 assert.throws(()=>send('views',{page:'one',views:['issues','issues']}));
 assert.throws(()=>send('views',{page:'one',views:['bogus']}));
 assert.throws(()=>send('views',{page:'missing',views:[]}));
 assert.throws(()=>send('views',{page:'one',views:[]},'guest'));
});
test('Item-Kommentar bleibt ohne Kanalmeldung am Item',()=>{
 const {send,p,data}=setup();
 send('comment',{itemId:'A',body:'Bitte prüfen.'},'user');
 assert.equal(p.items[1].comments[0].body,'Bitte prüfen.');
 assert.equal(p.items[1].comments[0].actor,'user');
 assert.equal(data.messages.length,0);
 assert.throws(()=>send('comment',{itemId:'A',body:' '},'user'));
 assert.throws(()=>send('comment',{itemId:'A',body:'Test'},'outside'));
});
test('Slack-Zuordnung akzeptiert nur Kanal-IDs und ist der Projektleitung vorbehalten',()=>{
 const {send,p}=setup();
 send('slack',{channel:'C01234567'});
 assert.equal(p.slackChannel,'C01234567');
 assert.throws(()=>send('slack',{channel:'https://example.com/'}));
 assert.throws(()=>send('slack',{channel:'C9999999'},'user'));
 send('slack',{channel:''});
 assert.equal(p.slackChannel,'');
});


import {instantiateMenu} from '../public/project-data.js';
test('Unternehmensvorlagen behalten beim Ändern ihre ID und überschreiben keine Projekte',()=>{
 const {p,data,send}=setup();
 const modules=[{id:'a',title:'Filiale',type:'group'},{id:'b',folder:'a',title:'Schichten',type:'notes',views:['open']}];
 const texts=[{page:'b',body:'Schichtplan'}];
 send('template',{title:'Betrieb',modules,texts});
 const id=data.moduleTemplates[0].id;
 send('layout',{modules});
 const next=[modules[0],{...modules[1],title:'Planung'}];
 send('template',{title:'Neuer Betrieb',modules:next,texts,id});
 assert.equal(data.moduleTemplates.length,1);
 assert.equal(data.moduleTemplates[0].id,id);
 assert.equal(data.moduleTemplates[0].modules[1].title,'Planung');
 assert.equal(p.modules[1].title,'Schichten');
 assert.throws(()=>send('template',{title:'Ungültig',modules:[],id}));
 assert.throws(()=>send('template',{title:'Fehlt',modules,id:'nicht_vorhanden'}));
 assert.throws(()=>send('template',{title:'Gesperrt',modules,id},'user'));
});
test('Stacks behalten mehrere Gruppen, doppelte Modultypen, Texte und Sichten mit neuen IDs',()=>{
 const {p,send}=setup();
 const source={modules:[
  {type:'group',title:'Nord',id:'n'},{type:'group',title:'Süd',id:'s'},
  {type:'notes',title:'Plan',folder:'n',id:'1',views:['progress']},
  {type:'notes',title:'Bericht',folder:'s',id:'2',views:[]},
  {type:'Backlog',title:'Sprint',id:'3'}],texts:[{page:'2',body:'Kriterien'}]};
 let index=0;
 const build=()=>instantiateMenu(source,'Einsatz','',kind=>kind!=='Backlog',()=>String(++index+10));
 const a=build(),b=build();
 send('layout',{modules:[...a.modules,...b.modules],seed:[...a.seed,...b.seed]});
 assert.equal(p.modules.length,8);
 assert.deepEqual(p.modules.map(m=>m.folder),['','','11','12','','','15','16']);
 assert.deepEqual(p.documents.map(d=>d.page),['14','18']);
 assert.equal(a.first,'13');
 assert.deepEqual(p.modules[2].views,['progress']);
 assert.deepEqual(p.modules[3].views,[]);
 assert.equal(p.documents[0].body,'Kriterien');
});
test('Unstrukturierte Vorlagen bilden eine einzige Gruppe und erben das Teilprojekt',()=>{
 const source={modules:[{id:'grid',type:'Canvas',title:'Grid'},{id:'kanban',type:'Kanban',title:'Kanban'}]};
 let serial=0;
 const {modules}=instantiateMenu(source,'Nord','hh',()=>true,()=>String(++serial));
 assert.deepEqual(modules.map(m=>[m.title,m.folder,m.scope]),[['Nord','','hh'],['Grid','1',''],['Kanban','1','']]);
});


import {moveMenuEntry} from '../public/project-data.js';
test('Menü sortieren, in Gruppen verschieben und ohne Datenverlust wieder herausziehen',()=>{
 const {send,p}=setup();
 send('part',{title:'Bremen'});
 const scope=p.parts[0].id;
 const initial=[{type:'notes',title:'Protokoll',id:'n',views:['needs','open']},
  {type:'group',title:'Nord',id:'g',scope},{type:'Canvas',title:'Plan',id:'grid',folder:'g'},
  {type:'group',title:'Süd',id:'h'},{type:'Kanban',title:'Analyse',id:'k',folder:'h',scope}];
 const moved=moveMenuEntry(initial,'n','g','grid');
 assert.equal(initial[0].folder,undefined);
 assert.equal(moved.find(m=>m.id==='n').folder,'g');
 assert.deepEqual(moved.filter(m=>m.folder==='g').map(m=>m.id),['n','grid']);
 send('layout',{modules:moveMenuEntry(moved,'h','','g')});
 assert.deepEqual(p.modules.filter(m=>!m.folder).map(m=>m.id),['h','g']);
 assert.equal(p.modules.find(m=>m.id==='k').folder,'h');
 send('layout',{modules:moveMenuEntry(p.modules,'k','g')});
 assert.equal(p.modules.find(m=>m.id==='k').scope,scope);
 send('layout',{modules:moveMenuEntry(p.modules,'n','','h')});
 assert.deepEqual(p.modules[0].views,['needs','open']);
 assert.equal(p.modules[0].folder,'');
});
test('Projektauftrag, ungültige Verweise und verschachtelte Gruppen lassen sich nicht verschieben',()=>{
 const rows=[{id:'charter',type:'charter'},{id:'a',type:'group'},{id:'b',type:'group'},{id:'n',type:'notes',folder:'a'}];
 for(const move of [['charter','a'],['a','b'],['a','a'],['n','unknown'],['n','a','b'],['n','a','n'],['unknown','a']])
  assert.equal(moveMenuEntry(rows,...move),rows);
});


import {agentJobIntent} from '../public/project-data.js';
test('Agent trennt Berichte, Warnungen und Fragen',()=>{
 const r=agentJobIntent('Schick mir montags um 8:30 Uhr einen Budgetbericht');
 assert.deepEqual([r.requested,r.kind,r.period,r.weekday,r.hour,r.minute,r.sources],[true,'report','weekly',1,8,30,['budget']]);
 const w=agentJobIntent('Warne mich jeden Dienstag um 16:45 Uhr, wenn das Budget 75 Prozent erreicht');
 assert.deepEqual([w.requested,w.kind,w.weekday,w.limit,w.minute],[true,'job',2,75,45]);
 assert.equal(agentJobIntent('Welche Budgetwarnungen sind offen?').requested,false);
});
test('Budgetjob prüft minutengenau und behält die Pause beim Ändern',()=>{
 const {send,data,p}=setup();
 data.bookings.push({projectId:p.id,cost:83000});
 const draft={title:'Prüfung',limit:80,period:'weekly',hour:9,minute:30,weekday:1};
 send('job',draft);
 assert.equal(runBudgetControls(data,new Date('2027-07-05T07:29Z'),true).length,0);
 assert.equal(runBudgetControls(data,new Date('2027-07-05T07:30Z'),true).length,1);
 const {id}=p.controlJobs[0];
 send('job',{toggle:id});
 send('job',{...draft,id,limit:70});
 assert.equal(p.controlJobs.length,1);
 assert.equal(p.controlJobs[0].limit,70);
 assert.equal(runBudgetControls(data,new Date('2027-07-12T08:30Z'),true).length,0);
 assert.throws(()=>send('job',{remove:id},'guest'));
 send('job',{remove:id});
 assert.equal(p.controlJobs.length,0);
});


import {paperRuns,paperBody} from '../public/project-data.js';
import {applyOperations} from '../operations.mjs';
test('Notizseiten behalten Text und Sichten getrennt von der ersten Seite',()=>{
 const {p,send}=setup();
 const book={id:'book',title:'Runden',type:'notes',views:['dates']};
 send('layout',{modules:[book]});
 send('doc',{page:'book',previous:'',body:'Vorhanden'});
 const add={notebook:'book',page:'week2',title:'Woche 2',create:true};
 assert.throws(()=>send('notePage',add,'guest'));
 send('notePage',add);
 assert.throws(()=>send('notePage',add));
 send('doc',{page:'week2',previous:'',body:'Protokoll'});
 assert.throws(()=>send('doc',{page:'week2',previous:'',body:'Konflikt'}));
 send('views',{page:'week2',views:['progress']});
 send('notePage',{...add,create:false,title:'Review'});
 send('layout',{modules:[]});
 assert.throws(()=>send('doc',{page:'week2',previous:'Protokoll',body:'Versteckt'}));
 send('layout',{modules:[book]});
 assert.equal(p.documents[0].body,'Vorhanden');
 assert.equal(p.documents[1].body,'Protokoll');
 assert.equal(p.documents[1].noteTitle,'Review');
 assert.deepEqual(p.documents[1].views,['progress']);
 assert.deepEqual(p.modules[0].views,['dates']);
});
test('Text unter einer entfernten Sicht bleibt auf der Seite lesbar',()=>{
 const runs=[['','Titel'],['progress','<b>Review</b>'],['people','Ende']];
 const body=paperBody(runs);
 assert.deepEqual([...paperRuns(body,['progress','people'])],runs);
 assert.deepEqual([...paperRuns(body,['people'])],[['','Titel<br><b>Review</b>'],['people','Ende']]);
});
test('Stakeholder verschieben bewahrt Texte und legt kein Benutzerkonto an',()=>{
 const {p,data}=setup(),item=p.items[0];
 const place=(fields,actor='lea')=>applyOperations(data,p,item,{action:'stakeholder_save',personId:'user',stance:'neutral',influence:'medium',...fields},actor);
 place({success:'Abnahme'});
 place({place:true,stance:'critical'});
 assert.equal(item.stakeholderProfiles.user.success,'Abnahme');
 assert.equal(item.stakeholderProfiles.user.stance,'critical');
 const contact={personId:'contact-12345678',addContact:'Mira Hansen'};
 assert.throws(()=>place(contact,'guest'));
 const count=data.people.length;
 place(contact);
 place({personId:contact.personId,place:true,influence:'high'});
 assert.equal(item.stakeholderProfiles[contact.personId].contactName,'Mira Hansen');
 assert.equal(item.stakeholderProfiles[contact.personId].influence,'high');
 assert.deepEqual(item.stakeholderIds,['user']);
 assert.equal(data.people.length,count);
 assert.throws(()=>place({personId:'unknown',place:true}));
});


import {classicEntries,projectViews} from '../public/project-data.js';
test('Classic-Backlog priorisiert offene Arbeit, ohne Grid oder Status zu ändern',()=>{
 const {send,p}=setup();
 p.method='classic';
 p.items.push({id:'closed',type:'task',status:'done'},{id:'started',type:'task',status:'in_progress'},{id:'archived',type:'work_package',archivedAt:'2026-01-02'});
 const initial=structuredClone(p.items);
 assert.ok(projectViews(p).includes('Backlog'));
 assert.deepEqual(classicEntries(p).map(i=>i.id),['A','B']);
 assert.throws(()=>send('priority',{id:'A',to:'B'},'guest'));
 assert.throws(()=>send('priority',{id:'closed',to:'B'}));
 send('priority',{id:'B',to:'A'});
 assert.deepEqual(classicEntries(p).map(i=>i.id),['B','A']);
 assert.deepEqual(p.items,initial);
 p.method='agile';
 assert.throws(()=>send('priority',{id:'B',to:'A'}));
});


test('Text, Tabelle und Ansicht lassen sich unabhängig verschieben und entfernen',()=>{
 const {p,send}=setup();
 send('layout',{modules:[{id:'buch',title:'Woche',type:'notes',views:['progress']}]});
 const previous=paperBody([['','Start'],['progress','<table><tr><td>Ende</td></tr></table>']]);
 send('doc',{page:'buch',previous:'',body:previous});
 const body=paperBody([['progress','<table><tr><td>Ende</td></tr></table>'],['','Start']]);
 const change={page:'buch',views:['progress'],blockOrder:['progress','text:progress','text:'],body,previous};
 assert.throws(()=>send('views',change,'guest'));
 assert.throws(()=>send('views',{...change,blockOrder:['text:','text:']}));
 send('views',change);
 assert.deepEqual(p.documents[0].blockOrder,change.blockOrder);
 assert.equal(paperRuns(p.documents[0].body,['','progress']).get(''),'Start');
 assert.throws(()=>send('views',{...change,views:[],blockOrder:['text:progress','text:']}));
 assert.deepEqual(p.modules[0].views,['progress']);
 send('views',{...change,previous:body,views:[],blockOrder:['text:progress','text:']});
 assert.deepEqual(p.modules[0].views,[]);
 assert.equal(paperRuns(p.documents[0].body,['','progress']).get('progress'),'<table><tr><td>Ende</td></tr></table>');
});


test('Projektleitung kann Namen ändern, leere Namen und Fremdzugriff scheitern',()=>{
 const {p,send}=setup();
 send('renameProject',{title:'Hamburg'});
 assert.throws(()=>send('renameProject',{title:'Andere'},'user'));
 assert.throws(()=>send('renameProject',{title:'   '}));
 assert.equal(p.title,'Hamburg');
});

test('Die beiden Demo-Einstiege enthalten direkt nutzbare Pläne',async()=>{
 const {demoPlans,demoChoices}=await import('../public/project-data.js');
 const {readFile}=await import('node:fs/promises');
 const seed=JSON.parse(await readFile(new URL('../demo/nordwerk.json',import.meta.url)));
 for(const p of demoPlans(seed).projects){
  assert.ok(p.items.length>=20);
  assert.equal(new Set(p.items.map(i=>i.id)).size,p.items.length);
  assert.ok(demoChoices().includes('project='+p.id+'&view='+p.modules[0].type));
  assert.ok(p.documents.some(d=>d.page==='notes'));
 }
});
