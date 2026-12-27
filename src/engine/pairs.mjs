import {makeIndex,roundTrip,alternatives,normalizeBag} from './index.mjs';

export function analyze(question,specs,bag,mode='rotate') {
  const {responses,week_start,question:{slug}}=question;
  if(!week_start || !responses.length || responses.some(r=>r.week_start!==week_start || !r.model_id))
    throw Error('empty or mixed measurement week: '+slug);
  const lookup=makeIndex(specs);
  const unknown=new Set(), known=new Map();
  const groups=responses.map(({model_id,entities})=>{
    const ids=new Set();
    for(const e of entities) {
      if(e.role && e.role!=='answer') continue;
      const s=lookup(e.name ?? '') ?? lookup(e.slug??'');
      if(!s) { unknown.add(e.name); continue; }
      ids.add(s.canonical_id);
      known.set(s.canonical_id,s);
    }
    return {model_id,ids:[...ids]};
  });

  // One unordered pair per cohort, regardless of repeated mentions or reversed order.
  const same=new Map(), cross=new Map();
  function record(map,a,b,ma,mb) {
    if(a===b) return;
    if(a>b) { [a,b]=[b,a]; [ma,mb]=[mb,ma]; }
    const id=a+'|'+b;
    if(!map.has(id)) map.set(id,{ids:[a,b],evidence:[]});
    const row=map.get(id);
    if(!row.evidence.some(([x,y])=>x===ma && y===mb)) row.evidence.push([ma,mb]);
  }
  for(const [i,g] of groups.entries()) {
    for(const a of g.ids) {
      for(const b of g.ids) record(same,a,b,g.model_id,g.model_id);
      for(const h of groups.slice(i+1)) if(h.model_id!==g.model_id)
        for(const b of h.ids) record(cross,a,b,g.model_id,h.model_id);
    }
  }
  function summarize(map) {
    const pairs=[];
    let conflicts=0, evaluated=0;
    for(const {ids,evidence} of map.values()) {
      const [out,back]=ids.map(id=>known.get(id));
      const {state,common}=roundTrip(bag,out,back,mode);
      if(state) evaluated++;
      if(state==='OUT_ONLY_FAIL'||state==='BACK_ONLY_FAIL') conflicts++;
      pairs.push({ids,evidence,state,fare_exceptions:common?.fare_exceptions??null});
    }
    return {total:pairs.length,evaluated,excluded:pairs.length-evaluated,conflicts,
      ratio:evaluated?conflicts/evaluated:null,pairs};
  }
  const only=new Map([...cross].filter(([id])=>!same.has(id)));
  const candidates=[...known.values()];
  return {week_start,slug,bag_cm:normalizeBag(bag,mode),mode,groups,
    unmapped:[...unknown],canonical_count:known.size,
    alternatives:alternatives(bag,candidates,mode).map(r=>r.canonical_id),
    same_response_pairs:summarize(same),cross_model_pairs:summarize(cross),
    cross_model_only:summarize(only),overlap:cross.size-only.size};
}
