'use client'
import {useEffect,useRef,useState} from 'react'
import {size} from '../lib/format.mjs'

export default function CameraGate({airlines,common,onClose}){
  const videoRef=useRef(null),canvasRef=useRef(null),streamRef=useRef(null)
  const [leg,setLeg]=useState(0)
  const [err,setErr]=useState('')
  const [ready,setReady]=useState(false)
  const [flash,setFlash]=useState(false)
  const [shotUrl,setShotUrl]=useState(null)
  const [shotBlob,setShotBlob]=useState(null)
  const [status,setStatus]=useState('')
  const active=airlines[leg]
  const [H,W]=active.max_dims_cm??[55,40,20]
  const [ch,cw]=common?.max_dims_cm??[H,W]
  const ratioW=Math.min(1,cw/W),ratioH=Math.min(1,ch/H)

  useEffect(()=>{
    let cancelled=false
    async function boot(){
      if(!navigator.mediaDevices?.getUserMedia){
        setErr('이 브라우저는 카메라 게이트 뷰를 지원하지 않습니다. 3D 게이트 체험을 이용해 주세요.')
        return
      }
      try{
        const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
        if(cancelled){s.getTracks().forEach(t=>t.stop());return}
        streamRef.current=s
        if(videoRef.current){videoRef.current.srcObject=s;await videoRef.current.play().catch(()=>{})}
        setReady(true)
      }catch{
        setErr('카메라 권한이 거부되었거나 사용 가능한 카메라가 없습니다. 설정에서 허용하거나 3D 게이트 체험을 이용해 주세요.')
      }
    }
    boot()
    return ()=>{cancelled=true;streamRef.current?.getTracks().forEach(t=>t.stop())}
  },[])

  useEffect(()=>()=>{if(shotUrl)URL.revokeObjectURL(shotUrl)},[shotUrl])

  function snapPhoto(){
    const v=videoRef.current,c=canvasRef.current
    if(!v||!c||!ready)return
    setFlash(true);setTimeout(()=>setFlash(false),140)
    const w=v.videoWidth||720,h=v.videoHeight||1280
    c.width=w;c.height=h
    const ctx=c.getContext('2d')
    ctx.drawImage(v,0,0,w,h)
    const fw=w*.62,fh=fw*(H/W),fx=(w-fw)/2,fy=(h-fh)/2
    ctx.strokeStyle='#f8fafc';ctx.lineWidth=Math.max(4,w*.008);ctx.strokeRect(fx,fy,fw,fh)
    const cwPx=fw*ratioW,chPx=fh*ratioH,cx=(w-cwPx)/2,cy=fy+(fh-chPx)
    ctx.fillStyle='rgba(16,185,129,0.18)';ctx.fillRect(cx,cy,cwPx,chPx)
    ctx.strokeStyle='#34d399';ctx.setLineDash([10,6]);ctx.lineWidth=Math.max(3,w*.006);ctx.strokeRect(cx,cy,cwPx,chPx)
    ctx.setLineDash([])
    ctx.fillStyle='rgba(9,13,22,0.84)';ctx.fillRect(0,0,w,Math.max(92,h*.11))
    ctx.fillStyle='#fbbf24';ctx.font=`700 ${Math.round(w*.038)}px Pretendard, sans-serif`
    ctx.fillText(`갈 땐 됐는데요+  ${airlines[0].name} ⇄ ${airlines[1].name}`,24,Math.round(w*.06))
    ctx.fillStyle='#f8fafc';ctx.font=`600 ${Math.round(w*.03)}px Pretendard, sans-serif`
    ctx.fillText(`현재 틀: ${active.name} (${size(active)}) · 공통 ${size(common)}`,24,Math.round(w*.108))
    c.toBlob(blob=>{
      if(!blob)return
      if(shotUrl)URL.revokeObjectURL(shotUrl)
      setShotBlob(blob)
      setShotUrl(URL.createObjectURL(blob))
      setStatus('')
    },'image/png')
  }

  async function shareOrSave(){
    if(!shotBlob)return
    const file=new File([shotBlob],'roundtripfit-camera.png',{type:'image/png'})
    if(typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],title:'갈 땐 됐는데요+ 실물 카메라 비교'});setStatus('사진을 공유했습니다.');return}
      catch(e){if(e?.name==='AbortError')return}
    }
    const a=document.createElement('a'),href=URL.createObjectURL(shotBlob)
    a.href=href;a.download=file.name;document.body.appendChild(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(href),1500)
    setStatus('사진을 저장했습니다.')
  }

  function retake(){
    if(shotUrl)URL.revokeObjectURL(shotUrl)
    setShotUrl(null);setShotBlob(null);setStatus('')
  }

  return <div className="camOverlay" role="dialog" aria-modal="true" aria-label="카메라 실물 규격 비교">
    <div className="camTop">
      <strong>실물 카메라 게이트 뷰</strong>
      <button type="button" className="closeBtnDark" onClick={onClose}>닫기</button>
    </div>

    <div className="camView">
      {err
        ? <div className="camError"><p>{err}</p><button type="button" className="primary amber" onClick={onClose}>3D 게이트로 돌아가기</button></div>
        : <>
            <video ref={videoRef} playsInline muted autoPlay className="camVideo" hidden={Boolean(shotUrl)}/>
            {shotUrl&&<img src={shotUrl} alt="촬영된 실물 캐리어 규격 비교 사진" className="camPreview"/>}
            {!shotUrl&&<div className="camFrameWrap" aria-hidden="true">
              <div className="camOuterFrame" style={{aspectRatio:`${W} / ${H}`}}>
                <span className="camFrameTag">{active.name} ({H}×{W} cm)</span>
                <div className="camCommonFrame" style={{width:`${ratioW*100}%`,height:`${ratioH*100}%`}}>
                  <span>공통 {ch}×{cw} cm</span>
                </div>
              </div>
            </div>}
            {flash&&<div className="camFlash" aria-hidden="true"/>}
          </>}
    </div>

    <canvas ref={canvasRef} hidden/>
    <div className="camBottom">
      {shotUrl
        ? <>
            <p className="camHint">촬영 완료! 사진앱에 저장하거나 카카오톡으로 바로 보낼 수 있어요.</p>
            <div className="camPreviewActions">
              <button type="button" className="primary amber" onClick={shareOrSave}>카톡·사진앱 저장/공유</button>
              <button type="button" className="secondaryDark" onClick={retake}>다시 찍기</button>
            </div>
          </>
        : <>
            <p className="camHint">내 캐리어 정면을 흰색 틀에 맞추고 셔터를 누르세요. (영상은 서버로 전송되지 않습니다.)</p>
            <div className="camControls">
              <button type="button" className={'camLeg'+(leg===0?' on':'')} onClick={()=>setLeg(0)}>가는 편 {airlines[0].name}</button>
              <button type="button" className={'camLeg'+(leg===1?' on':'')} onClick={()=>setLeg(1)}>오는 편 {airlines[1].name}</button>
            </div>
            {ready&&<div className="shutterRow">
              <button type="button" className="shutterBtn" aria-label="실물 캐리어 촬영하기" onClick={snapPhoto}>
                <span className="shutterInner"/>
              </button>
            </div>}
          </>}
      {status&&<p className="dockNotice" role="status">{status}</p>}
    </div>
  </div>
}
