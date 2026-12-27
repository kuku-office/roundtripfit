// Size only. H/W/D are the long, middle and short axes of the measuring frame.
const key = s => (typeof s === 'string' ? s : '').normalize('NFKC').toLowerCase().replace(/[\s.'’_-]+/gu,'');
export function makeIndex(specs) {
  const index = new Map();
  for (const s of specs) {
    for (const alias of [s.canonical_id,s.name,...s.aliases]) {
      const id = key(alias);
      if (index.has(id) && index.get(id)!==s) throw Error('alias collision: '+alias);
      index.set(id,s);
    }
  }
  return name => index.get(key(name)) ?? null;
}

export function normalizeBag(bag, mode='rotate') {
  if (!Array.isArray(bag) || bag.length!==3 ||
      ![...bag].every(n=>Number.isFinite(n) && n>0)) throw RangeError('expected three positive cm values');
  if (mode==='fixed') return [...bag];
  if (mode==='rotate') return [...bag].sort((a,b)=>b-a);
  throw RangeError('mode must be fixed or rotate');
}
const usable = s => s?.status==='verified' && (s.max_dims_cm!=null || s.max_sum_cm!=null);
const over = (n,limit) => Math.max(0,Number((n-limit).toFixed(9)));
export function checkBag(bag,s,mode='rotate') {
  const dims_cm = normalizeBag(bag,mode);
  const sum_cm = Number(dims_cm.reduce((x,y)=>x+y,0).toFixed(9));
  const base = {canonical_id:s?.canonical_id??null,dims_cm,sum_cm,mode};
  if (!usable(s)) return {...base,status:'unverified',pass:null,base_fare_exception:null};
  const excess_cm = s.max_dims_cm?.map((n,i)=>over(dims_cm[i],n)) ?? null;
  const sum_excess_cm = s.max_sum_cm==null ? null : over(sum_cm,s.max_sum_cm);
  const tests = [];
  if (excess_cm) tests.push(excess_cm.every(x=>x===0));
  if (sum_excess_cm!=null) tests.push(sum_excess_cm===0);
  const pass = s.limit_logic==='any' ? tests.some(Boolean) : tests.every(Boolean);
  return {...base,status:'verified',excess_cm,sum_excess_cm,
    sum_exceeded:sum_excess_cm==null?null:sum_excess_cm>0,pass,
    base_fare_exception:s.base_fare_carryon_included==null?null:!s.base_fare_carryon_included};
}

export function intersection(...specs) {
  if (!specs.length || !specs.every(usable)) return null;
  const min = xs => xs.length ? Math.min(...xs) : null;
  const frames = specs.map(s=>s.max_dims_cm).filter(Boolean);
  // Conservative box for display. Evaluate each carrier separately for OR rules.
  return {
    max_dims_cm:frames.length?[0,1,2].map(i=>min(frames.map(f=>f[i]))):null,
    max_sum_cm:min(specs.map(s=>s.max_sum_cm).filter(n=>n!=null)),
    conservative:specs.some(s=>s.limit_logic==='any'),
    fare_exceptions:specs.filter(s=>s.base_fare_carryon_included===false).map(s=>s.canonical_id)
  };
}

export function roundTrip(bag,out,back,mode='rotate') {
  const outbound=checkBag(bag,out,mode), inbound=checkBag(bag,back,mode);
  const common=intersection(out,back);
  const state = !common ? null : outbound.pass
    ? (inbound.pass?'BOTH_PASS':'BACK_ONLY_FAIL')
    : (inbound.pass?'OUT_ONLY_FAIL':'BOTH_FAIL');
  return {state,outbound,inbound,common};
}

// Pass an ordered GenRank candidate list. Each survivor can pair with every other survivor.
export function alternatives(bag,candidates,mode='rotate',includedOnly=true) {
  const unique=new Map(candidates.filter(usable).map(s=>[s.canonical_id,s]));
  return [...unique.values()].map(s=>checkBag(bag,s,mode))
    .filter(r=>r.pass && (!includedOnly || r.base_fare_exception===false));
}
