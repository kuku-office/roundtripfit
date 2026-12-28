import {analyze} from '../engine/pairs.mjs'
import {week as cachedWeek,specs,main} from './catalog'

const API_BASE='https://www.genrank.com/api/v2'
const TIMEOUT_MS=6000

async function getJson(path,apiKey){
  const res=await fetch(API_BASE+path,{
    headers:{'X-API-Key':apiKey,'Accept':'application/json'},
    signal:AbortSignal.timeout(TIMEOUT_MS),
    next:{revalidate:3600}
  })
  if(!res.ok)throw Error(`GenRank API HTTP ${res.status}`)
  return res.json()
}

export async function fetchLiveGenRank(){
  const apiKey=process.env.GENRANK_API_KEY
  const fallbackRatio=main?.scenarios?.[0]?.same_response_pairs?.ratio??null
  const fallbackCount=main?.scenarios?.[0]?.same_response_pairs?.total??0
  if(!apiKey){
    return {
      live:false,
      status:'cached',
      week_start:cachedWeek,
      latest_run_week:cachedWeek,
      needs_refresh:false,
      response_count:6,
      same_pair_total:fallbackCount,
      same_conflict_ratio:fallbackRatio,
      checked_at:new Date().toISOString(),
      message:'서버 API 키 미설정 환경으로 최근 저장된 측정 주 데이터를 표시합니다.'
    }
  }
  try{
    const [runsData,questionData,rankingsData]=await Promise.all([
      getJson('/runs?language=ko',apiKey),
      getJson('/questions/budget-airlines-offer-value-ko/results?language=ko',apiKey),
      getJson('/categories/services-travel-airlines/rankings?language=ko&limit=30',apiKey)
    ])
    const runs=Array.isArray(runsData?.runs)?runsData.runs:Array.isArray(runsData)?runsData:[]
    const latestRunWeek=runs[0]?.week_start??questionData?.week_start??cachedWeek
    const liveWeek=questionData?.week_start??latestRunWeek
    const responses=Array.isArray(questionData?.responses)?questionData.responses:[]
    const liveStats=responses.length&&questionData?.question?.slug
      ? analyze(questionData,specs,[53,38,20],'rotate')
      : null
    const rankedCount=Array.isArray(rankingsData?.rankings)?rankingsData.rankings.length:0
    return {
      live:true,
      status:'ok',
      week_start:liveWeek,
      latest_run_week:latestRunWeek,
      needs_refresh:latestRunWeek!==cachedWeek,
      response_count:responses.length,
      ranked_airlines:rankedCount,
      same_pair_total:liveStats?.same_response_pairs?.evaluated??fallbackCount,
      same_conflict_count:liveStats?.same_response_pairs?.conflicts??null,
      same_conflict_ratio:liveStats?.same_response_pairs?.ratio??fallbackRatio,
      checked_at:new Date().toISOString(),
      message:latestRunWeek!==cachedWeek
        ? `새 측정 주(${latestRunWeek})를 GenRank API에서 실시간 반영했습니다.`
        : `GenRank API v2(${liveWeek} 측정 주) 실시간 응답을 확인했습니다.`
    }
  }catch(err){
    const slow=err?.name==='TimeoutError'||err?.name==='AbortError'
    return {
      live:false,
      status:slow?'slow':'error',
      week_start:cachedWeek,
      latest_run_week:cachedWeek,
      needs_refresh:false,
      response_count:6,
      same_pair_total:fallbackCount,
      same_conflict_ratio:fallbackRatio,
      checked_at:new Date().toISOString(),
      message:slow
        ? `GenRank API 응답이 지연되어 최근 저장된 ${cachedWeek} 측정 주 데이터를 표시합니다.`
        : `GenRank API 일시 오류로 최근 저장된 ${cachedWeek} 측정 주 데이터를 표시합니다.`
    }
  }
}
