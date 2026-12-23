import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {schedulePlan} from '../public/schedule.js';
import {deliveryRevision,demoPlans,deliveryImpact,deliveryAlerts,recentWork} from '../public/project-data.js';
import {projectEvents,changeInbox} from '../public/inbox.js';
import {studioChange} from '../operations.mjs';

function example(){
 const data=demoPlans(JSON.parse(readFileSync(new URL('../demo/nordwerk.json',import.meta.url))));
 const p=data.projects.find(p=>p.id==='launch'),item=p.items.find(i=>i.id==='example-3');
 const send=(fields,by='amir')=>studioChange(data,p,{op:'risk',itemId:item.id,...fields},by);
 send({text:'Regale kommen später',delay:5,date:'2027-04-16'});
 const risk=item.risks.at(-1);
 const inbox=actor=>projectEvents({data},actor).filter(e=>e.delivery&&e.ref===item.id);
 return {data,p,item,risk,send,inbox};
}

test('Lieferdatum hat Vorrang, Schätzung verändert keine Zusagen',()=>{
 const {p,item,risk}=example();
 const before=structuredClone(p);
 const result=deliveryImpact(p,item,risk);
 assert.deepEqual(result.targets.map(t=>t.forecast),['2027-04-17','2027-04-18','2027-04-18']);
 assert.equal(deliveryImpact(p,item,{delay:5}).earliest,'2027-04-16');
 assert.equal(deliveryImpact(p,item,{delay:8,date:'2027-04-12'}).targets.at(-1).forecast,null);
 assert.deepEqual(p,before);
});

test('Keine erfundenen Termine bei fehlender Dauer oder abgeschlossener Vorarbeit',()=>{
 const {p,item,risk}=example();
 const next=p.items.find(i=>i.id==='example-4');
 delete next.startsOn;
 const result=deliveryImpact(p,item,risk);
 assert.ok(result.targets.every(t=>t.unknown&&!t.forecast));
 next.status='done';
 assert.deepEqual(deliveryImpact(p,item,risk).targets,[]);
});

test('Nur Beteiligte, Projektleitung und Melder werden pro Risiko einmal benachrichtigt',()=>{
 const {data,p,item,inbox}=example();
 for(const actor of ['amir','mila','sam','lea']){
  assert.equal(deliveryAlerts(data,p,actor).filter(a=>a.item===item).length,1);
  assert.equal(inbox(actor).length,1);
 }
 assert.equal(inbox('nora').length,0);
 assert.equal(inbox('amir')[0].read,true);
 assert.equal(inbox('mila')[0].priority,true);
});

test('Schließen und Wiederöffnen erzeugen neue Hinweise und bleiben im Rückblick',()=>{
 const {data,item,risk,send,inbox}=example();
 const first=inbox('mila')[0];
 const change=changeInbox({data},'mila',{operation:'read',ids:[first.id]});
 send({resolve:risk.id},'lea');
 const cleared=projectEvents({data,inbox:change.state},'mila').find(e=>e.delivery&&e.ref===item.id);
 assert.notEqual(cleared.id,first.id);
 assert.equal(cleared.read,false);
 assert.equal(cleared.type,'Entwarnung');
 assert.equal(inbox('amir')[0].type,'Entwarnung');
 send({resolve:risk.id});
 assert.equal(inbox('mila')[0].type,'Risiko wieder offen');
 assert.equal(new Set([first.id,cleared.id,inbox('mila')[0].id]).size,3);
 assert.deepEqual(new Set(recentWork([item],Date.now()).map(e=>e.action)),new Set(['Risiko gemeldet','Risiko geschlossen','Risiko wieder geöffnet']));
});
test('Unmögliche Liefertage werden abgewiesen',()=>{
 const {send}=example();
 assert.throws(()=>send({text:'Ungültig',delay:1,date:'2027-02-30'}));
});

test('Bestätigung ändert keine Plandaten, nur die Projektleitung übernimmt die Vorschau',()=>{
 const {data,p,item,risk,inbox,send}=example();
 const before=schedulePlan(p);
 const command={op:'confirmDelivery',itemId:item.id,riskId:risk.id,date:'2027-04-16'};
 const preview=deliveryRevision(p,item,command.date);
 assert.deepEqual(preview.changes.map(c=>c.newEnd),['2027-04-16','2027-04-17','2027-04-18','2027-04-18']);
 assert.throws(()=>studioChange(data,p,command,'nora'));
 studioChange(data,p,command,'amir');
 assert.equal(inbox('lea')[0].type,'Lieferverzug bestätigt');
 command.op='applyDelivery';
 assert.throws(()=>studioChange(data,p,command,'amir'));
 assert.deepEqual(schedulePlan(p),before);
 studioChange(data,p,{...command,changes:[]},'lea');
 assert.deepEqual(p.scheduleBaselines.at(-1).plan,before);
 assert.deepEqual(risk.adoption.changes,preview.changes);
 for(const c of preview.changes){
  const row=p.items.find(i=>i.id===c.id);
  assert.equal(row.dueOn,c.newEnd);
  assert.equal(row.startsOn||'',c.newStart);
 }
 assert.equal(inbox('mila')[0].type,'Termine angepasst');
 assert.throws(()=>studioChange(data,p,command,'lea'));
 assert.throws(()=>send({resolve:risk.id},'lea'));
});

test('Direkte Übernahme verwendet identische Baseline und schützt ältere Versionen',()=>{
 const {data,p,item,risk}=example();
 p.scheduleBaselines=[{version:1,plan:{items:[]}},{version:2,plan:schedulePlan(p)}];
 const before=structuredClone(p.scheduleBaselines);
 const apply=date=>studioChange(data,p,{op:'applyDelivery',itemId:item.id,riskId:risk.id,date},'lea');
 assert.throws(()=>apply('2027-04-10'));
 assert.throws(()=>apply('2027-02-31'));
 apply('2027-04-17');
 assert.equal(risk.adoption.version,2);
 assert.deepEqual(p.scheduleBaselines,before);
});

test('Fehlende Dauer bleibt zur manuellen Prüfung, Projektende bleibt bestehen',()=>{
 const {data,p,item,risk}=example();
 p.deadline='2027-04-15';
 delete p.items.find(i=>i.id==='example-4').startsOn;
 const result=deliveryRevision(p,item,'2027-04-16');
 assert.ok(result.exceeds);
 assert.equal(result.manual.length,3);
 assert.equal(result.changes.length,1);
 studioChange(data,p,{op:'applyDelivery',itemId:item.id,riskId:risk.id,date:'2027-04-16'},'lea');
 assert.equal(p.deadline,'2027-04-15');
 assert.deepEqual(risk.adoption.manual,result.manual);
});
