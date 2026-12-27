import {meta,products,batterySource,week} from '../../lib/catalog'
import {gen} from '../../lib/format.mjs'
import Calculator from './Calculator'
export const metadata=meta('/battery','보조배터리 기내 반입 확인','추천 제품의 용량과 전압으로 Wh를 계산하고 반입 조건을 확인하세요.')
export default function Page(){return <><Calculator products={products}/><section>
 <a href={batterySource} target="_blank" rel="noopener noreferrer">출처: GenRank.com ({week} 측정 주)</a>
 <a className="row" href={gen+'/c/products-electronics-power'} target="_blank" rel="noopener noreferrer">충전기 및 보조배터리 순위 원문</a>
 <a href="/">가방 체험으로 돌아가기</a></section></>}
