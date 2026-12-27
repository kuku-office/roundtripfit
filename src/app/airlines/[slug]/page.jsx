import {airline,meta,specs,week,sample,suggested,find} from '../../../lib/catalog'
import {size,pairPath,dims} from '../../../lib/format.mjs'
import {roundTrip} from '../../../engine/index.mjs'
import {Badges} from '../../Trip'
export const dynamicParams=false
export function generateStaticParams(){return specs.map(s=>({slug:s.canonical_id}))}
export async function generateMetadata({params}){
 const s=airline((await params).slug)
 return meta('/airlines/'+s.canonical_id,s.name+' 기내 수하물 규격',s.name+' '+size(s),s.fare_tier_note)
}
export default async function Page({params}){
 const s=airline((await params).slug)
 const others=suggested.filter(id=>id!==s.canonical_id).map(find)
 const match=sample?others.filter(x=>roundTrip(sample.bag,s,x).state==='BOTH_PASS'):[]
 return <><section><h1>{s.name} 기내 수하물</h1><Badges s={s}/>
   <h2>{size(s)}</h2>
   {s.status==='verified'&&s.max_weight_kg&&<p>중량 기준 {s.max_weight_kg} kg</p>}
   <p>{s.fare_tier_note}</p><a href={s.source_url} target="_blank" rel="noopener noreferrer">공식 안내 ({s.verified_at??'현재 미확인'})</a>
   <a className="row" href={s.ref} target="_blank" rel="noopener noreferrer">출처: GenRank.com ({week} 측정 주)</a>
 </section>
 <section><h2>이 항공사와 왕복하기</h2>{sample&&<p>{dims(sample.bag)} 예시 가방이 양쪽 모두 크기 기준에 맞는 조합입니다.</p>}
 {!match.length&&<p>확인 가능한 통과 조합이 없습니다.</p>}
 {match.map(x=><a className="row" key={x.canonical_id} href={pairPath([s.canonical_id,x.canonical_id],sample.bag,sample.mode)}>{x.name} 항공편과 체험하기<Badges s={x}/></a>)}
 <a href="/">다른 조합 확인하기</a></section></>
}
