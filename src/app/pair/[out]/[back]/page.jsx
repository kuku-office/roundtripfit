import {meta,trip} from '../../../../lib/catalog'
import {Experience} from '../../../Records'
export const dynamic='force-dynamic'
async function read({params,searchParams}){
  const {out,back}=await params
  return trip([out,back],await searchParams)
}
export async function generateMetadata(props){
  const t=await read(props)
  return meta(t.path,t.title,t.detail,t.common)
}
export default async function Pair(props){return <Experience initial={await read(props)}/>}
