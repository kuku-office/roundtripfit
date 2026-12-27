import { ImageResponse } from 'next/og'
import { readFileSync } from 'node:fs'
import {week,trip,find,questions,story,main,sample} from '../../lib/catalog'
import {roundTrip} from '../../engine/index.mjs'
import {brand,size,percent,dims} from '../../lib/format.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const font=readFileSync(process.cwd()+'/node_modules/pretendard/dist/public/static/alternative/Pretendard-Bold.ttf')
function info(raw){
  if(!raw?.startsWith('/')||raw.startsWith('//')||raw.length>400)return
  const u=new URL(raw,'http://localhost')
  const [,page,a,b]=u.pathname.split('/')
  if(page==='pair'&&find(a)&&find(b)){
    const t=trip([a,b],Object.fromEntries(u.searchParams))
    const paid=[find(a),find(b)].filter(s=>s.base_fare_carryon_included===false).map(s=>s.name)
    return [t.title,t.common,[t.detail,paid.length?paid.join(', ')+' 기본 운임 선반 가방 별도 구매':''].filter(Boolean).join(' / '),t]
  }
  if(page==='airlines'&&find(a))return [find(a).name,'기내 수하물 기준',size(find(a))]
  if(page==='question'){
    const q=questions.find(q=>q.slug===a)
    if(q)return [q.text,'추천 조합별 충돌 기록',story(q)]
  }
  if(page==='week'&&a===week)return [week+' 측정 주','항공사 추천 기록',story(main)]
  if(page==='battery')return ['보조배터리 기내 반입','내 배터리는 몇 Wh일까?','표기 용량과 정격 전압으로 확인하세요.']
  if(!page&&sample){
    const measured=main.scenarios.find(s=>s.bag_cm.join()===sample.bag.join())
    const detail=dims(sample.bag)+' 기준, 같은 답변에서 한쪽만 초과한 비율 '+percent(measured.same_response_pairs)
    return ['내 가방, 왕복할 수 있을까?',trip(sample.ids).title,detail,sample]
  }
}
function MiniFrame({journey}){
  const carriers=journey.ids.map(find)
  const {common,outbound,inbound}=roundTrip(journey.bag,...carriers,journey.mode)
  if(!common?.max_dims_cm)return null
  const [height,width]=common.max_dims_cm
  const outer=carriers.map(s=>s.max_dims_cm??common.max_dims_cm)
  const maxH=Math.max(...outer.map(d=>d[0])),maxW=Math.max(...outer.map(d=>d[1]))
  const failed=[outbound,inbound].filter(leg=>leg.pass===false)
  const over=i=>failed.some(leg=>leg.excess_cm?.[i]>0)
  const red='#ff756c'
  const h=height*4.1,w=width*4.1
  return <div style={{display:'flex',position:'relative',width:284,height:320,alignItems:'center',justifyContent:'center'}}>
    <div style={{display:'flex',border:'8px solid #dbe9e6',borderRadius:15,width:maxW*4.1+52,height:maxH*4.1+52,alignItems:'center',justifyContent:'center'}}>
      <div style={{display:'flex',width:w,height:h,background:'#185b50',border:'6px solid #72dfb3',borderRadius:6,
        borderTopColor:over(0)?red:'#72dfb3',borderRightColor:over(1)?red:'#72dfb3',
        borderBottomColor:over(2)||failed.some(leg=>leg.sum_exceeded)?red:'#72dfb3',
        flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
        <div style={{display:'flex',width:44,height:21,border:'6px solid #ffb274',borderRadius:6,marginBottom:-5}}/>
        <div style={{display:'flex',width:94,height:124,borderRadius:14,background:'#ffb274',alignItems:'center',justifyContent:'space-around',padding:'0 13px'}}>
          {[0,1,2,3].map(i=><div key={i} style={{display:'flex',background:'#ac571f',width:5,height:90,borderRadius:3}}/>)}
        </div>
        <div style={{display:'flex',width:68,justifyContent:'space-between'}}>
          {[0,1].map(i=><div key={i} style={{display:'flex',width:13,height:9,background:'#ffb274',borderRadius:3}}/>)}
        </div>
      </div>
    </div>
    {failed.length>0&&<div style={{display:'flex',position:'absolute',right:0,bottom:2,background:red,color:'#142f30',padding:'7px 16px',fontSize:25,borderRadius:8}}>규격 초과</div>}
  </div>
}

export function GET(req){
  const lines=info(new URL(req.url).searchParams.get('path'))
  if(!lines)return new Response('기록 없음',{status:404})
  return new ImageResponse(<div style={{display:'flex',flexDirection:'column',justifyContent:'space-between',width:'100%',height:'100%',background:'#142f30',color:'white',padding:64,fontFamily:'Pretendard',fontWeight:700}}>
    <div style={{display:'flex',justifyContent:'space-between',fontSize:33,color:'#ffb274'}}><span>{brand}</span><span>{week} 측정 주</span></div>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
      <div style={{display:'flex',flexDirection:'column',width:lines[3]?760:1072}}>
        <div style={{fontSize:lines[0].length>22?48:62}}>{lines[0]}</div>
        <div style={{fontSize:lines[3]?36:42,color:'#ffb274',marginTop:22}}>{lines[1]}</div>
        <div style={{display:'flex',flexWrap:'wrap',fontSize:lines[2].length>75?26:30,marginTop:18}}>
          {lines[2].split(/(?<=,|\/) /).map((phrase,i)=><span key={i} style={{marginRight:8}}>{phrase}</span>)}
        </div>
      </div>
      {lines[3]&&<MiniFrame journey={lines[3]}/>}
    </div>
    <div style={{fontSize:26}}>출처: GenRank.com</div>
  </div>,{width:1200,height:630,fonts:[{name:'Pretendard',data:font,weight:700}]})
}
