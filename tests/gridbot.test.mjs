import test from 'node:test';
import assert from 'node:assert/strict';
import {facts,visibleThreads,planningPeriod} from '../gridbot.mjs';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../demo/nordwerk.json',import.meta.url)));
test('GridBot limits context to the requested project and excludes contact and chat data',()=>{
 const context=facts(data,'launch','Status');
 assert.deepEqual(context.projects.map(p=>p.id),['launch']);
 assert.equal(context.projects[0].blocked,2);
 assert.match(context.projects[0].health,/nicht im Plan/);
 assert.ok(context.tasks.every(i=>i.project==='launch'));
 assert.ok(!JSON.stringify(context).includes('@'));
 assert.ok(!context.messages);
});
test('GridBot hides global threads after project access is lost',()=>{
 const thread={sources:['launch']};
 assert.deepEqual(visibleThreads([thread,{sources:['launch','other']}],[{id:'launch'}]),[thread]);
});
test('GridBot plans Monday through Sunday across year boundaries and respects month and year',()=>{
 assert.deepEqual(planningPeriod('2026-12-27','nächste Woche'),{from:'2026-12-28',through:'2027-01-03'});
 assert.deepEqual(planningPeriod('2027-03-18','im Oktober'),{from:'2027-10-01',through:'2027-10-31'});
 assert.deepEqual(planningPeriod('2027-03-18','Februar 2028'),{from:'2028-02-01',through:'2028-02-29'});
});
