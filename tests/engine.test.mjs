import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {makeIndex,normalizeBag,checkBag,intersection,roundTrip,alternatives} from '../src/engine/index.mjs';
import {analyze} from '../src/engine/pairs.mjs';
const read=f=>JSON.parse(readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const specs=read('data/airlines_specs.json'), get=makeIndex(specs);
const A=[53,38,20], B=[53,36,22], j=get('제주항공'), a=get('AirAsia');
test('aliases merge, ambiguous names fail closed',()=>{
  assert.equal(get('티웨이'),get('트리니티항공'));
  assert.equal(get('티웨이항공'),get('트리니티항공'));
  assert.equal(get('젯스타'),get('JETSTAR'));
  assert.throws(()=>makeIndex([j,{...a,aliases:['제주항공']}]));
});
test('111 cm reversal and both directions',()=>{
  const x=roundTrip(A,j,a), y=roundTrip(B,j,a);
  assert.equal(x.outbound.sum_cm,111);
  assert.equal(y.outbound.sum_cm,111);
  assert.equal(x.state,'BACK_ONLY_FAIL');
  assert.deepEqual(x.inbound.excess_cm,[0,2,0]);
  assert.equal(y.state,'OUT_ONLY_FAIL');
  assert.deepEqual(y.outbound.excess_cm,[0,0,2]);
  assert.equal(roundTrip([55,36,20],j,a).state,'BOTH_PASS');
  assert.equal(roundTrip([56,38,21],j,a).state,'BOTH_FAIL');
});
test('common frame depends on actual carriers',()=>{
  assert.deepEqual(intersection(j,a).max_dims_cm,[55,36,20]);
  assert.deepEqual(intersection(j,a,get('Scoot')).max_dims_cm,[54,36,20]);
  assert.equal(intersection(j,a).max_sum_cm,115);
  assert.equal(intersection(a,get('jetstar')).max_sum_cm,null);
});
test('rotation is optional and pure',()=>{
  const bag=Object.freeze([20,38,53]);
  assert.equal(checkBag(bag,j).pass,true);
  assert.equal(checkBag(bag,j,'fixed').pass,false);
  assert.deepEqual(normalizeBag(bag,'fixed'),[20,38,53]);
});
test('malformed dimensions and modes fail',()=>{
  for(const b of [[0,1,1],[1,2],[1,2,-1],[Infinity,2,2],[1,NaN,2],['3',1,2],Array(3)])
    assert.throws(()=>checkBag(b,j),RangeError);
  assert.throws(()=>normalizeBag(A,'auto'));
});
test('sum cap is independent of frame, including decimal boundaries',()=>{
  const r=checkBag([55,40,25],get('ANA'));
  assert.deepEqual(r.excess_cm,[0,0,0]);
  assert.equal(r.sum_exceeded,true);
  assert.equal(r.sum_excess_cm,5);
  assert.equal(r.pass,false);
  assert.equal(checkBag([55.1,39.7,20.2],get('singapore')).pass,true);
  assert.equal(checkBag([55.1,39.7,20.3],get('singapore')).pass,false);
  assert.equal(checkBag(B,get('korean')).pass,true);
});
test('paid overhead is a separate flag and optional recommendation',()=>{
  const hk=get('HK Express');
  assert.equal(checkBag(B,hk).base_fare_exception,true);
  assert.equal(checkBag(B,hk).pass,true);
  const list=[j,a,hk,a,get('asiana')];
  assert.deepEqual(alternatives(B,list).map(x=>x.canonical_id),['airasia']);
  assert.equal(alternatives(B,list,'rotate',false).length,2);
});
test('unknown is neither pass nor fail',()=>{
  assert.equal(roundTrip(A,j,null).state,null);
  assert.equal(checkBag(A,get('asiana')).pass,null);
  assert.equal(intersection(j,get('asiana')),null);
});
const sample=(...groups)=>({week_start:'sample',question:{slug:'s'},responses:groups.map(([model_id,...names])=>({
  week_start:'sample',model_id,entities:names.map(name=>({name}))
}))});
test('same, cross, overlap, deduplication and empty denominators',()=>{
  const r=analyze(sample(['m1','티웨이','트리니티항공','Jetstar'],['m2','젯스타','제주항공']),specs,A);
  assert.equal(r.same_response_pairs.total,2);
  assert.equal(r.same_response_pairs.conflicts,2);
  assert.equal(r.cross_model_pairs.total,3);
  assert.equal(r.cross_model_pairs.conflicts,2);
  assert.equal(r.overlap,2);
  assert.equal(r.cross_model_only.total,1);
  assert.equal(r.cross_model_only.conflicts,0);
  const u=analyze(sample(['a','제주항공','아시아나','missing'],['a','젯스타']),specs,A);
  assert.equal(u.cross_model_pairs.total,0);
  assert.equal(u.same_response_pairs.excluded,1);
  assert.equal(u.same_response_pairs.ratio,null);
  assert.deepEqual(u.unmapped,['missing']);
});
test('mixed weeks rejected',()=>{
  const bad=sample(['m','제주항공']);
  bad.responses[0].week_start='old';
  assert.throws(()=>analyze(bad,specs,A));
});
test('current cache, source metadata and materialized statistics',(t)=>{
  if(!existsSync('cache/q_budget_airlines.json')) return t.skip('requires local raw cache');
  const budget=read('cache/q_budget_airlines.json');
  const report=read('data/conflicts_'+budget.week_start+'.json');
  assert.equal(report.questions.length,6);
  assert.equal(specs.length,20);
  for(const s of specs) {
    assert.equal(new URL(s.source_url).protocol,'https:');
    if(s.status==='verified') assert.match(s.verified_at,/^\d{4}-\d\d-\d\d$/);
    assert.equal(typeof s.base_fare_carryon_included,'boolean');
  }
  for(const q of report.questions) {
    const data=read(q.path);
    assert.equal(data.week_start,report.week_start);
    for(const r of q.scenarios) assert.deepEqual(r,analyze(data,specs,r.bag_cm,r.mode));
  }
  for(const file of readdirSync('cache').filter(f=>f.includes('power')&&!f.startsWith('questions_')))
    assert.equal(read('cache/'+file).week_start,budget.week_start);
});
// Independent enumeration over airline IDs, without the engine's pair builder.
test('latest budget sample verified with independent pair counts',(t)=>{
  if(!existsSync('cache/q_budget_airlines.json')) return t.skip('requires local raw cache');
  const q=read('cache/q_budget_airlines.json');
  const groups=q.responses.map(r=>new Set(r.entities.map(e=>get(e.name).canonical_id)));
  const ids=[...new Set(groups.flatMap(x=>[...x]))];
  assert.equal(ids.length,15);
  for(const bag of [A,B]) {
    const r=analyze(q,specs,bag);
    const fits=id=>get(id).max_dims_cm.every((n,i)=>bag[i]<=n);
    const all=ids.flatMap((x,i)=>ids.slice(i+1).map(y=>[x,y]));
    const same=([x,y])=>groups.some(g=>g.has(x)&&g.has(y));
    const cross=([x,y])=>groups.some((g,i)=>g.has(x)&&groups.some((h,k)=>q.responses[k].model_id!==q.responses[i].model_id&&h.has(y)));
    for(const [filter,result] of [[same,r.same_response_pairs],[cross,r.cross_model_pairs],[p=>cross(p)&&!same(p),r.cross_model_only]]) {
      const subset=all.filter(filter);
      assert.equal(result.evaluated,subset.length);
      assert.equal(result.conflicts,subset.filter(([x,y])=>fits(x)!==fits(y)).length);
    }
  }
});
