import test from 'node:test';
import assert from 'node:assert/strict';
import {changeTimer,projectBookings} from '../operations.mjs';
test('Timer bleibt privat, einmalig und wird als Arbeitspaketzeit verrechnet',()=>{
  const p={id:'p',memberIds:['lea','jana'],items:[{id:'a',type:'work_package'}]};
  const data={projects:[p],people:[{id:'lea'},{id:'jana'}]};
  const start={action:'timer_start',itemId:'a',note:'Planung'};
  const run=(cmd,actor='lea')=>changeTimer(data,p,cmd,actor);
  assert.throws(()=>run({...start,itemId:'x'}));
  run(start);
  assert.throws(()=>run(start));
  const timerId=data.workTimers[0].id;
  const stop={action:'timer_stop',timerId};
  assert.throws(()=>run(stop,'jana'));
  const save={action:'timer_book',timerId,itemId:'a',day:'2026-12-21',minutes:37,note:'Planung'};
  assert.throws(()=>run(save));
  run(stop);
  assert.throws(()=>run({...save,minutes:0}));
  run(save);
  assert.throws(()=>run(save));
  assert.equal(data.workTimers.length,0);
  assert.equal(data.bookings.length,1);
  projectBookings(data,'lea');
  assert.equal(p.items[0].actualMinutes,37);
});

import {timerChoices,timerElapsed} from '../public/project-data.js';
test('Pause, Fortsetzen und Stopp zählen nur aktive Zeit, auch nach erneutem Laden',()=>{
 const p={id:'p',memberIds:['lea','jana'],items:[{id:'a',type:'work_package',responsible:'lea'}]};
 const data={projects:[p],people:[{id:'lea'},{id:'jana'}]};
 changeTimer(data,p,{action:'timer_start',itemId:'a',assignedOnly:true,note:''},'lea');
 const t=data.workTimers[0],run=(action,who='lea')=>changeTimer(data,p,{action,timerId:t.id},who);
 t.started=new Date(Date.now()-120000).toISOString();
 assert.throws(()=>run('timer_resume'));
 assert.throws(()=>run('timer_pause','jana'));
 run('timer_pause');
 const recorded=timerElapsed(t);
 assert.ok(recorded>=120000);
 assert.equal(timerElapsed(JSON.parse(JSON.stringify(t)),Date.now()+100000),recorded);
 assert.throws(()=>run('timer_pause'));
 t.pausedAt=new Date(Date.parse(t.pausedAt)-60000).toISOString();
 run('timer_resume');
 assert.ok(t.pausedMs>=60000);
 run('timer_pause');
 const before=timerElapsed(t);
 run('timer_stop');
 assert.equal(timerElapsed(t),before);
 assert.throws(()=>run('timer_resume'));
 assert.throws(()=>run('timer_pause'));
});
test('Schnellauswahl zeigt nur eigene aktive Aufgaben und verantwortete Arbeitspakete',()=>{
 const p={id:'p',memberIds:['lea','jana'],items:[
  {type:'task',id:'a',assignee:'lea'},{type:'task',id:'b',assignee:'jana'},
  {type:'work_package',id:'c',responsible:'lea'},{type:'milestone',id:'m',responsible:'lea'},
  {type:'task',id:'d',assignee:'lea',archivedAt:'2026-12-01'}
 ]};
 assert.deepEqual(timerChoices(p,'lea').map(i=>i.id),['a','c']);
 assert.deepEqual(timerChoices(p,'jana').map(i=>i.id),['b']);
 assert.throws(()=>changeTimer({projects:[p],people:[{id:'lea'}]},p,{action:'timer_start',note:'',itemId:'b',assignedOnly:true},'lea'));
 assert.deepEqual(timerChoices({...p,closedAt:'2026-12-02'},'lea'),[]);
});

import {pendingTime} from '../operations.mjs';
import {focusMs,focusTimer,restMs} from '../public/project-data.js';
test('Offene Zeit ist privat und wird erst bei Zuordnung genau einmal gebucht',()=>{
 const p={id:'p',memberIds:['lea','jana'],items:[{id:'a',type:'work_package',responsible:'lea'},{id:'b',type:'task',assignee:'jana'}]};
 const data={projects:[p],people:[{id:'lea'},{id:'jana'}],bookings:[]};
 const run=(action,timerId)=>changeTimer(data,null,{action,projectId:null,note:'',timerId},'lea');
 run('timer_start');
 const id=data.workTimers[0].id;
 run('timer_stop',id);
 assert.equal(data.workTimers.length,0);
 assert.equal(data.pendingTimes[0].id,id);
 const entry={entryId:id,note:'Waren geprüft',minutes:37};
 pendingTime(data,{action:'time_save',...entry},'lea');
 assert.equal(data.pendingTimes[0].note,entry.note);
 assert.equal(data.bookings.length,0);
 assert.throws(()=>pendingTime(data,{action:'time_discard',...entry},'jana'));
 const assign={action:'time_assign',...entry,projectId:p.id,itemId:'a'};
 assert.throws(()=>pendingTime(data,{...assign,itemId:'b'},'lea'));
 assert.throws(()=>pendingTime(data,assign,'jana'));
 assert.equal(data.pendingTimes.length,1);
 pendingTime(data,assign,'lea');
 assert.equal(data.pendingTimes.length,0);
 assert.throws(()=>pendingTime(data,assign,'lea'));
 assert.equal(data.bookings.length,1);
 assert.equal(data.bookings[0].note,entry.note);
 projectBookings(data,'lea');
 assert.equal(p.items[0].actualMinutes,37);
});
test('Pomodoro zählt bei inaktivem Browser maximal 25 Minuten bis zum nächsten Start',()=>{
 const data={};
 const run=action=>changeTimer(data,null,{action,projectId:null,timerId:data.workTimers?.[0]?.id,note:'',focus:true},'lea');
 run('timer_start');
 const t=data.workTimers[0];
 assert.equal(t.focusUntil-Date.parse(t.started),25*60000);
 const end=t.focusUntil;
 assert.equal(focusTimer(t,end-1).pausedAt,undefined);
 assert.equal(focusTimer(t,end).restUntil,end+5*60000);
 assert.equal(timerElapsed(t,end+3600000),focusMs);
 const past=Date.now()-restMs-60000;
 t.started=new Date(past-focusMs).toISOString();t.focusUntil=past;
 run('timer_resume');
 assert.ok(timerElapsed(t)>=focusMs&&timerElapsed(t)<focusMs+1000);
 assert.equal(t.restUntil,undefined);
 t.started=new Date(Date.parse(t.started)-focusMs).toISOString();t.focusUntil-=focusMs;
 run('timer_stop');
 assert.equal(data.pendingTimes[0].minutes,50);
});
test('Manuelle Pause verschiebt das Fokusende, Stopp in der Pomodoro-Pause bucht nur Fokuszeit',()=>{
 const data={};
 const run=action=>changeTimer(data,null,{action,projectId:null,timerId:data.workTimers?.[0]?.id,note:'',focus:true},'lea');
 run('timer_start');
 const t=data.workTimers[0],end=t.focusUntil;
 run('timer_pause');
 t.pausedAt=new Date(Date.parse(t.pausedAt)-60000).toISOString();
 run('timer_resume');
 assert.equal(t.focusUntil-end,t.pausedMs);
 t.focusUntil=Date.now()-30000;
 t.started=new Date(t.focusUntil-focusMs-t.pausedMs).toISOString();
 run('timer_stop');
 assert.equal(data.pendingTimes[0].minutes,25);
});
