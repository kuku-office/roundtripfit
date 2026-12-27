'use client'
import {usePathname} from 'next/navigation'

export default function BottomNav({week}){
  const path=usePathname()||'/'
  const isGate=path==='/'||path.startsWith('/pair/')
  const isDiscover=path.startsWith('/question/')||path.startsWith('/week/')||path.startsWith('/airlines/')
  const isBattery=path.startsWith('/battery')
  return <nav className="tabbar" aria-label="주요 메뉴">
    <a href="/" className={isGate?'on':''} aria-current={isGate?'page':undefined}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6" y="7" width="12" height="14" rx="2.5"/>
        <path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>
        <path d="M10 11v6M14 11v6"/>
      </svg>
      <span>게이트 체험</span>
    </a>
    <a href="/question/budget-airlines-offer-value-ko" className={isDiscover?'on':''} aria-current={isDiscover?'page':undefined}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 3v18h18"/>
        <path d="M7 15l4-4 4 3 5-6"/>
      </svg>
      <span>AI 발견</span>
    </a>
    <a href="/battery" className={isBattery?'on':''} aria-current={isBattery?'page':undefined}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="7" width="18" height="10" rx="2"/>
        <path d="M22 10v4M11 10l-2 2h4l-2 2"/>
      </svg>
      <span>보조배터리</span>
    </a>
    <a href={'/week/'+week} className={path.startsWith('/week/')?'on':''} aria-current={path.startsWith('/week/')?'page':undefined}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="17" rx="2"/>
        <path d="M8 2v4M16 2v4M3 10h18"/>
      </svg>
      <span>전체 기록</span>
    </a>
  </nav>
}
