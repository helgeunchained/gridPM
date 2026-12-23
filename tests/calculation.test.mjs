import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateBudget,projectCalculations,applyOperations} from '../operations.mjs';
import {projectBudget} from '../public/project-data.js';

function setup(){
  const p={id:'p',memberIds:['lead','eva','member'],items:[{type:'charter',projectLead:'lead',plannedBudget:120},{type:'task',costs:{actual:10}}]};
  const data={projects:[p],people:['lea',...p.memberIds].map(id=>({id})),companyTags:[{id:'d',kind:'competency',name:'Design'}]};
  const run=(action,body={},actor='lead')=>calculateBudget(data,{action,projectId:'p',number:p.calculations?.at(-1)?.number||0,...body},actor);
  const rate={date:'2026-01-01',internal:'40',external:'95',skill:'d'};
  run('competency_rate',rate,'lea');
  const draft={mode:'hourly',date:'2026-02-01',reserve:'10',lines:[{kind:'skill',id:'d',quantity:'2.50',cost:'0'},
    {kind:'expense',id:'travel',title:'Bahn',quantity:'1',cost:'50',sale:'70'}]};
  const approve=actor=>run('calc_decide',{decision:'approve'},actor);
  return {p,data,run,rate,draft,approve};
}
test('Ordered approval is frozen, supersedes only at final step and preserves costs',()=>{
  const {p,data,run,rate,draft,approve}=setup();
  run('budget_policy',{flow:'finance-review'},'lea');
  run('calc_save',draft);
  const first=p.calculations[0];
  assert.equal(first.totals.sales,30750);
  run('calc_submit');
  run('budget_policy',{flow:''},'lea');
  assert.throws(()=>approve('eva'));
  assert.throws(()=>run('calc_save',draft));
  approve();
  assert.equal(projectBudget(p).planned,120);
  approve('eva');
  assert.equal(projectBudget(p).planned,165);
  assert.equal(projectBudget(p).actual,10);
  run('competency_rate',{...rate,internal:'80',date:'2026-03-01'},'lea');
  assert.throws(()=>run('calc_save',{...draft,comment:'  '}));
  assert.throws(()=>applyOperations(data,p,p.items[0],{action:'budget_plan',planned:'1'},'lea'));
  run('calc_save',{...draft,date:'2026-04-01',comment:'Angepasste Sätze'});
  run('calc_submit');
  assert.equal(projectBudget(p).target,165);
  approve();
  assert.equal(projectBudget(p).target,275);
  assert.equal(first.status,'replaced');
  assert.equal(first.totals.total,16500);
  assert.equal(first.decisions.length,2);
});
test('Reject with reason, no edits by members and no rate leakage',()=>{
  const {p,data,run,rate,draft}=setup();
  assert.throws(()=>run('competency_rate',rate,'member'));
  assert.throws(()=>run('calc_save',draft,'member'));
  assert.throws(()=>run('calc_save',{...draft,date:'2025-01-01'}));
  run('calc_save',{...draft,mode:'internal'});
  assert.equal(p.calculations[0].totals.sales,0);
  run('calc_submit');
  assert.throws(()=>run('calc_decide',{decision:'reject',reason:' '}));
  run('calc_decide',{decision:'reject',reason:'Reserve prüfen'});
  run('calc_save',{...draft,comment:'Neuer Vertrag',mode:'fixed',fixed:'900'});
  assert.equal(p.calculations[1].totals.sales,90000);
  assert.equal(p.calculations[0].status,'rejected');
  projectCalculations(data,'member');
  assert.equal(data.competencyRates,undefined);
  assert.equal(p.calculations[1].lines,undefined);
});
