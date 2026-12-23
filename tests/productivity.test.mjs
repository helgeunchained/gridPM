import test from 'node:test';
import assert from 'node:assert/strict';
import {matchEntries,suggestion,healthChecks} from '../public/productivity.js';
import {studioChange} from '../operations.mjs';

test('Suche bevorzugt Titel und kombiniert Projekt mit Notizinhalt',()=>{
 const rows=[{title:'Protokoll',context:'Hamburg',body:'Elektroplanung'},{title:'Elektroplanung'}];
 assert.equal(matchEntries(rows,'elektroplanung')[0],rows[1]);
 assert.deepEqual(matchEntries(rows,'Hamburg elektro'),[rows[0]]);
 assert.deepEqual(matchEntries(rows,'Lübeck'),[]);
});

test('Vorschläge erkennen Personen und relative Tage ohne die Auswahl vorwegzunehmen',()=>{
 const people=[{name:'Lea Meier',id:'l'},{name:'Nora Beck',id:'n'}],today='2026-12-30';
 assert.deepEqual(suggestion('Bis Freitag an @Lea Meier.',people,today),{person:'l',due:'2027-01-01'});
 assert.deepEqual(suggestion('Übermorgen @Lea Meier und @Nora Beck',people,today),{person:'',due:'2027-01-01'});
 assert.deepEqual(suggestion('@Lea Meierhoff, montags',people,today),{person:'',due:''});
});

test('Projektcheck erkennt fehlende Zuordnung, Verzögerungen und Budgetgrenze',()=>{
 const p={items:[{type:'charter',approvedBudget:100},{type:'task',status:'done'},{type:'task',archivedAt:'2026-12-10'},
 {type:'work_package',dueOn:'2026-12-01'},{type:'task',assignee:'l',risks:[{delay:4}]},{type:'task',assignee:'l',risks:[{delay:8,resolved:true}]}],bookedCents:9000};
 const results=healthChecks(p,'2026-12-22');
 assert.deepEqual(results.map(r=>r.reason),['budget','late','delay']);
 assert.equal(results[1].missing,true);
 assert.equal(results[2].delay,4);
});

test('Schnellerfassung erstellt die erste Notiz samt Modul nur mit Schreibrecht und ohne Überschreiben',()=>{
 const p={id:'a',title:'Filialen',memberIds:['lea','guest'],items:[{id:'auftrag',type:'charter',projectLead:'lea'}],modules:[]};
 const data={projects:[p],people:['lea','guest'].map(id=>({id,name:id})),companySettings:{userRoles:{guest:'observer'}}};
 const add=actor=>studioChange(data,p,{op:'notePage',title:'Wochenrunde',page:'a1',notebook:'a1',create:true,addBook:true},actor);
 assert.throws(()=>add('guest'));
 assert.equal(p.modules.length,0);
 add('lea');
 assert.throws(()=>add('lea'));
 assert.equal(p.modules.length,1);
 assert.equal(p.documents[0].noteTitle,'Wochenrunde');
});

test('Projektauftrag darf ohne Zieldatum beginnen und prüft nachgetragene Termine',async()=>{
 const {applyCharterChanges}=await import('../operations.mjs');
 const item={type:'charter',projectLead:'lea',approvalDraft:true};
 const p={items:[item]};
 const set=charter=>applyCharterChanges({},p,item,{charter},'lea');
 set({startsOn:'2026-12-22',deadline:''});
 assert.equal(p.startsOn,'2026-12-22');
 assert.equal(p.deadline,undefined);
 assert.throws(()=>set({deadline:'2026-12-21'}));
 set({deadline:'2027-01-30'});
 assert.equal(p.deadline,'2027-01-30');
});
