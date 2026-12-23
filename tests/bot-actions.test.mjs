import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gridbot} from '../gridbot.mjs';
import {references,splitReferences} from '../public/bot-references.js';

function setup(){
  const data=JSON.parse(readFileSync(new URL('../demo/nordwerk.json',import.meta.url)));
  const session={},writes=[];
  const check=(ok,status,msg)=>{if(!ok)throw Object.assign(Error(msg),{status});};
  const api=async(command,revision=7,actor='lea')=>(await gridbot({
    data,session,command,revision,actor,assert:check,
    provider:{defaultModel:'test',complete:async()=>'{ "action":"create_project" }'},
    validate:()=>{},execute:async cmd=>{writes.push(cmd);return {projectId:cmd.projectId||'new',itemId:cmd.itemId};}
  })).thread;
  const ask=(question,t,scope=t?.scope??'launch')=>api({op:'ask',question,id:t?.id,scope});
  const decision=(t,op='confirm')=>({op,id:t.id,token:t.pending.token,scope:t.scope});
  return {api,ask,writes,decision,data};
}
test('Only explicit confirmation of the current personal preview executes the stored command once',async()=>{
  const {ask,api,writes,decision}=setup();
  let t=await ask('Erstelle eine Aufgabe für Jana Weber: Mailing testen bis Freitag mit 3 Stunden');
  assert.equal(t.pending.command.title,'Mailing testen');
  assert.equal(t.pending.command.dueOn,'2027-03-19');
  assert.equal(t.pending.command.person,'jana');
  const stale=decision(t);
  t=await ask('Ja',t);
  assert.equal(writes.length,0);
  await assert.rejects(api(stale),{status:409});
  t=await api({...decision(t,'revise'),changes:{hours:'5'}});
  const confirm=decision(t);
  await assert.rejects(api(confirm,8),{status:409});
  await assert.rejects(api(confirm,7,'jana'),{status:404});
  assert.equal(writes.length,0);
  await api({...confirm,changes:{hours:'9'},action:'create_project'});
  await assert.rejects(api(confirm),{status:409});
  assert.equal(writes.length,1);
  assert.equal(writes[0].estimateMinutes,300);
  assert.equal(writes[0].action,'create_item');
});
test('A status preview identifies the exact task, cancellation invalidates it',async()=>{
  const {ask,api,writes,decision}=setup();
  const t=await ask('Setze die Aufgabe Mailingtext und Segmentierung prüfen auf In Arbeit');
  assert.equal(t.pending.command.itemId,'copy');
  assert.equal(t.pending.command.status,'in_progress');
  await api(decision(t,'cancel'));
  await assert.rejects(api(decision(t)),{status:409});
  assert.equal(writes.length,0);
});
test('Project setup collects details across turns and creates no invitations',async()=>{
  const {ask,api,writes,decision}=setup();
  let t=await ask('Projekt anlegen',null,'');
  for(const answer of ['Pilot Nord','Klassisch','01.02.2028 bis 30.04.2028','Pilot ausliefern','Jana und Nora']){
    assert.equal(t.pending.command,undefined);
    t=await ask(answer,t);
  }
  assert.equal(writes.length,0);
  await api(decision(t));
  assert.deepEqual(writes[0].memberIds.sort(),['jana','lea','nora']);
  assert.equal(writes[0].newPeople,undefined);
  assert.equal(writes[0].deadline,'2028-04-30');
  await assert.rejects(api({op:'ask',scope:'',question:'Ein neues Projekt anlegen'},7,'jana'),{status:403});
});
test('Free model output never authorizes or constructs a command',async()=>{
  const {ask,writes}=setup();
  const t=await ask('Was wäre ein guter nächster Schritt?');
  assert.equal(t.pending,undefined);
  assert.equal(writes.length,0);
});
test('Links resolve longest labels, keep ambiguous names distinct and omit archives',()=>{
  const projects=['a','b'].map(id=>({id,title:'Projekt '+id,items:[{id:'one',title:'Mailing'},{id:'two',title:'Mailing prüfen'},{id:'archived',title:'Entwurf',archivedAt:'2026'}]}));
  const text='Projekt a, Mailing prüfen, Entwurf';
  const refs=references(projects,text);
  const links=splitReferences(text,refs).filter(p=>p.choices);
  assert.equal(links.length,2);
  assert.equal(links[1].choices.length,2);
  assert.equal(links[1].choices[0].itemId,'two');
  assert.equal(splitReferences(text,refs,'b').filter(p=>p.choices)[1].choices[0].projectId,'b');
});

test('GridBot resolves whole employee names and preserves ambiguous identities',()=>{
  const people=['a','b'].map(id=>({id,name:'Lea Meier'}));
  const text='Lea Meierhoff und Lea Meier';
  const parts=splitReferences(text,references([],text,people));
  assert.equal(parts[0].text,'Lea Meierhoff und ');
  assert.deepEqual(parts[1].choices.map(r=>r.personId),['a','b']);
});

import {calculateBudget} from '../operations.mjs';
function budgetSetup(){
  const env=setup(),{data}=env;
  const p=data.projects.find(x=>x.id==='launch');
  p.projectNumber='GP-1001';
  data.companyTags=[{id:'ux',kind:'competency',name:'Design'}];
  const run=cmd=>calculateBudget(data,{projectId:p.id,...cmd},'lea');
  const date='2026-01-01';
  run({action:'competency_rate',date,skill:'ux',internal:'40',external:'90'});
  run({action:'calc_save',mode:'hourly',date,reserve:'10',number:0,lines:[
    {kind:'skill',id:'ux',quantity:'10'},{kind:'expense',id:'travel',title:'Bahn',quantity:'1',cost:'120',sale:'0'}]});
  run({action:'calc_submit',number:1});
  run({action:'calc_decide',number:1,decision:'approve'});
  p.items.push({id:'extra-design',type:'task',title:'Testdesign',estimateMinutes:720,tagIds:['ux']});
  return {...env,p,run};
}
test('GridBot budget proposal requires a fresh confirmation and preserves expenses and approval',async()=>{
  const {p,ask,api,writes,decision,run}=budgetSetup();
  const t=await ask('Schlage eine neue Kalkulationsversion vor');
  assert.equal(t.pending.kind,'budgetDraft');
  assert.equal(p.calculations.length,1);
  assert.equal(writes.length,0);
  await assert.rejects(api(decision(t),8),{status:409});
  await assert.rejects(api({...decision(t,'revise'),changes:{comment:' '}}),{status:400});
  const edited=await api({...decision(t,'revise'),changes:{comment:'Mehr Design',lines:[]}});
  await assert.rejects(api(decision(t)),{status:409});
  await api({...decision(edited),action:'calc_submit'});
  assert.equal(writes.length,1);
  run(writes[0]);
  assert.equal(p.calculations[0].status,'approved');
  const v=p.calculations[1];
  assert.equal(v.status,'draft');
  assert.equal(v.comment,'Mehr Design');
  assert.equal(v.totals.total,66000);
  assert.deepEqual(v.lines[1],p.calculations[0].lines[1]);
  await assert.rejects(api(decision(edited)),{status:409});
  assert.equal((await ask('Welche Kompetenzen liegen über Budget?')).pending,undefined);
});
test('GridBot does not convert an actuals-only overrun into an estimate',async()=>{
  const {p,ask,writes}=budgetSetup();
  Object.assign(p.items.at(-1),{estimateMinutes:600,actualMinutes:840});
  const t=await ask('Erstelle eine neue Budgetversion');
  assert.equal(t.pending,undefined);
  assert.match(t.messages.at(-1).content,/keine höhere Schätzung/);
  assert.equal(writes.length,0);
});
test('GridBot presents Classic and Agile, accepting the previous term as an alias',async()=>{
  for(const [text,method] of [['Classic','classic'],['Agile','agile'],['Scrum','agile']]){
    const {ask}=setup();
    let t=await ask('Projekt anlegen',null,'');
    t=await ask('Pilot Nord',t);
    assert.match(t.messages.at(-1).content,/Classic oder Agile/);
    t=await ask(text,t);
    assert.equal(t.pending.fields.method,method);
  }
});
