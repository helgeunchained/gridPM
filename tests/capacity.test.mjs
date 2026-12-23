import {test} from 'node:test';
import assert from 'node:assert/strict';
import {capacity,effortParts,weekOf} from '../public/capacity.js';
import {capacityAnswer} from '../gridbot.mjs';
const week=weekOf('2027-03-22');
const task={id:'a',title:'Test',type:'task',assignee:'lea',startsOn:week.from,dueOn:'2027-03-26',estimateMinutes:720};
const project={id:'one',title:'Alpha',items:[task],links:[]};
const person={id:'lea',name:'Lea Meier',weeklyHours:40};
const meeting={startsAt:'2027-03-22T09:00:00+01:00',endsAt:'2027-03-22T13:00:00+01:00',attendeeIds:['lea'],projectId:'one'};
const data={asOf:week.from,projects:[project,{...project,id:'two',title:'Beta',items:[{...task,estimateMinutes:600}]}],people:[person],calendar:[meeting,meeting],absences:[{personId:'lea',from:'2027-03-23',through:'2027-03-23'}]};
test('Across projects, subtract absence and overlapping appointments once',()=>{
 const r=capacity(data,week).rows[0];
 assert.deepEqual([r.available,r.meeting,r.work,r.free,r.over.length],[1920,240,1320,360,1]);
 assert.equal(r.percent,81);
 assert.match(capacityAnswer(data,'','Auslastung diese Woche').output,/6 h rechnerisch/);
 assert.match(capacityAnswer(data,'one','Auslastung diese Woche').output,/16 h rechnerisch/);
});
test('Package estimates only reserve unallocated work, even after task completion',()=>{
 const pack={...task,type:'work_package',id:'p',responsible:'lea',estimateMinutes:1200,actualMinutes:60};
 const child={...task,actualMinutes:120};
 const p={...project,items:[child,pack],links:[{source:'p',target:'a',type:'contains'}]};
 const part=effortParts(p,pack);
 assert.deepEqual([part.own,part.open,part.actual],[420,1020,180]);
 assert.equal(capacity({...data,projects:[p]},week).rows[0].work,1020);
 child.remainingMinutes=30;
 assert.equal(effortParts(p,pack).open,450);
 child.status='done';
 assert.equal(effortParts(p,pack).open,420);
});
test('A cross-week estimate is distributed once and weekends carry no load',()=>{
 const t={...task,dueOn:'2027-04-02',estimateMinutes:601};
 const d={...data,absences:[],projects:[{...project,items:[t]}]};
 const first=capacity(d,week).rows[0],next=capacity(d,weekOf(week.from,1)).rows[0];
 assert.equal(first.work+next.work,601);
 assert.equal(first.work,301);
});
test('Missing plans and unassigned items remain visible',()=>{
 const d={...data,people:[{...person,weeklyHours:null}],projects:[{...project,items:[{...task,estimateMinutes:null},{...task,assignee:null}]}]};
 const result=capacity(d,week);
 assert.equal(result.rows[0].free,null);
 assert.equal(result.rows[0].issues.length,1);
 assert.equal(result.unassigned.length,1);
});
test('Recurring meetings respect series end and absences',()=>{
 const d={...data,calendar:[{...meeting,frequency:'weekly',until:'2027-03-29'}]};
 assert.equal(capacity(d,weekOf(week.from,1)).rows[0].meeting,240);
 assert.equal(capacity(d,weekOf(week.from,2)).rows[0].meeting,0);
});
