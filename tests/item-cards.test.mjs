import test from 'node:test';
import assert from 'node:assert/strict';
import {availableStructureSprints,creatableItemTypes,draftPosition,scrumStructure,workItemTypes} from '../public/project-data.js';

test('Scrum-Struktur bleibt anlegbar, aber getrennt von Arbeitskarten',()=>{
  assert.deepEqual(workItemTypes('classic'),creatableItemTypes('classic'));
  assert.deepEqual(workItemTypes('agile'),['epic','user_story','task','spike','increment']);
  assert.deepEqual([...workItemTypes('agile'),...scrumStructure].sort(),creatableItemTypes('agile').sort());
});
test('Nur offene Sprints mit freiem Platz für Ziel oder Backlog stehen zur Wahl',()=>{
  const project={method:'agile',items:[
    {type:'sprint',id:'a',sprintGoalId:'goal'},
    {type:'sprint',id:'b'},{type:'sprint',id:'c',status:'done'},
    {type:'sprint',id:'d',archivedAt:'2026-04-04'},
    {type:'sprint_goal',id:'goal'},{type:'sprint_backlog',id:'list',sprintId:'b'},
    {type:'sprint_goal',id:'old',sprintId:'b',archivedAt:'2026-04-04'}
  ]};
  const ids=t=>availableStructureSprints(project,t).map(s=>s.id);
  assert.deepEqual(ids('sprint_goal'),['b']);
  assert.deepEqual(ids('sprint_backlog'),['a']);
  assert.deepEqual(ids('task'),[]);
});
test('Neue Grid-Karten finden einen sichtbaren Platz ohne bestehende Karten zu verschieben',()=>{
  const origin={x:200,y:200,width:302,height:165};
  const bounds={x:0,y:0,width:900,height:620};
  const snap=v=>Math.round(v/20)*20;
  assert.deepEqual(draftPosition(origin,bounds,[],snap),{x:200,y:200});
  const result=draftPosition(origin,bounds,[origin],snap);
  assert.ok(result.x>=514||result.y>=377||result.y<=23);
  assert.ok(result.x>=0&&result.x<=598&&result.y>=0&&result.y<=455);
  assert.equal(result.x%20+result.y%20,0);
  assert.deepEqual(draftPosition(origin,{...bounds,width:250},[origin],snap),{x:200,y:200});
});
