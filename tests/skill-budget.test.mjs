import test from 'node:test';
import assert from 'node:assert/strict';
import {skillForecast} from '../public/capacity.js';
import {projectBookings,projectCalculations} from '../operations.mjs';

function example(){
  const lines=[200,300].map(quantity=>({kind:'skill',id:'d',title:'Design',cost:5000,quantity}));
  const base={number:1,status:'approved',lines,totals:{total:25000}};
  const draft={...base,number:2,status:'draft',lines:[{...lines[0],quantity:900}]};
  const pack={id:'p',type:'work_package',estimateMinutes:360,tagIds:['d']};
  const task={id:'t',type:'task',estimateMinutes:240,assignee:'a'};
  const p={items:[pack,task],links:[{source:'p',target:'t',type:'contains'}],calculations:[base,draft]};
  const data={projects:[p],people:[{id:'a',tagIds:['d']}],companyTags:[{kind:'competency',id:'d',name:'Design'},{kind:'competency',id:'m',name:'Marketing'}]};
  return {p,data,pack,task,report:()=>skillForecast(data,p)};
}
test('Only approved hours, item time plus residual package effort, frozen rates',()=>{
  const {p,data,report,task}=example();
  data.bookings=[{personId:'a',itemId:'t',minutes:100}];
  projectBookings(data,'lea');
  const r=report().rows[0];
  assert.deepEqual([r.limit,r.actual,r.open,r.forecast,r.delta,r.extra],[300,100,260,360,60,5000]);
  task.remainingMinutes=200;
  assert.equal(report().rows[0].extra,10000);
  task.status='done';
  assert.equal(report().rows[0].forecast,220);
  p.calculations[0].status='replaced';
  assert.equal(report(),null);
  p.calculations[1].status='approved';
  assert.equal(report().rows[0].limit,540);
});
test('Unbudgeted competency, ambiguous tags and missing estimates are visible without inventing costs',()=>{
  const {task,data,report}=example();
  task.tagIds=['m'];
  const r=report().rows[0];
  assert.deepEqual([r.id,r.limit,r.delta,r.extra],['m',0,240,null]);
  data.people[0].tagIds=['d','m'];
  task.tagIds=['d','m'];
  assert.equal(report().gaps.length,1);
  assert.equal(report().rows[0].forecast,120);
  task.estimateMinutes=null;
  assert.match(report().gaps[0].reason,/Schätzung/);
  task.archivedAt='2026-01-01';
  assert.equal(report().gaps.length,0);
});
test('Project members see hours only',()=>{
  const {p,data,report}=example();
  projectCalculations(data,'a');
  assert.equal(p.calculations[0].lines,undefined);
  assert.equal(report().rows[0].delta,60);
  assert.equal(report().rows[0].extra,null);
});

import {syncBudgetWarnings} from '../operations.mjs';
import {projectEvents,changeInbox} from '../public/inbox.js';
import {runSkill} from '../bot/skills.mjs';

function warningFixture(){
  const f=example();
  Object.assign(f.p,{id:'launch',title:'Launch',memberIds:['a','lea']});
  f.p.items.push({type:'charter',projectLead:'lea'});
  Object.assign(f.data,{channels:[],messages:[],calendar:[]});
  f.data.people.push({id:'lea'});
  return f;
}
test('Warnings are lead-only, stable while over, closed and rearmed per competency',()=>{
  const {p,data,pack,task}=warningFixture();
  const workspace={data};
  const events=()=>projectEvents(workspace,'lea');
  assert.equal(syncBudgetWarnings(data).length,1);
  const event=events()[0];
  assert.equal(event.read,false);
  assert.equal(projectEvents(workspace,'a').length,0);
  assert.equal(changeInbox(workspace,'a',{operation:'read',ids:[event.id]}),null);
  workspace.inbox=changeInbox(workspace,'lea',{operation:'read',ids:[event.id]}).state;
  pack.estimateMinutes=420;
  syncBudgetWarnings(data);
  assert.equal(syncBudgetWarnings(data).length,0);
  assert.equal(events().length,1);
  assert.equal(events()[0].read,true);
  assert.match(events()[0].detail,/100,00/);
  pack.estimateMinutes=300;
  syncBudgetWarnings(data);
  assert.equal(events()[0].done,true);
  data.bookings=[{projectId:p.id,itemId:task.id,minutes:300}];
  syncBudgetWarnings(data);
  assert.equal(task.actualMinutes,undefined);
  assert.equal(events()[1].read,false);
  assert.notEqual(events()[1].id,event.id);
  p.items.at(-1).projectLead='a';
  syncBudgetWarnings(data);
  assert.equal(events().length,0);
  assert.equal(projectEvents(workspace,'a').length,1);
  projectCalculations(data,'lea');
  assert.equal(p.budgetWarnings,undefined);
});
test('GridBot computes current overruns without model calls and hides amounts from non-leads',async()=>{
  const {data}=warningFixture();
  const ask=actor=>runSkill({data,actor,scope:'launch',question:'Welche Kompetenzen liegen über Budget?',previous:[],assert:assert.ok});
  const result=await ask('lea');
  assert.equal(result.skill,'budget');
  assert.equal(result.visual.rows[0].extra,5000);
  assert.equal((await ask('a')).visual.rows[0].extra,null);
});

import {estimatedSkills} from '../public/capacity.js';
test('Group original estimates once, including completed tasks and only the unallocated package remainder',()=>{
  const {p,data,task}=example();
  Object.assign(task,{status:'done',tagIds:['m'],actualMinutes:350,remainingMinutes:22});
  const result=estimatedSkills(data,p);
  assert.deepEqual(result.rows.map(r=>[r.id,r.quantity]),[['d',200],['m',400]]);
  task.estimateMinutes=420;
  assert.deepEqual(estimatedSkills(data,p).rows.map(r=>r.quantity),[700]);
  task.archivedAt='2026-03-01';
  assert.deepEqual(estimatedSkills(data,p).rows.map(r=>r.quantity),[600]);
});
test('Round only after grouping, leave ambiguous and missing estimates for review',()=>{
  const {p,data,task,pack}=example();
  pack.estimateMinutes=10;
  task.estimateMinutes=5;
  p.items.push({id:'missing',type:'task',actualMinutes:120},{id:'ambiguous',type:'task',tagIds:['d','m'],estimateMinutes:60});
  const {rows,gaps}=estimatedSkills(data,p);
  assert.equal(rows[0].quantity,20);
  assert.equal(rows[0].entries.length,2);
  assert.equal(gaps.length,2);
});
