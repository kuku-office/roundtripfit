import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
const read = path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const budget = read('cache/q_budget_airlines.json');
const week = budget.week_start;
const air = 'services-travel-airlines', power = 'products-electronics-power';
let calls = 0;
async function get(name, path, key, weekly = false) {
  const file = 'cache/'+name+'.json';
  if (existsSync(file)) {
    const old = read(file);
    if (!old[key]?.length || (weekly && old.week_start !== week)) throw Error('cache mismatch '+file);
    return old;
  }
  const token = parseEnv(readFileSync('.env','utf8')).GENRANK_API_KEY;
  if (!token) throw Error('missing local credential');
  if (calls++) await new Promise(resolve => setTimeout(resolve, 6200));
  const url = new URL('https://www.genrank.com/api/v2/'+path);
  url.searchParams.set('language','ko');
  if (weekly) url.searchParams.set('week',week);
  const res = await fetch(url,{headers:{Authorization:'Bearer '+token}, redirect:'error',signal:AbortSignal.timeout(30000)});
  console.log(file,res.status);
  if (!res.ok) throw Error('HTTP '+res.status);
  const raw = await res.text();
  if(raw.includes(token)) throw Error('unexpected credential echo');
  const body = JSON.parse(raw);
  if (!body[key]?.length || (weekly && body.week_start !== week)) throw Error('response mismatch '+file);
  writeFileSync(file,JSON.stringify(body,null,2)+'\n',{flag:'wx'});
  return body;
}
async function main(){
  const list = async k => (await get('questions_'+k,'categories/'+k+'/questions','questions')).questions;
  const qs = await list(air);
  if(qs.length!==6 || !qs.some(q=>q.slug===budget.question.slug)) throw Error('check airline question list');
  const fetchQuestion = q=>get('q_'+encodeURIComponent(q.slug),'questions/'+encodeURIComponent(q.slug)+'/results','responses',true);
  for(const q of qs) if(q.slug!==budget.question.slug) await fetchQuestion(q);
  await get('rankings_'+power,'categories/'+power+'/rankings','rankings',true);
  const battery = (await list(power)).find(q=>/보조\s*배터리/.test(q.text));
  if(!battery) throw Error('check power questions');
  await fetchQuestion(battery);
  console.log(week, 'airlines',qs.length,'power',battery.slug,'requests',calls);
}
main().catch(e=>{ console.error(e.cause?.code || (/^(HTTP |cache |response |check )/.test(e.message)?e.message:e.name)); process.exitCode=1; });
