// 3D-perspective airport gate sizer + slamming boarding stamp.
export default function Frame({spec,result,common,phase,lift,leg,start,move,end,cancel}){
  const [h,w,d]=result.dims_cm
  const [H,W,D]=spec.max_dims_cm??result.dims_cm
  const [ch,cw,cd]=common?.max_dims_cm??[0,0,0]
  const scale=Math.min(3.35,198/Math.max(H,h),206/Math.max(W,w),104/Math.max(D,d))
  const box=W*scale,top=226-H*scale,left=180-box/2
  const failed=result.pass===false && phase==='hit'
  const passed=result.pass===true && phase==='fit'
  const alert='#fb7185'
  const alertStrong='#e11d48'
  const passColor='#34d399'
  const accent=failed?alert:passed?passColor:'#fbbf24'
  const excess=result.excess_cm??[]
  const tag=n=>'+'+(Number.isInteger(n)?n:Number(n.toFixed(1)))+' cm'
  const topViewW=W*1.25,topViewD=D*1.25
  const badge=(x,y,text)=><g transform={`translate(${x} ${y})`} pointerEvents="none">
    <rect x="-34" y="-13" width="68" height="26" rx="13" fill={alertStrong} stroke="#ffe4e6" strokeWidth="1.2"/>
    <text y="4.5" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff">{text}</text>
  </g>

  return <svg viewBox="0 0 360 338" className="art" aria-hidden="true">
    <defs>
      <radialGradient id="gateSpot" cx="50%" cy="22%" r="72%">
        <stop offset="0%" stopColor={failed?'#4c0d1f':passed?'#063b2d':'#1e293b'}/>
        <stop offset="65%" stopColor="#0b1120"/>
        <stop offset="100%" stopColor="#060913"/>
      </radialGradient>
      <linearGradient id="steelV" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#334155"/>
        <stop offset="28%" stopColor="#f1f5f9"/>
        <stop offset="52%" stopColor="#94a3b8"/>
        <stop offset="100%" stopColor="#1e293b"/>
      </linearGradient>
      <linearGradient id="steelH" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f8fafc"/>
        <stop offset="48%" stopColor="#94a3b8"/>
        <stop offset="100%" stopColor="#334155"/>
      </linearGradient>
      <linearGradient id="caseBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f8fafc"/>
        <stop offset="30%" stopColor="#e2e8f0"/>
        <stop offset="70%" stopColor="#94a3b8"/>
        <stop offset="100%" stopColor="#475569"/>
      </linearGradient>
      <linearGradient id="caseGroove" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#64748b"/>
        <stop offset="45%" stopColor="#ffffff"/>
        <stop offset="100%" stopColor="#94a3b8"/>
      </linearGradient>
      <pattern id="ticks" width="6" height="14" patternUnits="userSpaceOnUse">
        <path d="M0 0h6M0 4.5h3M0 9.5h3" stroke="#1e293b" strokeWidth=".9"/>
      </pattern>
    </defs>

    {/* Spotlight stage & perspective airport gate floor */}
    <rect width="360" height="338" fill="url(#gateSpot)"/>
    <path d="M0 232H360V338H0z" fill="#070b14"/>
    <g stroke="#1e293b" strokeWidth="1" opacity=".8">
      <line x1="0" y1="232" x2="360" y2="232"/>
      <line x1="0" y1="264" x2="360" y2="264"/>
      <line x1="0" y1="306" x2="360" y2="306"/>
      <line x1="90" y1="232" x2="20" y2="338"/>
      <line x1="180" y1="232" x2="180" y2="338"/>
      <line x1="270" y1="232" x2="340" y2="338"/>
    </g>

    {/* Overhead gate lamp */}
    <rect x="122" y="10" width="116" height="5" rx="2.5" fill={accent} opacity={phase==='idle'?'.45':'1'}/>

    {/* 3D depth back walls of steel sizer */}
    {spec.max_dims_cm && <>
      <path d={`M${left} ${top} L${left+14} ${top+10} L${left+14} ${226-6} L${left} 226 Z`} fill="#1e293b" opacity=".7"/>
      <path d={`M${left+box} ${top} L${left+box-14} ${top+10} L${left+box-14} ${226-6} L${left+box} 226 Z`} fill="#1e293b" opacity=".7"/>
      <rect x={left+14} y={top+10} width={Math.max(10,box-28)} height={Math.max(10,H*scale-16)} fill="#090f1d" stroke="#334155" strokeWidth="1"/>

      {/* Common intersection green zone */}
      {common?.max_dims_cm && <rect x={180-cw*scale/2} y={226-ch*scale} width={cw*scale} height={ch*scale} fill="#10b981" fillOpacity=".15" stroke="#34d399" strokeWidth="1.5" strokeDasharray="5 3"/>}

      {/* Front stainless steel posts + top/bottom bars */}
      {[left-11,left+box].map(x=><g key={x}>
        <rect x={x} y={top-10} width="11" height={236-top} rx="3" fill="url(#steelV)"/>
        <rect x={x+2.5} y={top+2} width="6" height={220-top} fill="url(#ticks)"/>
        <rect x={x-6} y="227" width="23" height="8" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth=".8"/>
      </g>)}
      <rect x={left-11} y={top-10} width={box+22} height="10" rx="3" fill="url(#steelH)"/>
      <rect x={left-15} y="226" width={box+30} height="8" rx="2.5" fill="url(#steelH)"/>

      {/* Top-view depth gauge (bottom-left) */}
      {common?.max_dims_cm && <g transform="translate(18 262)">
        <text y="-8" fontSize="11" fontWeight="600" fill="#94a3b8">두께 평면</text>
        <rect width={topViewW} height={topViewD} rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1.2"/>
        <rect width={cw*1.25} height={cd*1.25} rx="1.5" fill="#10b981" fillOpacity=".24" stroke="#34d399" strokeWidth="1.1" strokeDasharray="3 2"/>
        <rect width={Math.min(w*1.25,74)} height={Math.min(d*1.25,44)} rx="1.5" stroke={failed&&excess[2]>0?alert:passed?passColor:'#f8fafc'} fill="none" strokeWidth="2"/>
      </g>}
    </>}

    {/* Dynamic floor shadow */}
    <ellipse cx="180" cy="236" rx={Math.max(30,w*scale*.56)} ry="7" fill="#000" opacity=".55"/>

    {/* Interactive 3D-shaded aluminum carry-on */}
    <g className={'luggage '+phase} style={{'--lift':lift+'px'}} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
      <svg x={180-w*scale/2} y={226-h*scale} width={w*scale} height={h*scale} viewBox="0 0 120 170" preserveAspectRatio="none">
        <path d="M40 16V6Q40 2 46 2H74Q80 2 80 6V16" stroke="#e2e8f0" fill="none" strokeWidth="4.5"/>
        <path d="M45 16V8h30v8" stroke="#475569" fill="none" strokeWidth="2"/>
        {[12,94].map(x=><g key={x}>
          <rect x={x} y="152" width="14" height="17" rx="5" fill="#090d16" stroke="#64748b" strokeWidth="1.2"/>
          <line x1={x+7} y1="155" x2={x+7} y2="166" stroke="#cbd5e1" strokeWidth="1.4"/>
        </g>)}
        <rect x="2" y="12" width="116" height="143" rx="14" fill="#334155"/>
        <rect x="2" y="12" width="114" height="141" rx="13" fill="url(#caseBody)" stroke="#ffffff" strokeWidth="1.2"/>
        <path d="M2 28V25Q2 12 15 12h6v10h-9v6zM116 28V25Q116 12 103 12h-6v10h9v6zM2 137v3Q2 153 15 153h6v-10h-9v-6zM116 137v3Q116 153 103 153h-6v-10h9v-6z" fill="#334155" opacity=".72"/>
        {Array.from({length:7},(_,i)=><rect key={i} x={15+i*14} y="24" width="6.5" height="116" rx="3" fill="url(#caseGroove)" opacity=".9"/>)}
        <rect x="2" y="114" width="114" height="14" fill="#090d16" opacity=".9"/>
        <rect x="45" y="111" width="28" height="20" rx="4" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1"/>
        <rect x="52" y="116" width="14" height="10" rx="1.5" fill="#f8fafc"/>
        <g transform="translate(80 14) rotate(9)">
          <path d="M0 0q9-3 9 13" stroke="#090d16" fill="none" strokeWidth="1.4"/>
          <rect y="12" width="20" height="36" rx="2.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth=".8"/>
          <rect x="4" y="17" width="12" height="5" rx="1" fill="#e11d48"/>
          <path d="M4 27h12M4 31h9M4 35h12M4 39h7" stroke="#334155" strokeWidth="1.6"/>
        </g>
      </svg>
    </g>

    {/* Collision red bars & callout badges */}
    {failed&&<g stroke={alertStrong} strokeWidth="4" fill="none" pointerEvents="none">
      {excess[0]>0&&<line x1={left} y1={top} x2={left+box} y2={top}/>}
      {excess[1]>0&&[left,left+box].map(x=><line key={x} x1={x} y1={top} x2={x} y2={top+H*scale}/>)}
      {excess[2]>0&&<line x1="18" y1={262+topViewD} x2={18+topViewW} y2={262+topViewD}/>}
    </g>}
    {failed&&excess[0]>0&&badge(Math.max(48,left-20),Math.max(40,top-16),tag(excess[0]))}
    {failed&&excess[1]>0&&badge(Math.min(314,left+box+45),top+H*scale/2,tag(excess[1]))}
    {failed&&excess[2]>0&&badge(18+topViewW/2,Math.min(324,262+topViewD+18),tag(excess[2]))}

    {/* Slamming Boarding Gate Stamp (PASS / 반입 불가) */}
    {(passed||failed)&&<g className="stamp" transform="translate(180 132)" pointerEvents="none">
      <g transform="rotate(-7)">
        <rect x="-76" y="-26" width="152" height="52" rx="10" fill={passed?'rgba(6,78,59,.92)':'rgba(159,18,57,.94)'} stroke={passed?'#6ee7b7':'#fda4af'} strokeWidth="2.5"/>
        <text y="-2" textAnchor="middle" fontSize="18" fontWeight="800" fill="#ffffff">{passed?'통과':'반입 불가'}</text>
        <text y="16" textAnchor="middle" fontSize="11.5" fontWeight="600" fill={passed?'#a7f3d0':'#fecdd3'}>
          {passed?'크기 기준 이내':'게이트 규격 초과'}
        </text>
      </g>
    </g>}

    {/* Drag cue when idle */}
    {phase==='idle'&&<g className="dragCue" transform="translate(314 268)" stroke="#fbbf24" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 30V0M-7 7 0 0l7 7"/>
      <text x="0" y="46" textAnchor="middle" fontSize="11" fontWeight="700" stroke="none" fill="#fbbf24">위로 밀기</text>
    </g>}
  </svg>
}
