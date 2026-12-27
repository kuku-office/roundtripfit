'use client'
import {useState,useRef,useEffect} from 'react'
import {roundTrip,alternatives} from '../engine/index.mjs'
import {dims,size,pairPath,parseBag,verdict} from '../lib/format.mjs'
import Frame from './Frame'

const BAG_PRESETS=[
  {label:'확장 20형',bag:[53,38,20]},
  {label:'와이드 20형',bag:[53,36,22]},
  {label:'국내 표준',bag:[55,40,20]},
  {label:'슬림 18형',bag:[50,36,20]}
]
const PAIR_PRESETS=[
  {label:'스쿠트 ↔ 에어아시아',ids:['scoot','airasia']},
  {label:'제주 ↔ 에어아시아',ids:['jeju','airasia']},
  {label:'에어부산 ↔ HK Express',ids:['busan','hkexpress']}
]

export function Badges({s}){
  return <>
    {s.status==='unverified'&&<span className="badge warn">규격 미확인</span>}
    {s.max_weight_kg==null&&<span className="badge warn">중량 미확인</span>}
    {s.base_fare_carryon_included===false&&<span className="badge warn">기본 운임 별도 구매</span>}
  </>
}

function tone(ctx,ok){
  if(!ctx || ctx.state!=='running')return
  const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  if(ok){
    osc.type='sine'
    osc.frequency.setValueAtTime(880,t)
    gain.gain.setValueAtTime(.045,t)
    gain.gain.exponentialRampToValueAtTime(.0001,t+.15)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t);osc.stop(t+.16)
    return
  }
  osc.type='triangle'
  osc.frequency.setValueAtTime(160,t)
  osc.frequency.exponentialRampToValueAtTime(110,t+.18)
  gain.gain.setValueAtTime(.06,t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.18)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t);osc.stop(t+.19)
}

export default function Trip({initial,specs,suggested,source,week,insight}){
  const [ids,setIds]=useState(initial.ids),[values,setValues]=useState(initial.bag.map(String))
  const [mode,setMode]=useState(initial.mode),[phase,setPhase]=useState('idle')
  const [leg,setLeg]=useState(0),[lift,setLift]=useState(0),[done,setDone]=useState(false)
  const [notice,setNotice]=useState(initial.invalid?'잘못된 공유 값 대신 예시를 표시합니다.':'')
  const [saving,setSaving]=useState(false)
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
      later(460,()=>{
        const pass=legs[i].pass
        setPhase(pass?'fit':'hit')
        if(pass)tone(audio.current,true)
        else if(!reduced){
          tone(audio.current,false)
          if(typeof navigator.vibrate==='function')navigator.vibrate(65)
        }
        if(i===1)setDone(true)
        else later(920,()=>{setLift(0);setPhase('change');setLeg(1);later(400,()=>run(1))})
      })
    }
    run(0)
  }
  function start(e){
    if(!bag||!result.common||running||!e.isPrimary)return
    stop();e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientY
  }
  function move(e){
    if(drag.current!=null)setLift(Math.min(76,Math.max(0,drag.current-e.clientY)))
  }
  function end(e){
    if(drag.current===null)return
    const travel=drag.current-e.clientY
    drag.current=null;setLift(0)
    if(travel>20||Math.abs(travel)<6)play(lift)
  }
  function stepAxis(i,delta){
    const cur=Number(values[i])
    const next=Number.isFinite(cur)?Math.min(300,Math.max(1,Math.round((cur+delta)*10)/10)):20
    update(()=>setValues(values.map((v,j)=>i===j?String(next):v)))
  }
  function sharePayload(){
    const url=new URL(path,window.location.origin).href
    const title=airlines.map(s=>s.name).join(' / ')+' 왕복 기내 수하물'
    const text=`${title}\n공통 기준 ${size(result.common)}\n내 가방 ${dims(bag)} — 가는 편 ${verdict(legs[0])}, 오는 편 ${verdict(legs[1])}`
    return {title,text,url}
  }
  async function nativeShare(){
    if(!bag||!result.common)return
    const data=sharePayload()
    if(typeof navigator.share==='function'){
      try{await navigator.share(data);setNotice('공유 시트를 열었습니다.');return}
      catch(e){if(e?.name==='AbortError')return}
    }
    await copyLink()
  }
  async function saveCardImage(){
    if(!bag||!result.common||saving)return
    setSaving(true);setNotice('')
    try{
      const ogUrl='/og?path='+encodeURIComponent(path)
      const res=await fetch(ogUrl)
      if(!res.ok)throw Error('image')
      const blob=await res.blob()
      const file=new File([blob],`roundtripfit-${ids[0]}-${ids[1]}.png`,{type:'image/png'})
      if(typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file],title:sharePayload().title})
        setNotice('결과 카드 이미지를 공유했습니다.')
      }else{
        const a=document.createElement('a')
        const href=URL.createObjectURL(blob)
        a.href=href;a.download=file.name;document.body.appendChild(a);a.click();a.remove()
        setTimeout(()=>URL.revokeObjectURL(href),1500)
        setNotice('결과 카드 PNG 이미지를 저장했습니다. 카톡방에 바로 올려 보세요.')
      }
    }catch(e){
      if(e?.name!=='AbortError')setNotice('이미지 저장에 실패했습니다. 링크 공유를 이용해 주세요.')
    }finally{setSaving(false)}
  }
  async function copyLink(){
    const url=new URL(path,window.location.origin).href
    try{await navigator.clipboard.writeText(url);setNotice('링크를 복사했어요. 카카오톡에 붙여 넣으세요.')}
    catch{link.current.value=url;link.current.hidden=false;link.current.select();setNotice('주소를 길게 눌러 복사하세요.')}
  }
  function update(fn){stop();if(link.current)link.current.hidden=true;fn()}

  return <div className="trip">
    <div className="hero" id="experience">
      <h1>내 가방, 왕복할 수 있을까?</h1>
      {insight&&<p className="lead">GenRank 저비용 항공사 추천에서 {insight.bag} cm 가방은 같은 답변 조합의 <strong>{insight.rate}</strong>에서 한쪽만 걸려요.</p>}

      <div className="quickPairs" aria-label="인기 왕복 조합">
        {PAIR_PRESETS.map(p=>{
          const activePreset=ids[0]===p.ids[0]&&ids[1]===p.ids[1]
          return <button type="button" key={p.label} className={'chip'+(activePreset?' on':'')} onClick={()=>update(()=>setIds(p.ids))}>{p.label}</button>
        })}
      </div>

      <div className="flightsCard">
        <div className="flights">
          {airlines.map((s,i)=><label key={i} className={'flightSlot'+(leg===i?' active':'')}>
            <span className="slotTag">{i?'오는 편':'가는 편'}</span>
            <select name={'flight'+i} value={ids[i]} onChange={e=>update(()=>setIds(ids.map((v,j)=>i===j?e.target.value:v)))}>
              {specs.map(item=><option key={item.canonical_id} value={item.canonical_id}>{item.name}</option>)}
            </select>
            <Badges s={s}/>
          </label>)}
          <button type="button" className="swap" aria-label="가는 편과 오는 편 맞바꾸기" onClick={()=>update(()=>setIds([...ids].reverse()))}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h16l-4-4M20 16H4l4 4"/></svg>
          </button>
        </div>
      </div>

      <div className="stage">
        {bag&&result.common?<Frame spec={active} result={current} common={result.common} phase={phase} lift={lift} start={start} move={move} end={end} cancel={()=>{drag.current=null;setLift(0)}}/>:
          <p className="empty">{bag?'선택한 항공사의 최신 규격이 미확인 상태입니다. 항공사를 변경하세요.':'아래에서 가방 치수를 확인하세요.'}</p>}
        <div className={'readout '+(phase==='hit'?'fail':phase==='fit'?'ok':'')} aria-live="polite">
          <strong>{leg?'오는 편':'가는 편'} {active.name}</strong>
          <span>{phase==='hit'||phase==='fit'?verdict(current):size(active)}</span>
        </div>
      </div>

      {bag&&result.common&&<p className="hint">{active.max_dims_cm?'초록 점선 영역이 두 항공사의 왕복 공통 허용 규격입니다.':'세 변의 합만 확인하는 항공사입니다.'}</p>}

      <button type="button" className="primary" disabled={!bag||!result.common} onClick={running?stop:()=>play()}>
        {running?'체험 멈추기':done?'다시 체험하기':'캐리어를 밀어 넣거나 여기를 누르세요'}
      </button>

      {bag&&<div className="heroMeta">
        <a href="#measure" className="pillLink">내 가방 {dims(bag)} 수정</a>
        {done&&<a href="#share" className="pillLink accent">결과 공유하기</a>}
      </div>}

      {done&&<div className="result" role="status">
        {airlines.map((s,i)=><div className={'resultRow '+(legs[i].pass?'pass':'fail')} key={i}>
          <span>{i?'오는 편':'가는 편'} {s.name}</span>
          <strong>{verdict(legs[i])}</strong>
        </div>)}
      </div>}
    </div>

    <div className="tools">
      <section className="card" id="measure">
        <h2>내 가방으로 추천 뒤집기</h2>
        <p className="sub">바퀴와 손잡이를 포함한 바깥 치수를 고르거나 조절하세요.</p>

        <div className="presets" aria-label="대표 캐리어 크기">
          {BAG_PRESETS.map(p=>{
            const activeBag=bag&&p.bag.every((n,idx)=>bag[idx]===n)
            return <button type="button" key={p.label} className={'presetCard'+(activeBag?' on':'')} onClick={()=>update(()=>setValues(p.bag.map(String)))}>
              <span>{p.label}</span>
              <small>{p.bag.join(' × ')} cm</small>
            </button>
          })}
        </div>

        <div className="fields">{['높이','폭','두께'].map((x,i)=><div className="axisBox" key={x}>
          <label htmlFor={'axis'+i}>{x} (cm)</label>
          <div className="stepper">
            <button type="button" className="stepBtn" aria-label={x+' 1cm 줄이기'} onClick={()=>stepAxis(i,-1)}>−</button>
            <input id={'axis'+i} name={'axis'+i} autoComplete="off" inputMode="decimal" value={values[i]} aria-invalid={!bag} aria-describedby={!bag?'input-error':undefined} onChange={e=>update(()=>setValues(values.map((v,j)=>i===j?e.target.value:v)))}/>
            <button type="button" className="stepBtn" aria-label={x+' 1cm 늘리기'} onClick={()=>stepAxis(i,1)}>+</button>
          </div>
        </div>)}</div>

        {!bag&&<p id="input-error" role="alert">각 변에 0보다 크고 300 이하인 숫자를 소수 둘째 자리까지 입력하세요.</p>}

        <div className="segment" role="group" aria-label="가방 회전 방식">
          <button type="button" className={mode==='rotate'?'on':''} aria-pressed={mode==='rotate'} onClick={()=>update(()=>setMode('rotate'))}>회전 허용 (긴 변 정렬)</button>
          <button type="button" className={mode==='fixed'?'on':''} aria-pressed={mode==='fixed'} onClick={()=>update(()=>setMode('fixed'))}>고정 방향 (입력 순)</button>
        </div>

        {bag&&<div className="compatBlock">
          <p className="sub">기본 운임에 선반 가방을 포함하는 AI 추천사 중 어느 조합으로 묶어도 통과하는 항공사입니다.</p>
          <div className="options">{choices.map(s=><a key={s.canonical_id} href={'/airlines/'+s.canonical_id}>{s.name}<Badges s={s}/></a>)}</div>
          {choices.length<2?<p className="sub">서로 다른 두 항공사 조합이 없습니다.</p>:<a className="actionLink" href={pairPath(choices.slice(0,2).map(s=>s.canonical_id),bag,mode)}>통과하는 조합으로 바로 체험하기</a>}
        </div>}

        <div className="linkStack">
          <a href="#experience">선택한 항공사로 다시 체험하기</a>
          <a href={source} target="_blank" rel="noopener noreferrer">출처: GenRank.com ({week} 측정 주)</a>
        </div>
      </section>

      <section className="boardingPass" id="share">
        <div className="passTop">
          <span className="passLabel">왕복 공통 허용 규격</span>
          <h2>{airlines.map(s=>s.name).join(' ⇄ ')}</h2>
          {bag&&result.common?<>
            <strong className="common">{size(result.common)}</strong>
            {result.common.conservative&&<p className="sub">각 변과 합을 함께 적용한 보수적인 기준입니다.</p>}
            <p className="sub">내 가방 {dims(bag)} ({mode==='fixed'?'고정 방향':'회전 허용'})</p>
          </>:<p className="sub">치수와 항공사를 다시 확인하세요.</p>}
        </div>

        {bag&&result.common&&<div className="passActions">
          <button type="button" className="primary" onClick={nativeShare}>카카오톡·친구에게 공유하기</button>
          <div className="passSubActions">
            <button type="button" className="secondary" disabled={saving} onClick={saveCardImage}>{saving?'이미지 준비 중':'결과 카드 이미지 저장'}</button>
            <button type="button" className="ghost" onClick={copyLink}>링크만 복사</button>
          </div>
          <input hidden readOnly name="share-url" aria-label="공유 주소" ref={link}/>
        </div>}
        {notice&&<p className="shareNotice" role="status">{notice}</p>}

        <div className="sourceList">
          {airlines.map((s,i)=><div className="source" key={i}>
            <div className="sourceHead">
              <a href={'/airlines/'+s.canonical_id}>{s.name} 규격 상세</a>
              <Badges s={s}/>
            </div>
            <p>{size(s)}{s.status==='verified'&&s.max_weight_kg?' / 최대 '+s.max_weight_kg+' kg':''}</p>
            <p>{s.fare_tier_note}</p>
            <a href={s.source_url} target="_blank" rel="noopener noreferrer">항공사 공식 원문 ({s.verified_at??'현재 규격 미확인'})</a>
          </div>)}
        </div>
      </section>
    </div>
  </div>
}
