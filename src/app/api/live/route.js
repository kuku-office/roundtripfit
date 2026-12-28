import {NextResponse} from 'next/server'
import {fetchLiveGenRank} from '../../../lib/genrank'

export const revalidate=3600

export async function GET(){
  const data=await fetchLiveGenRank()
  return NextResponse.json(data,{
    status:200,
    headers:{'Cache-Control':'public, s-maxage=3600, stale-while-revalidate=86400'}
  })
}
