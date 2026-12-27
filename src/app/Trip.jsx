'use client'
import {useState,useRef,useEffect} from 'react'
import {roundTrip,alternatives} from '../engine/index.mjs'
import {dims,size,pairPath,parseBag,verdict} from '../lib/format.mjs'
import Frame from './Frame'

export function Badges({s}){
  return <>
    {s.status==='unverified'&&<span className="warn">규격 미확인</span>}
    {s.max_weight_kg==null&&<span className="warn">중량 미확인</span>}
    {s.base_fare_carryon_included===false&&<span className="warn">기본 운임 선반 가방 별도 구매</span>}
  </>
}
function tone(ctx,pass){
  if(!ctx || ctx.state!=='running')return
  const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  const duration=pass ? .15:.18
  osc.type=pass?'sine':'triangle'
  osc.frequency.setValueAtTime(pass?880:160,t)
  if(!pass)osc.frequency.exponentialRampToValueAtTime(110,t+duration)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.linearRampToValueAtTime(pass ? .045:.15,t+.006)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start();osc.stop(t+duration+.01)
}

export default function Trip({insight,initial,specs,suggested,source,week}){
  const [ids,setIds]=useState(initial.ids),[values,setValues]=useState(initial.bag.map(String))
  const [mode,setMode]=useState(initial.mode),[phase,setPhase]=useState('idle')
  const [leg,setLeg]=useState(0),[lift,setLift]=useState(0),[done,setDone]=useState(false)
  const [notice,setNotice]=useState(initial.invalid?'잘못된 공유 값 대신 예시를 표시합니다.':'')
  const timers=useRef([]),drag=useRef(null),audio=useRef(null),link=useRef(null)
  const get=id=>specs.find(s=>s.canonical_id===id)
  const airlines=ids.map(get), active=airlines[leg]
  const bag=parseBag(values.join('x'))
  const result=roundTrip(bag??initial.bag,...airlines,mode)
  const legs=[result.outbound,result.inbound],current=legs[leg]
  const path=bag?pairPath(ids,bag,mode):''
  const choices=bag?alternatives(bag,suggested.map(get),mode).map(r=>get(r.canonical_id)):[]
  const running=phase!=='idle'&&!done
  function stop(){
    timers.current.forEach(clearTimeout);timers.current=[]
    drag.current=null;setLift(0);setDone(false);setPhase('idle');setLeg(0);setNotice('')
  }
  useEffect(()=>()=>{timers.current.forEach(clearTimeout);audio.current?.close().catch(()=>{})},[])
  function play(release=0){
    if(!bag||!result.common)return
    stop();setLift(release)
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    try{
      const Audio=window.AudioContext||window.webkitAudioContext
      if(Audio){audio.current??=new Audio();audio.current.resume().catch(()=>{})}
    }catch{}
    function later(ms,fn){timers.current.push(setTimeout(fn,reduced?ms/3:ms))}
    function run(i){
      setLeg(i);setPhase('push')
      later(480,()=>{
        const pass=legs[i].pass
        setPhase(pass?'fit':'hit')
        if(pass||!reduced)tone(audio.current,pass)
        if(!pass && !reduced && typeof navigator.vibrate==='function')navigator.vibrate(65)
        if(i===1)setDone(true)
        else later(950,()=>{setLift(0);setPhase('change');setLeg(1);later(420,()=>run(1))})
      })
    }
    run(0)
  }
  function start(e){
    if(!bag||!result.common||running||!e.isPrimary)return
    stop();e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientY
  }
  function move(e){
    if(drag.current!=null)setLift(Math.min(68,Math.max(0,drag.current-e.clientY)))
  }
  function end(e){
    if(drag.current===null)return
    const travel=drag.current-e.clientY
    drag.current=null;setLift(0)
    if(travel>22||Math.abs(travel)<6)play(lift)
  }
  async function copy(){
    const url=new URL(path,window.location.origin).href
    try{await navigator.clipboard.writeText(url);setNotice('링크를 복사했어요. 카카오톡에 붙여 넣으세요.')}
    catch{link.current.value=url;link.current.hidden=false;link.current.select();setNotice('주소를 길게 눌러 복사하세요.')}
  }
  function update(fn){stop();if(link.current)link.current.hidden=true;fn()}
  return <div className="trip">
    <div className="hero" id="experience">
      <h1>내 가방, 왕복할 수 있을까?</h1>
      {insight&&<p className="insight">GenRank 저비용 항공사 추천에서 {insight.bag} cm 가방은<br/>같은 답변에 나온 조합의 <strong>{insight.rate}</strong>에서 한쪽만 걸려요.</p>}
      <div className="flights">
        {airlines.map((s,i)=><label key={i} className={leg===i?'active':''}>
          {i?'오는 편':'가는 편'}
          <select name={'flight'+i} value={ids[i]} onChange={e=>update(()=>setIds(ids.map((v,j)=>i===j?e.target.value:v)))}>
            {specs.map(item=><option key={item.canonical_id} value={item.canonical_id}>{item.name}</option>)}
          </select>
          <Badges s={s}/>
        </label>)}
        <button className="swap" aria-label="가는 편과 오는 편 맞바꾸기" onClick={()=>update(()=>setIds([...ids].reverse()))}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 8h17l-5-5M21 16H4l5 5"/></svg>
        </button>
      </div>
      <div className="stage">
        {bag&&result.common?<Frame spec={active} result={current} common={result.common} phase={phase} lift={lift} start={start} move={move} end={end} cancel={()=>{drag.current=null;setLift(0)}}/>:
          <p className="empty">{bag?'선택한 항공사의 최신 규격이 미확인 상태입니다. 항공사를 변경하세요.':'아래에서 가방 치수를 확인하세요.'}</p>}
        <div className={'readout '+(phase==='hit'?'fail':'')} aria-live="polite">
          <strong>{leg?'오는 편':'가는 편'} {active.name}</strong>
          <span>{phase==='hit'||phase==='fit'?verdict(current):size(active)}</span>
        </div>
      </div>
      {bag&&result.common&&<p className="hint">{active.max_dims_cm?'초록 영역은 두 항공사의 공통 규격입니다.':'세 변의 합만 확인하는 항공사입니다.'}</p>}
      <button className="primary" disabled={!bag||!result.common} onClick={running?stop:()=>play()}>
        {running?'체험 멈추기':done?'다시 체험하기':'가방을 위로 밀거나 여기를 누르세요'}
      </button>
      {bag&&<a href="#measure" className="edit">내 가방 {dims(bag)} 수정</a>}
      {done&&<div className="result" role="status">{airlines.map((s,i)=><p key={i}>{s.name} <b>{verdict(legs[i])}</b></p>)}<a href="#share">공통 규격 공유하기</a></div>}
    </div>
    <div className="tools">
      <section id="measure"><h2>내 가방으로 추천 뒤집기</h2>
        <p>바퀴와 손잡이를 포함한 바깥 치수를 입력하세요.</p>
        <div className="fields">{['높이','폭','두께'].map((x,i)=><label key={x}>{x} (cm)
          <input name={'axis'+i} autoComplete="off" inputMode="decimal" value={values[i]} aria-invalid={!bag} aria-describedby={!bag?'input-error':undefined} onChange={e=>update(()=>setValues(values.map((v,j)=>i===j?e.target.value:v)))}/>
        </label>)}</div>
        {!bag&&<p id="input-error" role="alert">각 변에 0보다 크고 300 이하인 숫자를 소수 둘째 자리까지 입력하세요.</p>}
        <label className="rotate"><input type="checkbox" checked={mode==='rotate'} onChange={e=>update(()=>setMode(e.target.checked?'rotate':'fixed'))}/> {mode==='rotate'?'회전 허용 (긴 변부터 정렬)':'고정 방향 (입력 순서 유지)'}</label>
        {bag&&<><p>기본 운임에 선반 가방을 포함하는 추천사 중 아래 항공사끼리는 어느 쪽으로 조합해도 크기가 맞습니다.</p>
          <div className="options">{choices.map(s=><a key={s.canonical_id} href={'/airlines/'+s.canonical_id}>{s.name}<Badges s={s}/></a>)}</div>
          {choices.length<2?<p>서로 다른 두 항공사 조합이 없습니다.</p>:<a href={pairPath(choices.slice(0,2).map(s=>s.canonical_id),bag,mode)}>통과하는 조합으로 체험하기</a>}</>}
        <a href="#experience">선택한 항공사로 다시 체험하기</a>
        <a href={source} target="_blank" rel="noopener noreferrer">출처: GenRank.com ({week} 측정 주)</a>
      </section>
      <section id="share"><h2>왕복 공통 규격</h2>
        <p>{airlines.map(s=>s.name).join(' / ')}</p>
        {bag&&result.common?<><strong className="common">{size(result.common)}</strong>
          {result.common.conservative&&<p>각 변과 합을 함께 적용한 보수적인 기준입니다.</p>}
          <p>내 가방 {dims(bag)} ({mode==='fixed'?'고정':'회전 허용'})</p>
          <button className="copy" onClick={copy}>카카오톡에 보낼 링크 복사</button>
          <input hidden readOnly name="share-url" aria-label="공유 주소" ref={link}/></>:<p>치수와 항공사를 다시 확인하세요.</p>}
        <p role="status">{notice}</p>
        {airlines.map((s,i)=><div className="source" key={i}><a href={'/airlines/'+s.canonical_id}>{s.name} 규격</a><Badges s={s}/>
          <p>{size(s)}{s.status==='verified'&&s.max_weight_kg?' / '+s.max_weight_kg+' kg':''}</p>
          <p>{s.fare_tier_note}</p><a href={s.source_url} target="_blank" rel="noopener noreferrer">항공사 원문 ({s.verified_at??'현재 규격 미확인'})</a>
        </div>)}
      </section>
    </div>
  </div>
}
