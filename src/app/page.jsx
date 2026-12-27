import {sample,trip,meta,story,main} from '../lib/catalog'
import {Experience} from './Records'
export const metadata=meta('/','내 가방, 왕복할 수 있을까?',story(main))
export default function Home(){
  const measured=main?.scenarios.find(s=>s.bag_cm.join()===sample?.bag.join())
  const ratio=measured?.same_response_pairs.ratio
  const insight=ratio==null?null:{
    bag:measured.bag_cm.join('×'),
    rate:new Intl.NumberFormat('ko-KR',{style:'percent',maximumFractionDigits:1}).format(ratio)
  }
  return <Experience initial={sample?trip(sample.ids):null} insight={insight}/>
}
