// Precision orthographic airport sizer stage + top-view depth gauge.
export default function Frame({spec,result,common,phase,lift,start,move,end,cancel}){
  const [h,w,d]=result.dims_cm
  const [H,W,D]=spec.max_dims_cm??result.dims_cm
  const [ch,cw,cd]=common?.max_dims_cm??[0,0,0]
  const scale=Math.min(3.15,186/Math.max(H,h),198/Math.max(W,w),100/Math.max(D,d))
  const box=W*scale,top=214-H*scale,left=180-box/2
  const failed=result.pass===false && phase==='hit'
  const passed=result.pass===true && phase==='fit'
  const alert='#f43f5e'
  const passColor='#10b981'
  const accent=failed?alert:passed?passColor:'#38bdf8'
  const excess=result.excess_cm??[]
  const tag=n=>'+'+(Number.isInteger(n)?n:Number(n.toFixed(1)))+' cm'
  const badge=(x,y,text)=><g transform={`translate(${x} ${y})`} pointerEvents="none">
    <rect x="-32" y="-12" width="64" height="24" rx="12" fill="#e11d48" stroke="#fecdd3" strokeWidth="1"/>
    <text y="4.5" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#ffffff">{text}</text>
  </g>
  const topViewW=W*1.28,topViewD=D*1.28
  return <svg viewBox="0 0 360 316" className="art" aria-hidden="true">
    <defs>
      <radialGradient id="stageGlow" cx="50%" cy="38%" r="65%">
        <stop offset="0%" stopColor={failed?'#3b1220':passed?'#0b2e26':'#1e293b'}/>
        <stop offset="100%" stopColor="#0f172a"/>
      </radialGradient>
      <pattern id="techGrid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M24 0H0V24" fill="none" stroke="#1e293b" strokeWidth="1"/>
      </pattern>
      <linearGradient id="metalPost" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#475569"/>
        <stop offset="30%" stopColor="#e2e8f0"/>
        <stop offset="55%" stopColor="#94a3b8"/>
        <stop offset="100%" stopColor="#334155"/>
      </linearGradient>
      <linearGradient id="metalRail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e2e8f0"/>
        <stop offset="50%" stopColor="#94a3b8"/>
        <stop offset="100%" stopColor="#475569"/>
      </linearGradient>
      <linearGradient id="aluShell" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f1f5f9"/>
        <stop offset="35%" stopColor="#cbd5e1"/>
        <stop offset="75%" stopColor="#94a3b8"/>
        <stop offset="100%" stopColor="#64748b"/>
      </linearGradient>
      <linearGradient id="aluRib" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#64748b"/>
        <stop offset="45%" stopColor="#f8fafc"/>
        <stop offset="100%" stopColor="#94a3b8"/>
      </linearGradient>
      <pattern id="rulerTicks" width="6" height="14" patternUnits="userSpaceOnUse">
        <path d="M0 0h6M0 4.5h3M0 9.5h3" stroke="#334155" strokeWidth=".9"/>
      </pattern>
    </defs>

    {/* Studio dark architectural backdrop */}
    <rect width="360" height="316" fill="url(#stageGlow)"/>
    <rect width="360" height="222" fill="url(#techGrid)" opacity=".65"/>
    <path d="M0 222H360V316H0z" fill="#0b1120"/>
    <line x1="0" y1="222" x2="360" y2="222" stroke="#334155" strokeWidth="1.2"/>

    {/* Gate status LED bar at top */}
    <rect x="132" y="10" width="96" height="6" rx="3" fill={accent} opacity={phase==='idle'?'.35':'1'}/>

    {/* Floor shadow */}
    <ellipse cx="180" cy="226" rx={box*.72} ry="7" fill="#000" opacity=".45"/>

    {/* Precision metal sizer frame */}
    {spec.max_dims_cm && <>
      {/* Inner opening */}
      <rect x={left} y={top} width={box} height={H*scale} fill="#0f172a" fillOpacity=".72" stroke="#475569" strokeWidth="1"/>
      {/* Common intersection zone */}
      {common?.max_dims_cm && <rect x={180-cw*scale/2} y={214-ch*scale} width={cw*scale} height={ch*scale} fill="#10b981" fillOpacity=".16" stroke="#34d399" strokeWidth="1.4" strokeDasharray="5 3"/>}
      {/* Steel vertical posts with ruler ticks */}
      {[left-10,left+box].map(x=><g key={x}>
        <rect x={x} y={top-9} width="10" height={224-top} rx="2.5" fill="url(#metalPost)"/>
        <rect x={x+2} y={top+2} width="6" height={208-top} fill="url(#rulerTicks)"/>
        <rect x={x-5} y="216" width="20" height="7" rx="2.5" fill="#1e293b" stroke="#475569" strokeWidth=".8"/>
      </g>)}
      {/* Top & bottom steel rails */}
      <rect x={left-10} y={top-9} width={box+20} height="9" rx="2.5" fill="url(#metalRail)"/>
      <rect x={left-14} y="214" width={box+28} height="7" rx="2" fill="url(#metalRail)"/>

      {/* Top-view depth gauge (bottom-left) */}
      {common?.max_dims_cm && <g transform="translate(16 244)">
        <text y="-7" fontSize="11" fontWeight="600" fill="#94a3b8">위에서 본 두께 틀</text>
        <rect width={topViewW} height={topViewD} rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1.2"/>
        <rect width={cw*1.28} height={cd*1.28} rx="1.5" fill="#10b981" fillOpacity=".24" stroke="#34d399" strokeWidth="1.1" strokeDasharray="3 2"/>
        <rect width={Math.min(w*1.28,74)} height={Math.min(d*1.28,46)} rx="1.5" stroke={failed&&excess[2]>0?alert:passed?passColor:'#e2e8f0'} fill="none" strokeWidth="2"/>
      </g>}
    </>}

    {/* Interactive brushed-aluminum carry-on */}
    <g className={'luggage '+phase} style={{'--lift':lift+'px'}} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
      <svg x={180-w*scale/2} y={214-h*scale} width={w*scale} height={h*scale} viewBox="0 0 120 170" preserveAspectRatio="none">
        {/* Telescoping handle */}
        <path d="M40 16V6Q40 2 46 2H74Q80 2 80 6V16" stroke="#cbd5e1" fill="none" strokeWidth="4.5"/>
        <path d="M45 16V8h30v8" stroke="#475569" fill="none" strokeWidth="2"/>
        {/* Double spinner wheels */}
        {[12,94].map(x=><g key={x}>
          <rect x={x} y="152" width="14" height="17" rx="5" fill="#0f172a" stroke="#475569" strokeWidth="1.2"/>
          <line x1={x+7} y1="155" x2={x+7} y2="166" stroke="#94a3b8" strokeWidth="1.4"/>
        </g>)}
        {/* Aluminum hardshell body */}
        <rect x="2" y="12" width="116" height="143" rx="14" fill="#334155"/>
        <rect x="2" y="12" width="114" height="141" rx="13" fill="url(#aluShell)" stroke="#f8fafc" strokeWidth="1"/>
        {/* Reinforced metallic corners */}
        <path d="M2 28V25Q2 12 15 12h6v10h-9v6zM116 28V25Q116 12 103 12h-6v10h9v6zM2 137v3Q2 153 15 153h6v-10h-9v-6zM116 137v3Q116 153 103 153h-6v-10h9v-6z" fill="#475569" opacity=".65"/>
        {/* Signature aluminum vertical grooves */}
        {Array.from({length:7},(_,i)=><rect key={i} x={15+i*14} y="24" width="6.5" height="116" rx="3" fill="url(#aluRib)" opacity=".85"/>)}
        {/* Matte dark luggage strap & TSA buckle */}
        <rect x="2" y="114" width="114" height="14" fill="#0f172a" opacity=".88"/>
        <rect x="45" y="111" width="28" height="20" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1"/>
        <rect x="52" y="116" width="14" height="10" rx="1.5" fill="#e2e8f0"/>
        {/* Minimalist boarding baggage tag */}
        <g transform="translate(80 14) rotate(9)">
          <path d="M0 0q9-3 9 13" stroke="#0f172a" fill="none" strokeWidth="1.4"/>
          <rect y="12" width="20" height="36" rx="2.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth=".8"/>
          <rect x="4" y="17" width="12" height="5" rx="1" fill="#0f172a"/>
          <path d="M4 27h12M4 31h9M4 35h12M4 39h7" stroke="#334155" strokeWidth="1.6"/>
        </g>
      </svg>
    </g>

    {/* Crimson collision markers + callouts */}
    {failed&&<g stroke={alert} strokeWidth="3.5" fill="none" pointerEvents="none">
      {excess[0]>0&&<line x1={left} y1={top} x2={left+box} y2={top}/>}
      {excess[1]>0&&[left,left+box].map(x=><line key={x} x1={x} y1={top} x2={x} y2={top+H*scale}/>)}
      {excess[2]>0&&<line x1="16" y1={244+topViewD} x2={16+topViewW} y2={244+topViewD}/>}
    </g>}
    {failed&&excess[0]>0&&badge(Math.max(46,left-20),Math.max(22,top-16),tag(excess[0]))}
    {failed&&excess[1]>0&&badge(Math.min(316,left+box+44),top+H*scale/2,tag(excess[1]))}
    {failed&&excess[2]>0&&badge(16+topViewW/2,Math.min(303,244+topViewD+17),tag(excess[2]))}

    {/* Drag-up affordance cue (bottom-right) */}
    <g transform="translate(316 252)" stroke={phase==='idle'?'#94a3b8':accent} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 30V0M-7 7 0 0l7 7"/>
      <text x="0" y="45" textAnchor="middle" fontSize="10" fontWeight="600" stroke="none" fill="#94a3b8">밀어 넣기</text>
    </g>
  </svg>
}
