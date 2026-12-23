import test from 'node:test';
import assert from 'node:assert/strict';
import {openPlan,myFocus,reviewState,recentWork} from '../public/project-data.js';
import {inboxBundles,filteredEvents} from '../public/inbox-view.js';
import {projectEvents,changeInbox} from '../public/inbox.js';

function setup(){
 const items=[
  {id:'a',title:'Design',status:'todo',assignee:'jan'},
  {id:'b',title:'Review',type:'approval',status:'todo',responsible:'lea',approval:{decision:'pending'}},
  {id:'c',title:'Bau',status:'blocked',responsible:'jan',requiredApprovalIds:['b']},
  {id:'d',title:'Start',type:'milestone',deliverableIds:['c'],status:'todo',responsible:'jan'}
 ];
 const p={id:'p',title:'Filialstart',items,memberIds:['lea','jan'],links:[{source:'a',target:'b',type:'blocks'},{source:'a',target:'c',type:'contains'}]};
 const data={projects:[p],people:[{id:'jan',name:'Jan'},{id:'lea',name:'Lea'}],channels:[],messages:[]};
 return {data,p,items};
}
test('Offene Pfade folgen Pflichtfreigaben und Liefergegenständen, nicht Gruppierungen',()=>{
 const {p,items}=setup();
 let plan=openPlan(p);
 assert.deepEqual(plan.upstream('d').map(x=>x.id),['c','b','a']);
 assert.deepEqual(plan.downstream('a').map(x=>x.id),['b','c','d']);
 items[1].approval.decision='approved';
 assert.deepEqual(openPlan(p).upstream('d').map(x=>x.id),['c']);
 items[1].archivedAt='2026-01-03';
 assert.ok(openPlan(p).missing.has('c'));
});
test('Mehrere Wege und zyklische Altdaten zählen jede Folge nur einmal',()=>{
 const {p}=setup();
 p.links.push({source:'d',target:'a',type:'blocks'},{source:'b',target:'d',type:'blocks'});
 assert.deepEqual(openPlan(p).downstream('a').map(x=>x.id),['b','d','c']);
});
test('Die richtige Person sieht eine Entscheidung erst nach der Vorarbeit',()=>{
 const {data,p,items}=setup();
 const focus=()=>myFocus(data,[p],'lea','2026-12-01');
 const events=()=>projectEvents({data},'lea').filter(r=>r.priority);
 assert.equal(focus()[0].decision,false);
 assert.equal(events().length,0);
 items[0].status='done';
 assert.equal(focus()[0].decision,true);
 assert.equal(events().length,1);
 assert.equal(projectEvents({data},'jan').filter(r=>r.priority)[0].ref,'c');
 const w={data};w.inbox=changeInbox(w,'lea',{operation:'read',ids:[events()[0].id]}).state;
 assert.equal(projectEvents(w,'lea').find(r=>r.priority).read,true);
 items[1].approval.decision='approved';
 assert.equal(events().length,0);
 assert.equal(reviewState(data,items[1],openPlan(p)),null);
});
test('Fokus sortiert Termine und blendet abgeschlossene Projekte aus',()=>{
 const {data,p,items}=setup();
 items[0].dueOn='2026-11-30';
 items[3].dueOn='2026-12-01';
 assert.deepEqual(myFocus(data,[p],'jan','2026-12-01').map(r=>r.rank),[1,2,3]);
 p.closedAt='2026-12-01';
 assert.deepEqual(myFocus(data,[p],'jan','2026-12-01'),[]);
});
test('Sieben Tage enthalten weder künftige noch archivierte Ereignisse',()=>{
 const {items}=setup();
 items[0].activity=['2026-12-07','2026-12-09','2026-11-30','unbekannt'].map(at=>({at,action:'Änderung'}));
 items[1].approval.history=[{at:'2026-12-06',decision:'approved'}];
 items[2].archivedAt='2026-12-07';items[2].activity=items[0].activity;
 assert.deepEqual(recentWork(items,Date.parse('2026-12-08')).map(c=>c.action),['Änderung','Freigegeben']);
});
test('Nur Aktivitäten derselben Projektkarte bündeln, persönliche Hinweise bleiben einzeln',()=>{
 const {items,data}=setup();
 items[2].activity=['Start','Prüfung'].map(action=>({action,actor:'lea',at:'2026-12-01'}));
 const rows=projectEvents({data},'jan');
 const other={...rows.at(-1),topic:'zweites Projekt'};
 assert.deepEqual(inboxBundles([...rows,other]).map(g=>g.length),[1,2,1]);
 assert.equal(inboxBundles(filteredEvents(rows,'all','Prüfung','new')).flat().length,1);
});
