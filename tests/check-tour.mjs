// Run explicitly after deploying a website build. No project data is submitted.
import {shots,tours} from '../product-tour.mjs';
import assert from 'node:assert/strict';
const host=process.env.GRIDPM_ORIGIN||'https://gridpm.co';
async function get(path,type,init){
 const res=await fetch(new URL(path,host),init);
 assert.equal(res.status,init?206:200,path);
 assert.ok(res.headers.get('content-type')?.startsWith(type),path);
 return res;
}
const home=await (await get('/','text/html')).text();
assert.ok(home.includes('/media/projektstart.mp4')&&home.includes('/media/projektstart.vtt'));
await (await get('/media/projektstart.vtt','text/vtt')).text();
const part=await get('/media/projektstart.mp4','video/mp4',{headers:{Range:'bytes=0-63'}});
assert.equal((await part.arrayBuffer()).byteLength,64);
const index=await (await get('/funktionen','text/html')).text();
for(const [slug,,,,a,b] of tours){
 const path='/funktionen/'+slug;
 assert.ok(index.includes(path),path);
 const html=await (await get(path,'text/html')).text();
 for(const key of [a,b].filter(Boolean))assert.ok(html.includes('/media/tour/'+key+'.png'),key);
}
for(const id of Object.keys(shots)){
 const img=await get('/media/tour/'+id+'.png','image/png');
 const view=new DataView(await img.arrayBuffer());
 assert.equal(view.getUint32(16),1440,id);
 assert.equal(view.getUint32(20),810,id);
}
console.log(tours.length+' pages, '+Object.keys(shots).length+' images, captions and video range OK');
