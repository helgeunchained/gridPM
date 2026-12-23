import test from 'node:test';
import assert from 'node:assert/strict';
import {changeReports,due,makeReport,reportFacts} from '../bot/jobs.mjs';
import {projectEvents} from '../public/inbox.js';

function setup(){
 const p={id:'p',title:'Filialen',memberIds:['lea','jana'],items:[{id:'a',title:'Aufbau',type:'work_package',status:'todo',assignee:'jana',risks:[{text:'Material fehlt'}]}],documents:[{page:'charter',body:'Interne Notiz'}]};
 const data={people:['lea','jana','other'].map(id=>({id,name:id})),projects:[p],messages:[],channels:[],bookings:[]};
 const command={op:'report',projectId:'p',title:'Check',prompt:'Was fehlt?',sources:['risks'],period:'weekly',weekday:1,hour:9};
 const change=(fields={},actor='lea')=>changeReports(data,{...command,...fields},actor,(value,status,message)=>{if(!value)throw Error(message)});
 return {p,data,change};
}
test('Anweisungen werden bei Aktivierung kopiert, nicht nachträglich überschrieben',()=>{
 const {data,change}=setup();
 const profile={op:'profile',instructions:'Nenne Risiken',title:'Prüfung'};
 assert.throws(()=>change(profile,'jana'));
 change(profile);
 const id=data.reportProfiles[0].id;
 change({profile:id});
 change({...profile,id,instructions:'Anderer Fokus'});
 assert.equal(data.reportJobs[0].instructions,'Nenne Risiken');
});
test('Nur Eigentümer kann Jobs ändern und Berichte im Posteingang sehen',()=>{
 const {data,change}=setup();
 assert.throws(()=>change({},'other'));
 assert.throws(()=>change({sources:['messages']}));
 assert.throws(()=>change({sources:[]}));
 change();
 const job=data.reportJobs[0];
 job.history.push({title:'Mein Bericht',body:'Privat',at:new Date().toISOString(),id:'e'});
 assert.equal(projectEvents({data},'lea').filter(r=>r.source==='report').length,1);
 assert.equal(projectEvents({data},'jana').filter(r=>r.source==='report').length,0);
 const del={op:'reportAction',mode:'remove',id:job.id};
 assert.throws(()=>change(del,'jana'));
 change(del);assert.equal(data.reportJobs.length,0);
});
test('Zeitplan mit Berliner Sommerzeit, Pause und manueller Ausführung',()=>{
 const {data,change}=setup();change();
 const job=data.reportJobs[0];
 const monday=new Date('2027-07-05T07:00Z');
 assert.equal(due(job,new Date('2027-07-05T06:59Z')),false);
 assert.equal(due(job,monday),true);
 assert.equal(due(job,new Date('2027-07-06T09:00Z')),false);
 job.lastDay='2027-07-05';assert.equal(due(job,monday),false);
 change({id:job.id,op:'reportAction',mode:'toggle'});
 assert.equal(due(job,new Date('2027-07-12T08:00Z')),false);
 change({id:job.id,op:'reportAction',mode:'run'});
 assert.equal(due(job,monday),true);
});
test('Nur gewählte Projektbereiche gelangen zum lokalen Modell, Zugriff wird neu geprüft',async()=>{
 const {data,p,change}=setup();change();
 const job=data.reportJobs[0];
 const facts=reportFacts(data,p,job);
 assert.match(facts.risks,/Material fehlt/);
 assert.equal(facts.notes,undefined);
 let calls=0;
 const provider={async complete({messages}){
  calls++;assert.doesNotMatch(JSON.stringify(messages),/Interne Notiz/);return '  Bericht  ';
 }};
 assert.equal(await makeReport(data,p,job,'test',provider),'Bericht');
 p.closedAt=new Date().toISOString();
 await assert.rejects(makeReport(data,p,job,'test',provider));
 delete p.closedAt;
 data.people.shift();await assert.rejects(makeReport(data,p,job,'test',provider));
 assert.equal(calls,1);
});


test('Bericht beginnt frühestens zur ausgewählten Berliner Minute',()=>{
 const {change,data}=setup();
 change({minute:30});
 const job=data.reportJobs[0];
 assert.equal(due(job,new Date('2027-07-05T07:29Z')),false);
 assert.equal(due(job,new Date('2027-07-05T07:30Z')),true);
});


test('Blockagent liest genau den aktuellen Textabschnitt und stoppt bei geänderter Grenze',async()=>{
 const {data,p,change}=setup();
 p.modules=[{id:'buch',type:'notes'}];
 const doc={page:'runde',notebook:'buch',views:['progress'],body:'Start<!--gridpm:progress-->Vertraulich'};
 p.documents.push(doc);
 change({block:{page:'runde',title:'Runde',key:'text:'}});
 const job=data.reportJobs[0];
 assert.deepEqual(job.sources,[]);
 assert.equal(JSON.parse(reportFacts(data,p,job).Block),'Start');
 doc.body='Neu<!--gridpm:progress-->Vertraulich';
 let input;
 await makeReport(data,p,job,'test',{complete:async({messages})=>{input=messages[1].content;return 'ok'}});
 assert.match(input,/Neu/);
 assert.doesNotMatch(input,/Vertraulich|Material fehlt|Interne Notiz/);
 doc.views=[];
 assert.throws(()=>reportFacts(data,p,job),/Block fehlt/);
});

test('Fortschritt im Teilprojekt bleibt begrenzt und reagiert auf Statuswechsel',()=>{
 const {data,p,change}=setup();
 p.modules=[{id:'seite',type:'notes',folder:'gruppe',views:['progress']},{id:'gruppe',scope:'hh'}];
 p.items.push({id:'b',type:'task',subprojectId:'hh',status:'todo'});
 const block={page:'seite',title:'Plan',key:'progress',scope:'hh'};
 change({block});
 const job=data.reportJobs[0];
 assert.deepEqual(JSON.parse(reportFacts(data,p,job).Block),{Gesamt:1,Erledigt:0});
 p.items[1].status='done';
 assert.equal(JSON.parse(reportFacts(data,p,job).Block).Erledigt,1);
 p.modules[1].scope='';
 assert.throws(()=>reportFacts(data,p,job),/Block fehlt/);
 p.modules=[];
 assert.throws(()=>change({block}),/Block fehlt/);
});

test('Verschobener Text bleibt Agentenquelle, ein Duplikat ersetzt keinen entfernten Block',()=>{
 const {data,p,change}=setup();
 p.modules=[{id:'buch',type:'notes',views:['progress']}];
 const doc={page:'buch',body:'Vorwort<!--gridpm:progress-->Auftrag'};
 p.documents.push(doc);
 change({block:{page:'buch',title:'Woche',key:'text:progress'}});
 const job=data.reportJobs[0];
 doc.blockOrder=['text:progress','text:','progress','text:b5432'];
 doc.body='<!--gridpm:progress-->Auftrag<!--gridpm:-->Vorwort<!--gridpm:b5432-->Kopie';
 assert.equal(JSON.parse(reportFacts(data,p,job).Block),'Auftrag');
 doc.blockOrder.shift();
 doc.body='Vorwort<!--gridpm:b5432-->Kopie';
 assert.throws(()=>reportFacts(data,p,job),/Block fehlt/);
});

