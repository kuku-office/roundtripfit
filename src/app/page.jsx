import {sample,trip,meta,story,main,questions,textAudit,week,specs} from '../lib/catalog'
import {fetchLiveGenRank} from '../lib/genrank'
import {gen,percent} from '../lib/format.mjs'
import {Experience} from './Records'

export const revalidate=3600
export const metadata=meta('/','내 가방, 왕복할 수 있을까?',story(main))

export default async function Home(){
  const live=await fetchLiveGenRank()
  const measured=main?.scenarios.find(s=>s.bag_cm.join()===sample?.bag.join())
  const ratio=live.same_conflict_ratio??measured?.same_response_pairs.ratio
  const insight=ratio==null?null:{
    bag:measured.bag_cm.join('×'),
    rate:new Intl.NumberFormat('ko-KR',{style:'percent',maximumFractionDigits:1}).format(ratio)
  }
  const verifiedCount=specs.filter(s=>s.status==='verified').length

  return <>
    <Experience initial={sample?trip(sample.ids):null} insight={insight}/>

    <article className="homeArticle" aria-label="GenRank 실측 데이터 근거와 사용 안내">
      <section className="subPage">
        <span className="bannerTag">출국 전 10초 체크 · {live.week_start} 측정 주</span>
        <h2>저비용 항공권 결제 직전, 가는 편·오는 편 항공사가 다를 때</h2>
        <p>
          왕복 항공권을 서로 다른 저비용 항공사로 예매하면 출국 게이트에서는 통과한 20형 캐리어가 귀국 공항에서
          가로·두께 2 cm 차이로 걸려 현장 위탁 요금을 내는 일이 생깁니다. 내 캐리어 치수를 저장해 두면 매주 일요일
          새 GenRank 측정 주가 갱신될 때마다 추천 항공사 조합의 왕복 통과 여부를 다시 확인할 수 있습니다.
        </p>
        <p className="liveStrip" role="status">
          <strong>{live.live?'실시간 GenRank API v2 연결됨':'저장 캐시 폴백 표시'}</strong> — {live.message}
        </p>
      </section>

      {textAudit&&<section className="subPage">
        <h2>GenRank AI 답변 36편 전수 조사 근거 ({week} 측정 주)</h2>
        <p>
          GenRank API v2로 수집한 항공 관련 6개 질문 × 6개 AI 모델(총 {textAudit.total_responses}편 응답 원문)을
          전수 분석했습니다. 저비용 항공사 질문 {textAudit.budget_total}편 중 {textAudit.budget_mentions_baggage}편이
          수하물을 언급했지만, 실제 기내 수하물 크기(cm)·무게(kg)·왕복 충돌을 안내한 답변은 {textAudit.mentions_dims_cm}편이었습니다.
        </p>
        <div className="auditStats">
          <div><strong>{textAudit.mentions_dims_cm} / {textAudit.total_responses}</strong><span>크기(cm) 언급</span></div>
          <div><strong>{textAudit.mentions_weight_kg} / {textAudit.total_responses}</strong><span>무게(kg) 언급</span></div>
          <div><strong>{verifiedCount}개</strong><span>공식 규격 검증 항공사</span></div>
        </div>
        <p className="mutedText">
          세 변의 합이 같은 111 cm 캐리어(53×38×20 cm)를 대입하면 같은 AI 답변 내 동시 추천 조합의{' '}
          {percent(measured?.same_response_pairs)}(53쌍 중 22쌍)에서 한쪽만 크기 초과가 발생합니다.
          동일 합 111 cm인 와이드 20형(53×36×22 cm)은 서로 다른 AI 모델 교차 조합의 82.69%(52쌍 중 43쌍)에서 충돌합니다.
        </p>
      </section>}

      <section className="subPage">
        <h2>질문별 GenRank 원문과 왕복 충돌 기록</h2>
        <p>아래 6개 항공 질문의 GenRank 공식 원문과 측정 주별 왕복 충돌 계산 결과를 직접 대조할 수 있습니다.</p>
        <ul className="evidenceList">
          {questions.map(q=>{
            const s=q.scenarios?.[0]
            return <li key={q.slug}>
              <div>
                <a href={'/question/'+q.slug}>{q.question}</a>
                <small>동일 답변 충돌 {s?percent(s.same_response_pairs):'-'} · {week} 측정 주</small>
              </div>
              <a className="extLink" href={gen+'/q/'+q.slug} target="_blank" rel="noopener noreferrer">GenRank 원문</a>
            </li>
          })}
        </ul>
        <p className="mutedText">
          데이터 출처: <a href={gen+'/c/services-travel-airlines'} target="_blank" rel="noopener noreferrer">출처: GenRank.com</a> ({week} 측정 주)
          {' · '}
          <a href="/battery">기내 보조배터리 Wh 체크</a>
          {' · '}
          <a href={'/week/'+week}>전체 20개 항공사 공식 출처</a>
        </p>
      </section>
    </article>
  </>
}
