import test from 'node:test';
import assert from 'node:assert/strict';
import {projectEvents,changeInbox,unreadCount} from '../public/inbox.js';
import {filteredEvents} from '../public/inbox-view.js';
function fixture(){
  return {data:{people:[{id:'lea',name:'Lea'},{id:'jana',name:'Jana'}],calendar:[],assets:[],
    projects:[{id:'p',title:'Launch',memberIds:['lea','jana'],items:[
      {id:'item',title:'Layout',activity:[{at:'2026-01-02T10:00Z',actor:'jana',action:'Freigegeben'}]}]}],
    channels:[{id:'c',name:'Design',projectId:'p'},{id:'hidden',memberIds:['jana'],projectId:'p'}],
    messages:[{id:'one',channelId:'c',authorId:'jana',body:'Frage',createdAt:'2026-01-01T10:00Z'},
      {id:'private',channelId:'hidden',authorId:'jana',body:'Privat'}]},
    notifications:[{id:'one:lea',messageId:'one',readAt:null}]};
}
test('Only visible events can be changed, own actions start read',()=>{
  const w=fixture();
  assert.equal(projectEvents(w,'lea').length,2);
  assert.equal(unreadCount(projectEvents({...w,notifications:[]},'jana')),0);
  assert.equal(changeInbox(w,'lea',{operation:'done',ids:['unknown']}),null);
});
test('Mute applies to future messages of one channel and is reversible',()=>{
  const w=fixture(), ids=projectEvents(w,'lea').filter(r=>r.source==='chat').map(r=>r.id);
  w.inbox=changeInbox(w,'lea',{operation:'mute',ids}).state;
  w.data.messages.push({id:'two',channelId:'c',authorId:'jana',body:'Zweite Frage'});
  assert.equal(unreadCount(projectEvents(w,'lea')),1);
  w.inbox=changeInbox(w,'lea',{operation:'unmute',ids}).state;
  assert.equal(unreadCount(projectEvents(w,'lea')),3);
});
test('Done marks mentions read, saved entries stay retrievable, filters combine',()=>{
  const w=fixture(),events=projectEvents(w,'lea'),ids=events.map(r=>r.id);
  assert.equal(filteredEvents(events,'unread','launch jana frage','new').length,1);
  assert.equal(filteredEvents(events,'all','','old')[0].source,'chat');
  w.inbox=changeInbox(w,'lea',{operation:'save',ids}).state;
  const patch=changeInbox(w,'lea',{operation:'done',ids});
  assert.deepEqual(patch.mentions,['one:lea']);
  const next=projectEvents(w,'lea');
  assert.equal(unreadCount(next),0);
  assert.equal(filteredEvents(next,'saved','','new').length,2);
  assert.equal(filteredEvents(next,'all','','new').length,0);
});
