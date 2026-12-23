import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {shots,tours,tourLink} from '../product-tour.mjs';
import {demoPlans} from '../public/project-data.js';

test('Die Funktionsseiten verwenden eindeutige Routen und alle verfügbaren Aufnahmen',()=>{
 const slugs=new Set(),used=new Set();
 for(const [slug,label,short,icon,first,second,heading,copy,steps] of tours){
  assert.match(slug,/^[a-z-]+$/);
  assert.ok(!slugs.has(slug)&&label&&short&&icon&&heading&&copy);
  slugs.add(slug);
  if(!first){assert.equal(steps.length,0);continue}
  assert.equal(steps.length,3);
  assert.notEqual(first,second);
  for(const id of [first,second]){assert.ok(Object.hasOwn(shots,id));used.add(id)}
 }
 assert.deepEqual(used,new Set(Object.keys(shots)));
});

test('Direkte Einstiege der Produkttour zeigen eingerichtete Demomodule',async()=>{
 const data=demoPlans(JSON.parse(await readFile(new URL('../demo/nordwerk.json',import.meta.url))));
 for(const [slug] of tours){
  const url=new URL(tourLink(slug),'https://gridpm.co');
  assert.equal(url.origin,'https://gridpm.co');
  if(url.pathname==='/demo')continue;
  assert.equal(url.pathname,'/demo/spielen');
  if(slug==='projektstart'){assert.equal(url.searchParams.get('setup'),'1');continue}
  const p=data.projects.find(p=>p.id===url.searchParams.get('project'));
  assert.ok(p.modules.some(m=>m.type===url.searchParams.get('view')&&(!url.searchParams.has('module')||m.id===url.searchParams.get('module'))),slug);
 }
});
