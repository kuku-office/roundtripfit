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

export default function Trip({initial,specs,suggested,source,week,insight,modelText}){
  const [ids,setIds]=useState(initial.ids),[values,setValues]=useState(initial.bag.map(String))
  const [mode,setMode]=useState(initial.mode),[phase,setPhase]=useState('idle')
  const [leg,setLeg]=useState(0),[lift,setLift]=useState(0),[done,setDone]=useState(false)
  const [sheet,setSheet]=useState(null) // null | 'flights' | 'bag' | 'share'
  const [savedTrip,setSavedTrip]=useState(null)
  const [notice,setNotice]=useState(initial.invalid?'잘못된 공유 값 대신 예시를 표시합니다.':'')
  const [saving,setSaving]=useState(false)
  const timers=useRef([]),drag=useRef(null),audio=useRef(null),link=useRef(null)
  const get=id=>specs.find(s=>s.canonical_id===id)
  const airlines=ids.map(get), active=airlines[leg]
  const bag=parseBag(values.join('x'))
  const friendBag=initial.friend??null
  const result=roundTrip(bag??initial.bag,...airlines,mode)
  const friendResult=friendBag?roundTrip(friendBag,...airlines,mode):null
  const legs=[result.outbound,result.inbound],current=legs[leg]
  const path=bag?pairPath(ids,bag,mode):''
  const sharePath=bag?path+(path.includes('?')?'&':'?')+'friend='+bag.join('x'):''
  const choices=bag?alternatives(bag,suggested.map(get),mode).map(r=>get(r.canonical_id)):[]
  const quickFix=done&&result.state!=='BOTH_PASS'?choices.find(c=>c&&!ids.includes(c.canonical_id)):null
  const [liveCheck,setLiveCheck]=useState({state:'idle',text:''})
  const running=phase!=='idle'&&!done

  async function checkLiveApi(){
    setLiveCheck({state:'loading',text:'GenRank API v2 최신 측정 주를 확인하는 중… (응답 지연 시 저장 데이터 유지)'})
    try{
      const res=await fetch('/api/live')
      if(!res.ok)throw Error('http')
      const data=await res.json()
      setLiveCheck({state:data.live?'ok':'warn',text:data.message||`${data.week_start} 측정 주 확인 완료`})
    }catch{
      setLiveCheck({state:'error',text:`GenRank API 연결 오류로 최근 저장된 ${week} 측정 주 데이터를 표시합니다.`})
    }
  }

  function applyQuickFix(){
    if(!quickFix)return
    const nextIds=result.inbound.pass?[quickFix.canonical_id,ids[1]]:[ids[0],quickFix.canonical_id]
    update(()=>setIds(nextIds))
    setNotice(`${quickFix.name}(으)로 교체했습니다. 바로 다시 밀어 확인해 보세요.`)
  }

  useEffect(()=>{
    try{
      const raw=localStorage.getItem('roundtripfit.saved.v1')
      if(raw){
        const parsed=JSON.parse(raw)
        if(Array.isArray(parsed?.ids)&&parsed.ids.length===2&&Array.isArray(parsed?.bag)&&parsed.bag.length===3)
          setSavedTrip(parsed)
      }
    }catch{}
  },[])

  function saveMyTrip(){
    if(!bag)return
    const rec={ids,bag,mode,week}
    try{localStorage.setItem('roundtripfit.saved.v1',JSON.stringify(rec));setSavedTrip(rec);setNotice('이 휴대폰에 내 캐리어와 왕복 일정을 담아뒀어요.')}
    catch{setNotice('브라우저 저장 공간을 사용할 수 없습니다.')}
  }
  function loadSavedTrip(){
    if(!savedTrip)return
    update(()=>{setIds(savedTrip.ids);setValues(savedTrip.bag.map(String));setMode(savedTrip.mode||'rotate')})
    setNotice('담아둔 내 여행을 불러왔습니다.')
  }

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
      later(440,()=>{
        const pass=legs[i].pass
        setPhase(pass?'fit':'hit')
        if(pass)tone(audio.current,true)
        else if(!reduced){
          tone(audio.current,false)
          if(typeof navigator.vibrate==='function')navigator.vibrate(65)
        }
        if(i===1)setDone(true)
        else later(960,()=>{setLift(0);setPhase('change');setLeg(1);later(380,()=>run(1))})
      })
    }
    run(0)
  }

  function start(e){
    if(!bag||!result.common||running||!e.isPrimary)return
    stop();e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientY
  }
  function move(e){
    if(drag.current!=null)setLift(Math.min(82,Math.max(0,drag.current-e.clientY)))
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
    const url=new URL(sharePath,window.location.origin).href
    const title=airlines.map(s=>s.name).join(' / ')+' 왕복 기내 수하물'
    const text=`${title}\n공통 기준 ${size(result.common)}\n내 가방 ${dims(bag)} — 가는 편 ${verdict(legs[0])}, 오는 편 ${verdict(legs[1])}\n네 가방도 들어가는지 나란히 비교해 봐!`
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
        setNotice('결과 카드 PNG 이미지를 저장했습니다.')
      }
    }catch(e){
      if(e?.name!=='AbortError')setNotice('이미지 저장에 실패했습니다. 링크 공유를 이용해 주세요.')
    }finally{setSaving(false)}
  }
  async function copyLink(){
    const url=new URL(sharePath,window.location.origin).href
    try{await navigator.clipboard.writeText(url);setNotice('동행 비교 링크를 복사했어요. 카카오톡에 붙여 넣으세요.')}
    catch{link.current.value=url;link.current.hidden=false;link.current.select();setNotice('주소를 길게 눌러 복사하세요.')}
  }
  function update(fn){stop();if(link.current)link.current.hidden=true;fn()}

  return <div className="gateApp">
    <h1 className="srOnly">갈 땐 됐는데요+ 내 가방, 왕복할 수 있을까?</h1>

    {/* Split-flap Airport Departure Board */}
    <header className="board">
      <div className="boardTop">
        <span className="brandTag">갈 땐 됐는데요+</span>
        {insight&&<a className="statPill" href="/question/budget-airlines-offer-value-ko">AI 추천 {insight.rate} 충돌</a>}
      </div>

      <div className="flapRow">
        <button type="button" className={'flap'+(leg===0?' active':'')} onClick={()=>setSheet('flights')}>
          <span className="flapLabel">가는 편</span>
          <strong>{airlines[0].name}</strong>
        </button>
        <button type="button" className="flapSwap" aria-label="가는 편과 오는 편 맞바꾸기" onClick={()=>update(()=>setIds([...ids].reverse()))}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h16l-4-4M20 16H4l4 4"/></svg>
        </button>
        <button type="button" className={'flap'+(leg===1?' active':'')} onClick={()=>setSheet('flights')}>
          <span className="flapLabel">오는 편</span>
          <strong>{airlines[1].name}</strong>
        </button>
      </div>
    </header>

    {/* Full-bleed Interactive Gate Stage */}
    <section className={'gateStage'+(phase==='hit'?' shake':'')} aria-label="기내 수하물 규격 틀 체험">
      {bag&&result.common
        ? <Frame spec={active} result={current} common={result.common} phase={phase} lift={lift} leg={leg} start={start} move={move} end={end} cancel={()=>{drag.current=null;setLift(0)}}/>
        : <div className="emptyStage"><p>{bag?'선택한 항공사의 최신 규격이 미확인 상태입니다. 항공사를 변경하세요.':'가방 치수를 다시 입력해 주세요.'}</p></div>}

      <div className={'gateStatus '+(phase==='hit'?'fail':phase==='fit'?'ok':'')} aria-live="polite">
        <div className="statusMain">
          <strong>{leg?'오는 편':'가는 편'} {active.name}</strong>
          <span>{phase==='hit'||phase==='fit'?verdict(current):size(active)}</span>
        </div>
        {(airlines[leg].base_fare_carryon_included===false||airlines[leg].max_weight_kg==null)&&
          <div className="statusBadges"><Badges s={airlines[leg]}/></div>}
      </div>
    </section>

    {/* Bottom Control Dock */}
    <section className="dock">
      {savedTrip&&(savedTrip.ids.join()!==ids.join()||savedTrip.bag.join()!==(bag?.join()??''))&&<button type="button" className="savedBar" onClick={loadSavedTrip}>
        <span>담아둔 여행: {savedTrip.ids.map(id=>get(id)?.name??id).join(' ⇄ ')} ({savedTrip.bag.join('×')})</span>
        <em>불러오기</em>
      </button>}
      {friendBag&&friendResult&&<div className="friendBar">
        <span>동행 가방 {dims(friendBag)}</span>
        <strong className={friendResult.state==='BOTH_PASS'?'ok':'fail'}>
          {friendResult.state==='BOTH_PASS'?'왕복 통과':'한쪽 이상 초과'}
        </strong>
      </div>}
      <div className="dockInfo">
        <button type="button" className="bagTrigger" onClick={()=>setSheet('bag')}>
          <span>내 가방</span>
          <strong>{bag?dims(bag):'치수 오류'}</strong>
          <em>변경</em>
        </button>
      </div>

      {done
        ? <div className="dockDoneWrap">
            {quickFix&&<button type="button" className="quickFixBtn" onClick={applyQuickFix}>
              {result.inbound.pass?'가는 편':'오는 편'}을 {quickFix.name}(으)로 바꿔 통과 보기
            </button>}
            {done&&bag&&choices.length===0&&<p className="emptyResultNotice" role="status">
              이 가방 크기({dims(bag)})로 왕복 모두 통과하는 AI 추천 항공사가 없습니다. 크기를 줄이거나 위탁 수하물을 확인하세요.
            </p>}
            <div className="dockDone">
              <button type="button" className="primary amber" onClick={()=>setSheet('share')}>결과 카드 공유</button>
              <button type="button" className="secondaryDark" onClick={()=>play()}>다시 밀기</button>
            </div>
          </div>
        : <button type="button" className="primary amber" disabled={!bag||!result.common} onClick={running?stop:()=>play()}>
            {running?'게이트 측정 중…':'가방 밀어 넣기'}
          </button>}

      <div className="lockerBar">
        <button type="button" className="lockerBtn" onClick={saveMyTrip}>
          {savedTrip?'내 여행 다시 저장':'내 폰에 여행 저장'}
        </button>
        <button type="button" className="lockerBtn" onClick={checkLiveApi} disabled={liveCheck.state==='loading'}>
          {liveCheck.state==='loading'?'API 확인 중…':'최신 주 API 확인'}
        </button>
      </div>
      {liveCheck.text&&<p className={'liveNotice '+liveCheck.state} role="status">{liveCheck.text}</p>}

      {notice&&!sheet&&<p className="dockNotice" role="status">{notice}</p>}
    </section>

    {/* Bottom Sheet: Select Airlines */}
    {sheet==='flights'&&<div className="sheetBackdrop" onClick={()=>setSheet(null)}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="왕복 항공사 선택" onClick={e=>e.stopPropagation()}>
        <div className="sheetHead">
          <h2>왕복 항공사 선택</h2>
          <button type="button" className="closeBtn" aria-label="닫기" onClick={()=>setSheet(null)}>닫기</button>
        </div>

        <p className="sheetSub">인기 충돌 조합을 바로 눌러 보거나 항공사를 직접 고르세요.</p>
        <div className="sheetPresets">
          {PAIR_PRESETS.map(p=>{
            const on=ids[0]===p.ids[0]&&ids[1]===p.ids[1]
            return <button type="button" key={p.label} className={'chip'+(on?' on':'')} onClick={()=>{update(()=>setIds(p.ids));setSheet(null)}}>{p.label}</button>
          })}
        </div>

        <div className="sheetSelects">
          {airlines.map((s,i)=><label key={i}>
            <span>{i?'오는 편 항공사':'가는 편 항공사'}</span>
            <select name={'flight'+i} value={ids[i]} onChange={e=>update(()=>setIds(ids.map((v,j)=>i===j?e.target.value:v)))}>
              {specs.map(item=><option key={item.canonical_id} value={item.canonical_id}>{item.name} ({size(item)})</option>)}
            </select>
            <Badges s={s}/>
          </label>)}
        </div>

        {modelText&&<p className="sheetFoot">이번 주 기본 조합은 {modelText} 답변에서 추출했습니다.</p>}
        <button type="button" className="primary" onClick={()=>setSheet(null)}>적용하고 체험하기</button>
      </div>
    </div>}

    {/* Bottom Sheet: My Bag Size & Alternatives */}
    {sheet==='bag'&&<div className="sheetBackdrop" onClick={()=>setSheet(null)}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="내 가방 치수 설정" onClick={e=>e.stopPropagation()}>
        <div className="sheetHead">
          <h2>내 가방 치수</h2>
          <button type="button" className="closeBtn" aria-label="닫기" onClick={()=>setSheet(null)}>닫기</button>
        </div>

        <div className="presets">
          {BAG_PRESETS.map(p=>{
            const on=bag&&p.bag.every((n,idx)=>bag[idx]===n)
            return <button type="button" key={p.label} className={'presetCard'+(on?' on':'')} onClick={()=>update(()=>setValues(p.bag.map(String)))}>
              <span>{p.label}</span>
              <small>{p.bag.join(' × ')} cm</small>
            </button>
          })}
        </div>

        <div className="fields">{['높이','폭','두께'].map((x,i)=><div className="axisBox" key={x}>
          <label htmlFor={'axis'+i}>{x} (cm)</label>
          <div className="stepper">
            <button type="button" className="stepBtn" aria-label={x+' 1cm 줄이기'} onClick={()=>stepAxis(i,-1)}>−</button>
            <input id={'axis'+i} name={'axis'+i} autoComplete="off" inputMode="decimal" value={values[i]} aria-invalid={!bag} onChange={e=>update(()=>setValues(values.map((v,j)=>i===j?e.target.value:v)))}/>
            <button type="button" className="stepBtn" aria-label={x+' 1cm 늘리기'} onClick={()=>stepAxis(i,1)}>+</button>
          </div>
        </div>)}</div>

        {!bag&&<p role="alert">각 변에 0보다 크고 300 이하인 숫자를 입력하세요.</p>}

        <div className="segment" role="group" aria-label="가방 회전 방식">
          <button type="button" className={mode==='rotate'?'on':''} aria-pressed={mode==='rotate'} onClick={()=>update(()=>setMode('rotate'))}>회전 허용</button>
          <button type="button" className={mode==='fixed'?'on':''} aria-pressed={mode==='fixed'} onClick={()=>update(()=>setMode('fixed'))}>고정 방향</button>
        </div>

        {bag&&choices.length>0&&<div className="compatBlock">
          <p className="sheetSub">이 가방으로 왕복 통과하는 AI 추천 항공사</p>
          <div className="options">{choices.map(s=><a key={s.canonical_id} href={'/airlines/'+s.canonical_id}>{s.name}</a>)}</div>
          {choices.length>=2&&<a className="actionLink" href={pairPath(choices.slice(0,2).map(s=>s.canonical_id),bag,mode)}>통과하는 조합으로 바로 체험</a>}
        </div>}

        <button type="button" className="primary" onClick={()=>setSheet(null)}>이 가방으로 체험하기</button>
      </div>
    </div>}

    {/* Bottom Sheet: Boarding Pass Share Card */}
    {sheet==='share'&&<div className="sheetBackdrop" onClick={()=>setSheet(null)}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="왕복 결과 공유" onClick={e=>e.stopPropagation()}>
        <div className="sheetHead">
          <h2>보딩패스 결과 카드</h2>
          <button type="button" className="closeBtn" aria-label="닫기" onClick={()=>setSheet(null)}>닫기</button>
        </div>

        <div className="ticket">
          <div className="ticketRow">
            <div><small>가는 편</small><strong>{airlines[0].name}</strong><em className={legs[0].pass?'ok':'fail'}>{verdict(legs[0])}</em></div>
            <div><small>오는 편</small><strong>{airlines[1].name}</strong><em className={legs[1].pass?'ok':'fail'}>{verdict(legs[1])}</em></div>
          </div>
          <div className="ticketCut"/>
          <div className="ticketCommon">
            <span>왕복 공통 허용 규격</span>
            <strong>{bag&&result.common?size(result.common):'확인 불가'}</strong>
            <small>내 가방 {bag?dims(bag):'-'} ({mode==='fixed'?'고정':'회전 허용'})</small>
          </div>
          {friendBag&&friendResult&&<div className="ticketFriend">
            <div><small>동행 가방 ({dims(friendBag)})</small><strong className={friendResult.state==='BOTH_PASS'?'ok':'fail'}>{friendResult.state==='BOTH_PASS'?'왕복 통과':`${verdict(friendResult.outbound)} / ${verdict(friendResult.inbound)}`}</strong></div>
            <div><small>내 가방 ({bag?dims(bag):'-'})</small><strong className={result.state==='BOTH_PASS'?'ok':'fail'}>{result.state==='BOTH_PASS'?'왕복 통과':`${verdict(legs[0])} / ${verdict(legs[1])}`}</strong></div>
          </div>}
        </div>

        {bag&&result.common&&<div className="shareBtns">
          <button type="button" className="primary" onClick={nativeShare}>카카오톡·친구에게 공유하기</button>
          <div className="passSubActions">
            <button type="button" className="secondary" disabled={saving} onClick={saveCardImage}>{saving?'이미지 준비 중…':'결과 카드 이미지 저장'}</button>
            <button type="button" className="ghost" onClick={saveMyTrip}>내 폰에 담아두기</button>
          </div>
          <button type="button" className="ghost" onClick={copyLink}>링크만 복사</button>
          <input hidden readOnly name="share-url" aria-label="공유 주소" ref={link}/>
        </div>}
        {notice&&<p className="shareNotice" role="status">{notice}</p>}

        <div className="sheetSources">
          {airlines.map((s,i)=><a key={i} href={s.source_url} target="_blank" rel="noopener noreferrer">{s.name} 공식 원문 ({s.verified_at??'미확인'})</a>)}
          <a href={source} target="_blank" rel="noopener noreferrer">출처: GenRank.com ({week})</a>
        </div>
      </div>
    </div>}

  </div>
}
