// Orthographic front view. A separate footprint shows the depth limit.
export default function Frame({spec,result,common,phase,lift,start,move,end,cancel}){
  const [h,w,d]=result.dims_cm
  const [H,W,D]=spec.max_dims_cm??result.dims_cm
  const [ch,cw,cd]=common?.max_dims_cm??[0,0,0]
  const scale=Math.min(3.25,195/Math.max(H,h),206/Math.max(W,w),104/Math.max(D,d))
  const box=W*scale,top=212-H*scale,left=180-box/2
  const failed=result.pass===false && phase==='hit'
  const alert='#ac291c'
  const color=failed?alert:'#075a50'
  const excess=result.excess_cm??[]
  // Keep labels outside the full 206-unit bag envelope, including the bounce.
  const labels=[
    [Math.max(2,Math.min(left,180-w*scale/2)-88),Math.max(4,top-8)],
    [Math.min(288,Math.max(left+box,180+w*scale/2)+17),Math.min(184,top+H*scale/2)],
    [9,286]
  ]
  return <svg viewBox="0 0 360 308" className="art" aria-hidden="true">
    <defs>
      <linearGradient id="steel"><stop stopColor="#667678"/><stop offset=".25" stopColor="#fefefe"/><stop offset=".45" stopColor="#c4cdd0"/><stop offset=".78" stopColor="#8b999c"/><stop offset="1" stopColor="#475959"/></linearGradient>
      <linearGradient id="rail" x2="0" y2="1"><stop stopColor="#49595a"/><stop offset=".22" stopColor="white"/><stop offset=".7" stopColor="#acbabc"/><stop offset="1" stopColor="#5c7073"/></linearGradient>
      <linearGradient id="shell"><stop stopColor="#9b390c"/><stop offset=".08" stopColor="#ff9349"/><stop offset=".3" stopColor="#ff7026"/><stop offset=".9" stopColor="#ed5815"/><stop offset="1" stopColor="#99320b"/></linearGradient>
      <linearGradient id="rib"><stop stopColor="#b13b0d"/><stop offset=".4" stopColor="#fb601d"/><stop offset="1" stopColor="#ffab64"/></linearGradient>
      <pattern id="ticks" width="6" height="15" patternUnits="userSpaceOnUse"><path d="M0 0h6M0 5h3M0 10h3" stroke="#526469" strokeWidth=".8"/></pattern>
    </defs>
    <path fill="#dcecea" d="M0 0H360V308H0z"/>
    <circle cx="298" cy="54" r="26" fill="#fff9e3"/>
    <path fill="#f7fbf9" d="M0 53h90q-5-9-22-9-17-19-32 0Q10 38 0 53M237 98h123V77q-14-5-28 8-16-5-25 7z"/>
    <path fill="#9db9b8" d="M0 139h20v-30l-7-15h26l-7 15v30h21v-14h29v12h223v-10h37v9h18v45H0z"/>
    <path fill="#54716f" d="M15 97h22l-2 5H17zM25 83h2v12h-2z"/>
    <path fill="#b4c9c8" d="M0 145h360v37H0z"/>
    <path stroke="#fff" strokeWidth="2" strokeDasharray="16 11" d="M0 157h360"/>
    <g fill="#426362" transform="translate(263 78) rotate(-17) scale(.72)">
      <path d="M0 0h20L6-22h7L43 0h22l-5-10h4L75 3 63 16h-4l6-10H43L13 28H6L20 6H0Q-15 3 0 0" transform="translate(76 0) scale(-1 1)"/>
    </g>
    {[68,284].map(x=><path key={x} stroke="#f7fbfa" strokeWidth="7" d={'M'+x+' 0v180'}/>)}
    <path fill="#f5f7f5" d="M0 171h360v137H0z"/>
    <path stroke="#bdccca" fill="none" d="M0 171h360M0 218h360M0 283h360M67 171 0 290M285 171l75 130"/>
    <ellipse cx="180" cy="223" rx={box*.75} ry="9" fill="#163530" opacity=".13"/>
    {spec.max_dims_cm && <>
      <rect x={left} y={top} width={box} height={H*scale} fill="white" opacity=".68"/>
      {common?.max_dims_cm && <rect x={180-cw*scale/2} y={212-ch*scale} width={cw*scale} height={ch*scale} fill="#087462" fillOpacity=".18" stroke="#075a50" strokeDasharray="5 3"/>}
      {[left-11,left+box].map(x=><g key={x}><rect x={x} y={top-10} width="11" height={222-top} rx="3" fill="url(#steel)"/><rect x={x+2} y={top} width="6" height={210-top} fill="url(#ticks)"/><rect x={x-6} y="215" width="24" height="8" rx="3" fill="#253838"/></g>)}
      <rect x={left-11} y={top-10} width={box+22} height="10" rx="3" fill="url(#rail)"/>
      <rect x={left-15} y="212" width={box+30} height="8" rx="2" fill="url(#rail)"/>
      {common?.max_dims_cm && <g transform="translate(14 239)">
        <text y="-6" fontSize="12" fill="#234842">위에서 본 틀</text>
        <rect width={W*1.32} height={D*1.32} fill="#fff" stroke="#54716f"/>
        <rect width={cw*1.32} height={cd*1.32} fill="#087462" fillOpacity=".23" stroke="#075a50" strokeDasharray="3 2"/>
        <rect width={Math.min(w*1.32,74)} height={Math.min(d*1.32,48)} stroke={color} fill="none" strokeWidth="2"/>
      </g>}
    </>}
    <g className={'luggage '+phase} style={{'--lift':lift+'px'}} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel}>
      <svg x={180-w*scale/2} y={212-h*scale} width={w*scale} height={h*scale} viewBox="0 0 120 170" preserveAspectRatio="none">
        <path d="M41 15V5Q41 2 47 2H73Q79 2 79 5V15" stroke="#243231" fill="none" strokeWidth="5"/>
        {[11,95].map(x=><g key={x}><rect x={x} y="151" width="14" height="19" rx="5" fill="#1c2b2d"/><path stroke="#829294" d={'M'+(x+7)+' 156v13'}/></g>)}
        <rect y="10" width="120" height="147" rx="16" fill="#733010"/>
        <rect y="10" width="117" height="144" rx="15" fill="url(#shell)"/>
        <rect x="5" y="13" width="105" height="136" rx="12" stroke="#ffbb77" fill="none"/>
        {Array.from({length:7},(_,i)=><rect key={i} x={13+i*14} y="24" width="8" height="115" rx="4" fill="url(#rib)"/>)}
        <path d="M2 115h115v16H2z" fill="#174943"/><rect x="44" y="113" width="30" height="20" rx="4" fill="#253131"/><rect x="50" y="118" width="18" height="10" rx="1" fill="#afb9b3"/>
        <g transform="translate(17 77) rotate(-16)"><rect width="39" height="24" rx="4" fill="#fff2c5"/><path fill="#116457" d="m3 20 12-16 7 9 6-6 9 13z"/><circle cx="29" cy="5" r="3" fill="#df5015"/></g>
        <g transform="translate(76 13) rotate(13)"><path stroke="#163832" fill="none" d="M0 0q13-4 12 17"/><rect y="14" width="23" height="44" rx="3" fill="#fff"/><path stroke="#283935" strokeDasharray="1 2 3 1" strokeWidth="12" d="M5 46h14"/><circle cx="12" cy="25" r="6" fill="#075a50"/></g>
      </svg>
    </g>
    {failed&&<g stroke={alert} strokeWidth="4" fill="none" pointerEvents="none">
      {excess[0]>0&&<path d={'M'+left+' '+top+'h'+box}/>}
      {excess[1]>0&&[left,left+box].map(x=><path key={x} d={'M'+x+' '+top+'v'+(H*scale)}/>)}
      {excess[2]>0&&<path d={'M14 '+(239+D*1.32)+'h'+W*1.32}/>}
    </g>}
    {failed&&excess.map((n,i)=>{
      if(!n)return null
      const [x,y]=labels[i]
      const label='+'+n+' cm'
      return <g key={i} transform={'translate('+x+' '+y+')'} pointerEvents="none">
        <rect width="70" height="21" rx="5" fill={alert}/>
        <text x="35" y="15" textAnchor="middle" fontWeight="700" fontSize={label.length>8?11:13} fill="white">{label}</text>
      </g>
    })}
    <g transform="translate(311 235)" stroke={color} fill="none" strokeWidth="2.5" strokeLinecap="round"><path d="M0 32V0m-8 8 8-8 8 8"/></g>
  </svg>
}
