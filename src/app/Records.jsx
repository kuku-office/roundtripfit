import {main,example,specs,week,suggested,rootSource,models,find,questions} from '../lib/catalog'
import {gen,dims,pairPath,percent} from '../lib/format.mjs'
import Trip from './Trip'

function Evidence({group,scenario}){
  const pair=group.pairs.find(x=>x.state?.includes('ONLY_FAIL'))
  if(!pair)return <p>{group.evaluated?'한쪽만 초과하는 조합이 없습니다.':'판정 가능한 조합이 없습니다.'}</p>
  const ids=pair.state==='OUT_ONLY_FAIL'?[...pair.ids].reverse():pair.ids
  return <div><a href={pairPath(ids,scenario.bag_cm,scenario.mode)}>{ids.map(id=>find(id).name).join(' / ')} 체험</a>
    <p>근거 모델 {Array.from(new Set(pair.evidence[0])).map(id=>models[id]??id).join(', ')}</p></div>
}
export function Stats({q=main}){
  if(!q?.scenarios.length)return <section>실측 조합이 없습니다.</section>
  return <section className="stats"><h2>같은 가방이 한쪽에서만 걸린 비율</h2>
    <p>{q.text} 질문의 {week} 측정 결과입니다. 모델이 답한 항공사 이름을 합치고 순서가 뒤집힌 쌍은 한 번만 셌습니다.</p>
    <a href={gen+'/q/'+q.slug} target="_blank" rel="noopener noreferrer">출처: GenRank.com 질문 원문</a>
    <div className="studies">{q.scenarios.map(s=><article key={s.bag_cm.join()}><h3>{dims(s.bag_cm)}</h3>
      {[[s.same_response_pairs,'같은 답변에서 추천'],[s.cross_model_pairs,'서로 다른 모델이 추천']].map(([g,label])=>
        <div className="cohort" key={label}><b>{label}</b><strong>{percent(g)}</strong>
        <div className="meter"><div style={{width:(g.ratio??0)*100+'%'}}/></div>
        <span>{g.evaluated}쌍 중 {g.conflicts}쌍</span><Evidence group={g} scenario={s}/></div>)}
      <p>양쪽에 겹치는 {s.overlap}쌍을 뺀 교차 전용 결과는 {s.cross_model_only.evaluated}쌍 중 {s.cross_model_only.conflicts}쌍입니다.</p>
      <details><summary>모델별 근거와 제외 범위</summary>
        {s.groups.map(g=><p key={g.model_id}><b>{models[g.model_id]??g.model_id}</b><br/>{g.ids.map(id=>find(id).name).join(', ')||'매핑 없음'}</p>)}
        <p>미매핑 {s.unmapped.join(', ')||'없음'}</p>
        <p>규격 미확인 제외는 동일 답변 {s.same_response_pairs.excluded}쌍, 모델 간 {s.cross_model_pairs.excluded}쌍입니다.</p>
      </details>
    </article>)}</div><p>등록된 항공사의 크기 기준만 계산합니다. 별도 구매가 필요한 선반 가방도 통계에 포함합니다.</p>
    <a href={'/question/'+q.slug}>질문별 기록 보기</a>
  </section>
}
export function Directory(){
  return <section><h2>이번 주 항공사와 질문</h2>
    <div className="options">{specs.map(s=><a key={s.canonical_id} href={'/airlines/'+s.canonical_id}>{s.name}</a>)}</div>
    {questions.map(q=><a className="row" key={q.slug} href={'/question/'+q.slug}>{q.text}</a>)}
    <details><summary>공식 규격 원문과 확인일</summary>{specs.map(s=><a className="row" key={s.canonical_id} href={s.source_url} target="_blank" rel="noopener noreferrer">{s.name} {s.verified_at??'현재 미확인'}</a>)}</details>
  </section>
}
export function Experience({initial,insight}){
  const demo=example()
  return <>
    {initial?<Trip insight={insight} key={initial.path} initial={initial} specs={specs} suggested={suggested} source={rootSource} week={week}/>:<section><h1>체험 가능한 충돌 조합이 없습니다.</h1></section>}
    {demo&&<section><h2>첫 체험을 고른 이유</h2><p>{[...new Set(demo.model)].join(', ')}의 {demo.same?'동일 답변':'교차 추천'}에서 {demo.ids.map(id=>find(id).name).join(' / ')} 조합을 찾았습니다. {dims(demo.bag)} 가방은 돌아오는 편에서만 걸립니다.</p><a href={rootSource} target="_blank" rel="noopener noreferrer">실제 추천 답변 확인하기</a></section>}
    <Stats/><Directory/>
  </>
}
