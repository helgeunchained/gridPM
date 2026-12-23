import {budgetDraft,canDraftBudget} from './bot/budget.mjs';
import {references} from './public/bot-references.js';
import {actions,preview,confirmDraft} from './bot/actions.mjs';
import {localProvider} from './bot/providers.mjs';
import {authorizedData,runSkill,skills} from './bot/skills.mjs';
import {budgetLead,companyCan} from './public/project-data.js';
export {facts} from './bot/skills.mjs';
export {planningPeriod,capacityAnswer} from './bot/capacity.mjs';
import {randomUUID} from 'node:crypto';
const busy=new Set();

export function visibleThreads(threads,projects){
  const ids=new Set(projects.map(p=>p.id));
  return threads.filter(t=>t.sources.every(id=>ids.has(id))).sort((a,b)=>b.updated.localeCompare(a.updated));
}
export async function gridbot({pool,data,actor,session,command,assert,provider=localProvider,revision,validate,execute}){
  data=authorizedData(data,actor,'',assert);
  const allowCapacity=companyCan(data,actor,'botCapacity');
  const key=[data.company.id,actor];
  const memory=session?(session.bots??=new Map()):null;
  if(memory&&!memory.has(actor))memory.set(actor,{threads:[]});
  const state=memory?.get(actor);
  const {op,id,scope='',model}=command;
  const question=op==='revise'?'Entwurf überarbeitet':command.question;
  const selected=(state?state.model:(await pool.query('SELECT model FROM gridbot_settings WHERE workspace_id=$1 AND owner_id=$2',key)).rows[0]?.model)||provider.defaultModel;
  if(op==='models'||op==='save'){
    const models=await provider.models().catch(()=>null);
    assert(models,503,provider.label+' ist nicht erreichbar.');
    if(op==='models')return {models,selected,provider:provider.label,skills:[...skills.filter(s=>!s.right||companyCan(data,actor,s.right)).map(s=>s.title),...Object.values(actions)]};
    assert(models.includes(model),400,'Modell nicht installiert.');
    if(state)state.model=model;
    else await pool.query('INSERT INTO gridbot_settings VALUES($1,$2,$3) ON CONFLICT(workspace_id,owner_id) DO UPDATE SET model=excluded.model',[...key,model]);
    return {selected:model};
  }
  const threads=visibleThreads(state?state.threads:(await pool.query('SELECT thread FROM gridbot_threads WHERE workspace_id=$1 AND owner_id=$2',key)).rows.map(r=>r.thread),data.projects).filter(t=>t.messages.every(m=>m.skill!=='budgetDraft'||!m.review||canDraftBudget(data,data.projects.find(p=>p.id===m.focus),actor))).filter(t=>allowCapacity||t.messages.every(m=>m.role!=='assistant'||(m.skill&&m.skill!=='capacity')));
  for(const t of threads){
    if(t.pending?.fields?.method==='scrum')t.pending.fields.method='agile';
    if(t.pending?.command?.method==='scrum')t.pending.command.method='agile';
    for(const m of t.messages){
      if(m.skill==='project')for(const row of m.review||[]){
        if(row[0]==='Methode')row[1]=row[1]==='Scrum'?'Agile':row[1]==='Klassisch'?'Classic':row[1];
      }
      if(m.visual?.kind==='budget')for(const row of m.visual.rows){
        if(!data.projects.some(p=>p.id===row.projectId&&budgetLead(p)===actor))row.extra=null;
      }
    }
  }
  if(op==='list')return {threads:threads.map(({messages,sources,pending,...meta})=>meta),selected};
  const old=threads.find(t=>t.id===id);
  if(id)assert(old,404,'Verlauf nicht verfügbar.');
  if(op==='get'&&old)return {thread:old};
  const cancel=op==='cancel'||op==='ask'&&typeof question==='string'&&old?.pending&&/^(abbrechen|verwerfen|stopp|abbruch|nein)[.!]?$/i.test(question.trim());
  const deciding=cancel||op==='confirm'||op==='revise';
  if(deciding)assert(old?.pending&&(op==='ask'||old.pending.token===command.token),409,'Der Entwurf ist nicht mehr aktuell. Öffne den Chat erneut.');
  if(op!=='confirm'&&!cancel)assert((op==='ask'||op==='revise')&&typeof question==='string'&&question.trim()&&question.length<=2000,400,'Bitte stelle eine Frage mit maximal 2.000 Zeichen.');
  assert(!scope||data.projects.some(p=>p.id===scope),403,'Kein Zugriff auf dieses Projekt.');
  assert(!old||old.scope===scope,400,'Bitte starte einen neuen Chat für diesen Kontext.');
  const lock=state||JSON.stringify(key);
  assert(!busy.has(lock)&&busy.size<3,429,'GridBot ist noch beschäftigt.');
  busy.add(lock);
  try{
    const previous=old?.messages||[];
    let reply;
    if(cancel)reply={label:'Entwurf',skill:'cancel',output:'Entwurf verworfen. Es wurde nichts geändert.'};
    else if(op==='confirm'){
      const cmd=confirmDraft(old,command.token,revision,data,actor,assert);
      const result=await execute(cmd);
      reply={label:actions[old.pending.kind],skill:'confirmed',focus:result.projectId,result,
        output:cmd.action==='calc_save'?'Kalkulation V'+(cmd.number+1)+' für „'+old.pending.rows[0][1]+'“ als Entwurf gespeichert. Die bisherige Freigabe bleibt gültig.':cmd.action==='create_project'?'Projekt „'+cmd.title+'“ angelegt.':cmd.action==='create_item'?'Aufgabe „'+cmd.title+'“ angelegt.':'Status von „'+old.pending.rows[1][1]+'“ geändert. '+old.pending.rows[2][1]+'.'};
    }else{
      if(op==='revise')assert(command.changes&&typeof command.changes==='object',400,'Angaben fehlen.');
      reply=preview({data,actor,scope,question:question.trim(),old,changes:op==='revise'?command.changes:null,revision,validate,assert})||
        await runSkill({data,scope,actor,question:question.trim(),previous,provider,model:selected,assert});
    }
    if(reply.skill==='budget'&&reply.visual?.rows.length){
      const ids=new Set(reply.visual.rows.map(r=>r.projectId));
      const p=ids.size===1&&data.projects.find(x=>ids.has(x.id));
      if(p&&canDraftBudget(data,p,actor)){
        const proposal=budgetDraft(data,p,actor,revision);
        reply={...reply,...proposal,output:reply.output+'\n\n'+proposal.output};
      }
    }
    const now=new Date().toISOString();
    const response={role:'assistant',content:reply.output,visual:reply.visual,asOf:reply.asOf,partial:reply.partial,model:reply.label,skill:reply.skill,promptVersion:reply.promptVersion,focus:reply.focus,result:reply.result,targetId:reply.pending?.command?.itemId,review:reply.pending?.rows};
    const projects=data.projects.filter(p=>!scope||p.id===scope);
    response.refs=references(projects,reply.output,data.people);
    if(reply.result){
      const label=old.pending.rows[['project','budgetDraft'].includes(old.pending.kind)?0:1][1];
      response.refs=[{label,...reply.result}];
    }
    const thread={id:old?.id||randomUUID(),title:old?.title||question.slice(0,100),scope,pending:reply.pending,
      sources:[...new Set([...(old?.sources||[]),...data.projects.filter(p=>!scope||p.id===scope).map(p=>p.id),...(reply.result?[reply.result.projectId]:[])])],
      updated:now,version:randomUUID(),messages:[...previous,{role:'user',refs:references(projects,question||'',data.people),content:cancel?'Entwurf verwerfen':op==='confirm'?'Änderung bestätigt':question},response]};
    const conflict='Der Chat wurde inzwischen aktualisiert. Bitte öffne ihn erneut.';
    if(state){
      assert(!old||state.threads.find(t=>t.id===old.id)===old,409,conflict);
      state.threads=[thread,...state.threads.filter(t=>t.id!==thread.id)];
    }else if(old){
      const updated=await pool.query(`UPDATE gridbot_threads SET thread=$4 WHERE workspace_id=$1 AND owner_id=$2 AND id=$3
        AND (thread->>'version') IS NOT DISTINCT FROM $5::text`,[...key,thread.id,thread,old.version||null]);
      assert(updated.rowCount===1,409,conflict);
    }else await pool.query('INSERT INTO gridbot_threads VALUES($1,$2,$3,$4)',[...key,thread.id,thread]);
    return {thread};
  }finally{busy.delete(lock);}
}
