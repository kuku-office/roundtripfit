import {week,meta,main,story} from '../../../lib/catalog'
import {Directory,Stats} from '../../Records'
export const dynamicParams=false
export function generateStaticParams(){return [{week}]}
export const metadata=meta('/week/'+week,week+' 항공사 추천 기록',story(main))
export default function Page(){return <><h1>{week} 측정 주</h1><Directory/><Stats/></>}
