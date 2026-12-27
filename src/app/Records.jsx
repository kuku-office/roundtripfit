import {main,example,specs,week,suggested,rootSource,models,find,questions,textAudit} from '../lib/catalog'
import {gen,dims,pairPath,percent} from '../lib/format.mjs'
import Trip from './Trip'

function Evidence({group,scenario}){
  const pair=group.pairs.find(x=>x.state?.includes('ONLY_FAIL'))
  if(!pair)return <p className="mutedText">{group.evaluated?'한쪽만 초과하는 조합이 없습니다.':'판정 가능한 조합이 없습니다.'}</p>
  const ids=pair.state==='OUT_ONLY_FAIL'?[...pair.ids].reverse():pair.ids
  return <div className="evidenceBox">
    <a className="tryLink" href={pairPath(ids,scenario.bag_cm,scenario.mode)}>{ids.map(id=>find(id).name).join(' ⇄ ')} 바로 체험</a>
    <p className="mutedText">근거 모델 {Array.from(new Set(pair.evidence[0])).map(id=>models[id]??id).join(', ')}</p>
  </div>
}

export function Stats({q=main}){
  if(!q?.scenarios.length)return <section className="subPage">실측 조합이 없습니다.</section>
  const firstRate=percent(q.scenarios[0].same_response_pairs)
  return <section className="subPage stats">
    {textAudit&&<div className="discoveryBanner">
      <span className="bannerTag">AI 답변 원문 {textAudit.total_responses}편 전수 조사 ({week})</span>
      <h2>AI는 수하물을 말했지만, 규격은 단 한 번도 말하지 않았습니다</h2>
      <p>저비용 항공사 질문 {textAudit.budget_responses}편 중 {textAudit.budget_mention_baggage}편이 수하물을 언급했지만, 항공 6개 질문 {textAudit.total_responses}편 전체에서 실제 크기(cm)·무게(kg)·왕복 충돌을 알려 준 답변은 0편이었습니다.</p>
      <div className="kpiGrid">
        <div className="kpi"><strong className="fail">{textAudit.mention_dims_cm} / {textAudit.total_responses}</strong><span>크기(cm) 언급</span></div>
        <div className="kpi"><strong className="fail">{textAudit.mention_weight_kg} / {textAudit.total_responses}</strong><span>무게(kg) 언급</span></div>
        <div className="kpi"><strong className="amberText">{firstRate}</strong><span>동일 답변 한쪽 초과</span></div>
      </div>
    </div>}

    <div className="subHead">
      <h2>같은 가방이 한쪽에서만 걸린 비율</h2>
      <p>{q.text} 질문의 {week} 측정 결과입니다. 모델이 답한 항공사 이름을 합치고 순서가 뒤집힌 쌍은 한 번만 셌습니다.</p>
      <a className="extChip" href={gen+'/q/'+q.slug} target="_blank" rel="noopener noreferrer">출처: GenRank.com 질문 원문</a>
    </div>

    <div className="studies">{q.scenarios.map(s=><article key={s.bag_cm.join()}>
      <div className="studyHead"><h3>가방 {dims(s.bag_cm)}</h3><span className="sumBadge">세 변 합 111 cm</span></div>
      {[[s.same_response_pairs,'같은 AI 답변에서 동시 추천'],[s.cross_model_pairs,'서로 다른 AI 모델 교차 추천']].map(([g,label])=>
        <div className="cohort" key={label}>
          <div className="cohortTop"><b>{label}</b><strong>{percent(g)}</strong></div>
          <div className="meter"><div style={{width:(g.ratio??0)*100+'%'}}/></div>
          <span className="cohortCount">{g.evaluated}쌍 중 {g.conflicts}쌍 충돌</span>
          <Evidence group={g} scenario={s}/>
        </div>)}
      <p className="mutedText">양쪽에 겹치는 {s.overlap}쌍을 뺀 교차 전용 결과는 {s.cross_model_only.evaluated}쌍 중 {s.cross_model_only.conflicts}쌍입니다.</p>
      <details><summary>모델별 근거와 제외 범위</summary>
        {s.groups.map(g=><p key={g.model_id}><b>{models[g.model_id]??g.model_id}</b><br/>{g.ids.map(id=>find(id).name).join(', ')||'매핑 없음'}</p>)}
        <p>미매핑 {s.unmapped.join(', ')||'없음'}</p>
        <p>규격 미확인 제외는 동일 답변 {s.same_response_pairs.excluded}쌍, 모델 간 {s.cross_model_pairs.excluded}쌍입니다.</p>
      </details>
    </article>)}</div>
    <p className="mutedText">등록된 항공사의 크기 기준만 계산합니다. 별도 구매가 필요한 선반 가방도 통계에 포함합니다.</p>
  </section>
}

export function Directory(){
  return <section className="subPage">
    <h2>이번 주 항공사 20곳</h2>
    <div className="options">{specs.map(s=><a key={s.canonical_id} href={'/airlines/'+s.canonical_id}>{s.name}</a>)}</div>
    <h2 className="dirSub">항공 질문 6개</h2>
    <div className="rowList">{questions.map(q=><a className="row" key={q.slug} href={'/question/'+q.slug}>{q.text}</a>)}</div>
    <details><summary>공식 규격 원문과 확인일</summary>
      <div className="rowList">{specs.map(s=><a className="row" key={s.canonical_id} href={s.source_url} target="_blank" rel="noopener noreferrer">{s.name} ({s.verified_at??'현재 미확인'})</a>)}</div>
    </details>
  </section>
}

export function Experience({initial,insight}){
  const demo=example()
  const modelText=demo?[...new Set(demo.model)].join(', '):''
  return initial
    ? <Trip insight={insight} modelText={modelText} key={initial.path} initial={initial} specs={specs} suggested={suggested} source={rootSource} week={week}/>
    : <section className="subPage"><h1>체험 가능한 충돌 조합이 없습니다.</h1></section>
}
