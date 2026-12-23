import test from 'node:test';
import assert from 'node:assert/strict';
import {book,applyOperations} from '../operations.mjs';
import {calendarProposals,resolveCalendar} from '../public/planning.js';
import {capacity} from '../public/capacity.js';

const day='2025-02-04';
function setup(){
  const projects=['a','b'].map((id,i)=>({id,items:[],links:[],memberIds:['lea','jana'],projectNumber:'GP-'+(1001+i)}));
  const data={projects,calendar:[],people:[{id:'lea'},{id:'jana'}]};
  const save=(i,changes={})=>applyOperations(data,projects[i],null,{action:'calendar_save',title:'Review',
    startsAt:day+'T10:00:00+01:00',endsAt:day+'T11:00:00+01:00',attendeeIds:['lea','jana'],frequency:'none',...changes},'lea');
  const post=(i,minutes,actor='lea',extra={})=>book(data,projects[i],{action:'booking_add',calendarId:data.calendar[i].id,day,costTypeId:'labor',minutes,...extra},actor);
  return {data,save,post};
}
test('Project number survives editing once, title matching requires one exact code',()=>{
  const {data,save}=setup();
  save(0);
  save(0,{title:data.calendar[0].title,eventId:data.calendar[0].id});
  assert.equal(data.calendar[0].title,'[GP-1001] Review');
  data.calendar.push(...['gp-1002 Review','GP-10012','GP-1001 GP-1002'].map(title=>({title})));
  assert.deepEqual(resolveCalendar(data).map(x=>x.projectId),['a','b',undefined,undefined]);
});
test('Overlaps across projects are subtracted per person, including after reload',()=>{
  const {data,save,post}=setup();
  save(0);
  save(1,{startsAt:day+'T10:30:00+01:00',endsAt:day+'T11:30:00+01:00'});
  post(0,60);
  assert.throws(()=>post(0,60));
  assert.throws(()=>post(1,60));
  assert.equal(calendarProposals(structuredClone(data),'b','lea',day)[0].minutes,30);
  post(1,30);
  post(1,60,'jana');
  assert.equal(capacity(data,{from:day,through:day}).rows[0].meeting,90);
  assert.throws(()=>save(0,{eventId:data.calendar[0].id,endsAt:day+'T12:00:00+01:00'}));
});
test('Manual time needs explicit separation in both directions',()=>{
  const {save,post}=setup();
  save(0);
  post(0,60,'lea',{calendarId:null});
  assert.throws(()=>post(0,60));
  post(0,60,'lea',{confirmSeparate:true});
  assert.throws(()=>post(0,60,'lea',{calendarId:null}));
});
test('Overnight series split at local midnight and exclude declined, future and absent attendees',()=>{
  const {data,save}=setup();
  save(0,{frequency:'weekly',until:'2025-02-15',startsAt:day+'T23:30:00+01:00',endsAt:'2025-02-05T01:00:00+01:00'});
  const proposals=(d,now)=>calendarProposals(data,'a','lea',d,now);
  assert.equal(proposals(day,Date.parse(day+'T23:59:00+01:00')).length,0);
  assert.equal(proposals('2025-02-11')[0].minutes,30);
  assert.equal(proposals('2025-02-12')[0].minutes,60);
  data.absences=[{personId:'lea',from:day,through:day}];
  assert.equal(proposals(day).length,0);
  data.calendar[0].declinedIds=['lea'];
  assert.equal(proposals('2025-02-11').length,0);
});
