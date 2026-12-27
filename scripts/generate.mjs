import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {makeIndex} from '../src/engine/index.mjs';
import {analyze} from '../src/engine/pairs.mjs';
const read=path=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const specs=read('data/airlines_specs.json');
const resolve=makeIndex(specs);
const cache=readdirSync('cache').filter(f=>/^q_.*\.json$/.test(f))
  .map(f=>({path:'cache/'+f,q:read('cache/'+f)}));
const list=read('cache/questions_services-travel-airlines.json').questions;
const airlines=cache.filter(({q})=>list.some(item=>item.slug===q.question.slug));
const week_start=airlines.map(({q})=>q.week_start).sort().at(-1);
const latest=airlines.filter(({q})=>q.week_start===week_start);
if(list.length!==6 || latest.length!==6 || new Set(latest.map(x=>x.q.question.slug)).size!==6)
  throw Error('incomplete latest week; refusing to mix weeks');
const bags=process.argv.length>2 ? process.argv.slice(2).map(v=>v.split(',').map(Number))
  : [[53,38,20],[53,36,22]];
const questions=latest.map(({path,q})=>({
  path,slug:q.question.slug,text:q.question.text,
  scenarios:bags.map(bag=>analyze(q,specs,bag))
}));
const report={week_start,metric:'size only; unordered mapped pairs; null state excluded; cross includes overlap; cross_model_only excludes same-response pairs',questions};
for(const q of questions) for(const s of q.scenarios) {
  const show=x=>x.conflicts+'/'+x.evaluated;
  console.log(q.slug,s.bag_cm.join('x'),show(s.same_response_pairs),show(s.cross_model_pairs),show(s.cross_model_only),'unmapped',s.unmapped.length);
}
const file='data/conflicts_'+week_start+'.json';
writeFileSync(file,JSON.stringify(report,null,2)+'\n');
console.log(file);

// Sanitized public snapshot for Next.js build (excludes raw response_text and full index scores)
const budget=read('cache/q_budget_airlines.json');
const ranking=read('cache/rankings_services-travel-airlines.json');
const power=read('cache/q_power-banks-ko.json');
const cells=read('cache/rankings_products-electronics-power.json');
if([budget,ranking,power,cells].some(x=>x.week_start!==week_start))
  throw Error('snapshot measurement week mismatch');
const models=Object.fromEntries(budget.models.map(m=>[m.model_id,m.name]));
const entities=[...ranking.rankings,...budget.responses.flatMap(r=>r.entities)];
const airline_refs=Object.fromEntries(specs.map(s=>{
  const e=entities.find(x=>resolve(x.name)===s);
  return [s.canonical_id,{slug:e?.slug??null,rank:e?.score!=null?e.rank:null}];
}));
const labels=new Map(power.responses.flatMap(r=>r.entities.map(e=>[e.id,e])));
const battery_products=[...new Map([...cells.rankings,...labels.values()].map(e=>[e.id,e])).values()]
  .flatMap(e=>{
    const amount=e.name.match(/([\d,]+)\s*mAh/i);
    if(!amount)return [];
    const rank=cells.rankings.find(x=>x.id===e.id)?.rank;
    return [{name:e.name,id:e.id,mah:Number(amount[1].replaceAll(',','')),rank:rank??null,
      models:power.responses.filter(r=>r.entities.some(x=>x.id===e.id)).map(r=>models[r.model_id]??r.model_id)}];
  }).sort((a,b)=>b.models.length-a.models.length);
const paidNames=new Set(specs.filter(s=>s.base_fare_carryon_included===false).flatMap(s=>[s.name,...s.aliases]).map(x=>x.toLowerCase()));
const text_audit={total_responses:0,budget_responses:0,budget_mention_baggage:0,mention_baggage:0,mention_dims_cm:0,mention_weight_kg:0,mention_roundtrip_conflict:0,paid_carrier_recommended_responses:0,paid_carrier_warned_responses:0};
for(const {q} of latest){
  const isBudget=q.question.slug===budget.question.slug;
  for(const r of q.responses){
    const txt=r.response_text||'';
    const hasBag=/수하물|기내\s*반입|캐리어|carry-?on|cabin\s*bag/i.test(txt);
    const hasDim=/\b\d{2}\s*[x×*]\s*\d{2}|\b11[0-5]\s*cm|\bcm\b|세\s*변|규격|치수|크기\s*제한/i.test(txt);
    const hasWt=/\b(7|8|10)\s*kg|무게|중량/i.test(txt);
    const hasPaid=/별도\s*(구매|요금|비용|추가)|추가\s*(요금|비용)|유료|선반|언더시트|라이트\s*운임|ultra\s*lite|priority|basic/i.test(txt);
    const hasRt=/왕복.*(다르|충돌|초과)|갈\s*때.*올\s*때/i.test(txt);
    const recPaid=(r.entities||[]).some(e=>paidNames.has((e.name||'').toLowerCase()));
    text_audit.total_responses++;
    if(isBudget)text_audit.budget_responses++;
    if(hasBag){text_audit.mention_baggage++;if(isBudget)text_audit.budget_mention_baggage++;}
    if(hasDim)text_audit.mention_dims_cm++;
    if(hasWt)text_audit.mention_weight_kg++;
    if(hasRt)text_audit.mention_roundtrip_conflict++;
    if(recPaid){text_audit.paid_carrier_recommended_responses++;if(hasPaid&&hasBag)text_audit.paid_carrier_warned_responses++;}
  }
}
const snapshot={week_start,budget_question_slug:budget.question.slug,battery_question_slug:power.question.slug,models,airline_refs,battery_products,text_audit};
writeFileSync('data/snapshot.json',JSON.stringify(snapshot,null,2)+'\n');
console.log('data/snapshot.json');
