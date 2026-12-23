import test from 'node:test';
import assert from 'node:assert/strict';
import {book,numberProjects,projectBookings} from '../operations.mjs';
import {projectBudget} from '../public/project-data.js';
import {effortParts} from '../public/capacity.js';
import {references} from '../public/bot-references.js';

function setup(){
  const item={id:'a',title:'Aufgabe',type:'task',estimateMinutes:200,actualMinutes:30,costs:{actual:10}};
  const p={id:'p',title:'Alpha',items:[item],links:[],memberIds:['lea','jana']};
  const data={projects:[p],people:[{id:'lea'},{id:'jana'},{id:'guest'}]};
  const post=(cmd,actor='lea')=>book(data,p,cmd,actor);
  const read=(who='lea')=>{const out=structuredClone(data);projectBookings(out,who);return out;};
  return {data,p,post,read};
}
const time={action:'booking_add',itemId:'a',day:'2027-01-05',minutes:90,costTypeId:'labor',billable:true};
const rate={action:'rate_save',personId:'jana',internal:'40.01',external:'110'};

test('numbers survive backfill, reordering and subsequent creation',()=>{
  const {p}=setup(),all=[p,{projectNumber:'GP-1012'}];
  numberProjects(all);
  assert.equal(p.projectNumber,'GP-1013');
  all.reverse().push({});numberProjects(all);
  assert.deepEqual(all.map(x=>x.projectNumber),['GP-1012','GP-1013','GP-1014']);
  assert.equal(references([p],'Projekt GP-1013')[0].projectId,'p');
});
test('historical rates, costs, billable value and effort stay separate',()=>{
  const {post,read}=setup();
  post(rate);post(time,'jana');
  post({...rate,internal:'90'});
  post({action:'booking_add',costTypeId:'travel',day:time.day,amount:'23.45',note:'Bahn'});
  const data=read(),p=data.projects[0];
  assert.equal(data.bookings[0].cost,6002);
  assert.equal(data.bookings[0].revenue,16500);
  assert.equal(projectBudget(p).actual,93.47);
  assert.equal(effortParts(p,p.items[0]).open,80);
  const own=read('jana');
  assert.equal(own.hourlyRates,undefined);
  assert.equal(own.bookings.length,1);
  assert.equal(own.bookings[0].cost,undefined);
  const cancel={action:'booking_void',entryId:data.bookings[0].id};
  post(cancel,'jana');
  assert.equal(projectBudget(read().projects[0]).actual,33.45);
  assert.equal(read().projects[0].items[0].actualMinutes,30);
  assert.throws(()=>post(cancel));
});
test('missing rates require explicit pricing and permissions',()=>{
  const {post,read}=setup();
  assert.throws(()=>post(time,'guest'));
  assert.throws(()=>post(rate,'jana'));
  assert.throws(()=>post({...time,day:'2027-02-29'}));
  assert.throws(()=>post({...time,itemId:'other'}));
  post({...time,billable:false},'jana');post(rate);
  assert.equal(read().projects[0].unpricedMinutes,90);
  const cmd={action:'booking_price',entryId:read().bookings[0].id};
  assert.throws(()=>post(cmd,'jana'));
  post(cmd);
  assert.equal(read().bookings[0].revenue,0);
  assert.equal(read().projects[0].unpricedMinutes,0);
  assert.throws(()=>post(cmd));
});
test('daily limit spans projects and ignores cancelled time',()=>{
  const {data,p,post}=setup();
  post(time,'jana');
  const second={...p,id:'other'};
  data.projects.push(second);
  const extra={...time,minutes:1351};
  assert.throws(()=>book(data,second,extra,'jana'));
  post({action:'booking_void',entryId:data.bookings[0].id},'jana');
  book(data,second,extra,'jana');
});
