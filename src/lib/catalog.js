import fs from 'node:fs'
import {notFound} from 'next/navigation'
import {roundTrip} from '../engine/index.mjs'
import {brand,gen,size,dims,pairPath,parseBag,percent,verdict} from './format.mjs'

const read=path=>JSON.parse(fs.readFileSync(process.cwd()+'/'+path,'utf8').replace(/^\uFEFF/,''))
const raw=read('data/airlines_specs.json')
const snapshot=read('data/snapshot.json')
export const week=snapshot.week_start
const report=read('data/conflicts_'+week+'.json')
if(report.week_start!==week)throw Error('스냅샷 측정 주 불일치')
export const models=snapshot.models
export const questions=report.questions
export const main=questions.find(q=>q.slug===snapshot.budget_question_slug)
export const specs=raw.map(s=>{
  const refInfo=snapshot.airline_refs[s.canonical_id]
  return {...s,ref:refInfo?.slug?gen+'/e/'+encodeURIComponent(refInfo.slug):gen+'/c/services-travel-airlines',rank:refInfo?.rank??null}
})
export const find=id=>specs.find(s=>s.canonical_id===id)
export const airline=id=>find(id)??notFound()
export const question=slug=>questions.find(q=>q.slug===slug)??notFound()
export const rootSource=gen+'/q/'+snapshot.budget_question_slug
export const suggested=[...new Set(main?.scenarios[0]?.groups.flatMap(g=>g.ids)??[])]
  .sort((a,b)=>(find(a)?.rank??Infinity)-(find(b)?.rank??Infinity))

// Orient the first measured conflict so the cabin bag fits on departure.
export function example(q=main) {
  for(const s of q?.scenarios??[])for(const cohort of [s.same_response_pairs,s.cross_model_only]){
    const pairs=cohort.pairs.filter(p=>p.state?.includes('ONLY_FAIL')&&p.ids.every(id=>find(id)?.status==='verified'))
    const p=pairs.find(x=>!x.fare_exceptions?.length)??pairs[0]
    if(p){
      const ids=p.state==='OUT_ONLY_FAIL'?[...p.ids].reverse():p.ids
      if(roundTrip(s.bag_cm,...ids.map(find),s.mode).state!=='BACK_ONLY_FAIL')throw Error('규격 변경 후 통계를 다시 생성하세요.')
      return {ids,bag:s.bag_cm,mode:s.mode,model:p.evidence[0].map(id=>models[id]??id),same:cohort===s.same_response_pairs}
    }
  }
  return null
}
export const sample=example()
export function trip(ids,query={}) {
  const [a,b]=ids.map(airline)
  const parsed=parseBag(query.bag)
  const bag=parsed??sample?.bag??main?.scenarios[0]?.bag_cm
  if(!bag)notFound()
  const mode=query.mode==='fixed'?'fixed':'rotate'
  const invalid=(query.bag!=null&&!parsed)||(query.mode!=null&&!['fixed','rotate'].includes(query.mode))
  const result=roundTrip(bag,a,b,mode)
  return {ids,bag,mode,invalid,title:a.name+' / '+b.name,
    detail:dims(bag)+' 가방, 가는 편 '+verdict(result.outbound)+', 오는 편 '+verdict(result.inbound),
    common:'공통 기준 '+size(result.common),path:pairPath(ids,parsed||query.mode?bag:null,mode)}
}
export const products=snapshot.battery_products
export const batterySource=gen+'/q/'+snapshot.battery_question_slug
const rawSite=process.env.SITE_URL||(process.env.VERCEL_PROJECT_PRODUCTION_URL?'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL:process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:'http://localhost:3000')
export const site=new URL(rawSite)
export function meta(path,title,description,subtitle='') {
  const canonical=new URL(path,site).href
  const og=new URL('/og',site)
  og.search=new URLSearchParams({path}).toString()
  return {title:title+' | '+brand,description:[description,subtitle,week+' 측정 주'].filter(Boolean).join('. '),
    alternates:{canonical},openGraph:{title,description,url:canonical,locale:'ko_KR',images:[{url:og.href,width:1200,height:630,alt:title}]}}
}
export function story(q){
  const s=q?.scenarios[0]
  return s?dims(s.bag_cm)+' 가방이 동일 답변 조합 중 '+percent(s.same_response_pairs)+'에서 한쪽만 초과합니다.':'집계할 조합이 없습니다.'
}
