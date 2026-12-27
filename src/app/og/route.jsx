import { ImageResponse } from 'next/og'
import { readFileSync } from 'node:fs'
import {roundTrip} from '../../engine/index.mjs'
import {week,trip,find,questions,story,main,sample} from '../../lib/catalog'
import {brand,size,dims} from '../../lib/format.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const font=readFileSync(process.cwd()+'/node_modules/pretendard/dist/public/static/alternative/Pretendard-Bold.ttf')

function visual(t){
  const [a,b]=t.ids.map(find)
  const res=roundTrip(t.bag,a,b,t.mode)
  if(!res.common?.max_dims_cm)return null
  const fail=res.outbound.pass===false?res.outbound:res.inbound.pass===false?res.inbound:null
  const ex=fail?.excess_cm??[0,0,0]
  return {
    fail:Boolean(fail),
    h:ex[0]>0,w:ex[1]>0,d:ex[2]>0
  }
}

function info(raw){
  if(!raw?.startsWith('/')||raw.startsWith('//')||raw.length>400)return
  const u=new URL(raw,'http://localhost')
  const [,page,a,b]=u.pathname.split('/')
  if(page==='pair'&&find(a)&&find(b)){
    const t=trip([a,b],Object.fromEntries(u.searchParams))
    const paid=[find(a),find(b)].filter(s=>s.base_fare_carryon_included===false).map(s=>s.name)
    return {
      title:t.title,
      sub:t.common,
      body:[t.detail,paid.length?paid.join(', ')+' 기본 운임 별도 구매':''].filter(Boolean).join(' / '),
      art:visual(t)
    }
  }
  if(page==='airlines'&&find(a))return {title:find(a).name,sub:'기내 수하물 기준',body:size(find(a)),art:null}
  if(page==='question'){
    const q=questions.find(q=>q.slug===a)
    if(q)return {title:q.text,sub:'추천 조합별 충돌 기록',body:story(q),art:null}
  }
  if(page==='week'&&a===week)return {title:week+' 측정 주',sub:'항공사 추천 기록',body:story(main),art:null}
  if(page==='battery')return {title:'보조배터리 기내 반입',sub:'내 배터리는 몇 Wh일까?',body:'표기 용량과 정격 전압으로 확인하세요.',art:null}
  if(!page&&sample){
    const t=trip(sample.ids)
    return {title:'내 가방, 왕복할 수 있을까?',sub:t.title,body:story(main),art:visual(t)}
  }
}

export function GET(req){
  const data=info(new URL(req.url).searchParams.get('path'))
  if(!data)return new Response('기록 없음',{status:404})
  const art=data.art
  return new ImageResponse(<div style={{display:'flex',flexDirection:'column',justifyContent:'space-between',width:'100%',height:'100%',background:'#0f172a',color:'#ffffff',padding:'56px 64px',fontFamily:'Pretendard',fontWeight:700}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:28,color:'#94a3b8'}}>
      <span style={{color:'#f8fafc'}}>{brand}</span>
      <span>{week} 측정 주</span>
    </div>

    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:40}}>
      <div style={{display:'flex',flexDirection:'column',maxWidth:art?730:1040}}>
        <div style={{fontSize:data.title.length>20?48:60,lineHeight:1.2,color:'#ffffff'}}>{data.title}</div>
        <div style={{fontSize:38,color:'#34d399',marginTop:20}}>{data.sub}</div>
        <div style={{fontSize:28,color:'#cbd5e1',marginTop:16,lineHeight:1.45}}>{data.body}</div>
      </div>

      {art&&<div style={{display:'flex',position:'relative',width:250,height:310,borderRadius:24,border:'6px solid #94a3b8',background:'#1e293b',alignItems:'center',justifyContent:'center'}}>
        <div style={{
          display:'flex',width:186,height:244,borderRadius:14,
          background:'rgba(16,185,129,0.16)',
          borderTop:art.h?'6px solid #f43f5e':'3px dashed #34d399',
          borderRight:art.w?'6px solid #f43f5e':'3px dashed #34d399',
          borderBottom:art.d?'6px solid #f43f5e':'3px dashed #34d399',
          borderLeft:'3px dashed #34d399',
          alignItems:'center',justifyContent:'center'
        }}>
          <div style={{display:'flex',flexDirection:'column',alignItems:'center'}}>
            <div style={{width:54,height:14,border:'5px solid #cbd5e1',borderBottom:'0',borderTopLeftRadius:8,borderTopRightRadius:8}}/>
            <div style={{display:'flex',width:118,height:152,borderRadius:18,background:'#cbd5e1',border:'3px solid #f8fafc',alignItems:'center',justifyContent:'space-around',padding:'0 16px'}}>
              <div style={{width:7,height:106,borderRadius:4,background:'#94a3b8'}}/>
              <div style={{width:7,height:106,borderRadius:4,background:'#94a3b8'}}/>
              <div style={{width:7,height:106,borderRadius:4,background:'#94a3b8'}}/>
              <div style={{width:7,height:106,borderRadius:4,background:'#94a3b8'}}/>
            </div>
            <div style={{display:'flex',width:92,justifyContent:'space-between',marginTop:2}}>
              <div style={{width:14,height:12,borderRadius:4,background:'#0f172a'}}/>
              <div style={{width:14,height:12,borderRadius:4,background:'#0f172a'}}/>
            </div>
          </div>
        </div>
        <div style={{position:'absolute',bottom:-18,right:-10,background:art.fail?'#e11d48':'#059669',color:'#ffffff',fontSize:22,padding:'8px 18px',borderRadius:999}}>
          {art.fail?'규격 초과':'왕복 통과'}
        </div>
      </div>}
    </div>

    <div style={{display:'flex',justifyContent:'space-between',fontSize:24,color:'#94a3b8'}}>
      <span>출처: GenRank.com</span>
      <span>roundtripfit.vercel.app</span>
    </div>
  </div>,{width:1200,height:630,fonts:[{name:'Pretendard',data:font,weight:700}]})
}
