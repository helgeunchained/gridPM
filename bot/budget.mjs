import {randomUUID} from 'node:crypto';
import {budgetBase,budgetLead,competencyRate} from '../public/project-data.js';
import {estimatedSkills,skillForecast,hours} from '../public/capacity.js';
import {calculateBudget,canPlan} from '../operations.mjs';

export const canDraftBudget=(data,p,actor)=>!!p&&(budgetLead(p)===actor||canPlan(data,actor));
const money=cents=>(cents/100).toLocaleString('de-DE',{style:'currency',currency:'EUR'});
const decimal=n=>(n/100).toFixed(2);

export function budgetDraft(data,p,actor,revision,reason){
  const reply=output=>({skill:'budgetDraft',label:'Kalkulationsvorschlag',focus:p?.id,output});
  if(!p)return reply('Wähle ein Projekt als Kontext oder nenne die Projektnummer.');
  if(!canDraftBudget(data,p,actor))return reply('Nur die Projektleitung und Finance dürfen einen Budgetentwurf anlegen.');
  const base=budgetBase(p),last=p.calculations?.at(-1);
  if(p.closedAt||!base)return reply('Ich brauche ein offenes Projekt mit freigegebener Kalkulation.');
  if(['draft','pending'].includes(last.status))return reply('V'+last.number+' '+(last.status==='draft'?'liegt bereits als Entwurf vor.':'wird gerade geprüft.')+' Die Version bleibt unverändert.');
  const risks=skillForecast(data,p).rows.filter(r=>r.delta>0);
  if(!risks.length)return reply('Aktuell überschreitet keine Kompetenz ihr Stundenbudget.');
  const {rows:estimates,gaps}=estimatedSkills(data,p);
  const changes=[],skipped=[];
  const lines=base.lines.map(l=>({kind:l.kind,id:l.id,title:l.title,quantity:decimal(l.quantity),cost:decimal(l.cost),sale:decimal(l.sale)}));
  for(const l of base.lines.filter(l=>l.kind==='skill')){
    const rate=competencyRate(data,l.id,base.date);
    if(!rate||rate.internal!==l.cost||base.mode==='hourly'&&rate.external!==l.sale)
      return reply('Die Sätze am bisherigen Stichtag weichen von der Freigabe ab. Bitte prüfe die Kalkulation im Finanzbereich.');
  }
  for(const r of risks){
    const est=estimates.find(x=>x.id===r.id);
    const before=base.lines.filter(l=>l.kind==='skill'&&l.id===r.id).reduce((n,l)=>n+l.quantity,0);
    if(!est||est.quantity<=before){skipped.push(r.title+' – keine höhere Schätzung');continue;}
    const rate=competencyRate(data,r.id,base.date);
    if(!rate){skipped.push(r.title+' – Satz fehlt');continue;}
    const diff=est.quantity-before;
    const line=lines.find(l=>l.kind==='skill'&&l.id===r.id);
    if(line)line.quantity=decimal(Math.round(Number(line.quantity)*100)+diff);
    else lines.push({kind:'skill',id:r.id,quantity:decimal(diff)});
    changes.push([r.title,hours(r.limit)+' → '+hours(est.quantity*.6)+' (+'+money(Math.round(diff*rate.internal/100))+')']);
    if(est.quantity*.6<r.forecast)skipped.push(r.title+' – Prognose liegt weiter um '+hours(r.forecast-est.quantity*.6)+' darüber');
  }
  if(!changes.length)return reply('Aus den Schätzungen ergibt sich keine umsetzbare Erhöhung. '+skipped.join(' · ')+'. Bitte prüfe Restaufwand und Sätze.');
  const comment=reason===undefined?'Aktuelle Aufwandsschätzungen übersteigen V'+base.number+' bei '+changes.map(c=>c[0]).join(', ')+'.':String(reason).trim();
  const command={action:'calc_save',projectId:p.id,number:last.number,mode:base.mode,date:base.date,
    reserve:decimal(base.reserve),fixed:decimal(base.fixed),comment,lines};
  const copy={...p,calculations:[...p.calculations]};
  try{calculateBudget({...data,projects:data.projects.map(x=>x===p?copy:x)},command,actor);}
  catch(err){if(!err.status)throw err;return reply(err.message+' Bitte prüfe die Kalkulation im Finanzbereich.');}
  const version=copy.calculations.at(-1);
  const rows=[['Projekt',p.title],['Version','V'+base.number+' → V'+version.number+' (Entwurf)'],...changes,
    ['Budget inkl. Reserve',money(base.totals.total)+' → '+money(version.totals.total)+' (+'+money(version.totals.total-base.totals.total)+')']];
  if(base.mode!=='internal')rows.push(['Umsatz',money(base.totals.sales)+' → '+money(version.totals.sales)]);
  if(gaps.length)skipped.push(gaps.length+' ungeklärte Zuordnungen oder Schätzungen');
  if(skipped.length)rows.push(['Zu prüfen',skipped.join(' · ')]);
  rows.push(['Änderungsgrund',version.comment]);
  return {...reply('Ich schlage vor, die überschrittenen Stundenbudgets an die Schätzungen anzupassen. Erst nach deiner Bestätigung lege ich den Entwurf an. V'+base.number+' bleibt bis zur Freigabe verbindlich.'),
    pending:{kind:'budgetDraft',fields:{projectId:p.id,comment:version.comment},rows,command,revision,token:randomUUID()}};
}
