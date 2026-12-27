import localFont from 'next/font/local'
import {brand,gen} from '../lib/format.mjs'
import {week,site} from '../lib/catalog'
import './style.css'

const font=localFont({src:'../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',display:'swap',weight:'100 900'})
export const viewport={themeColor:'#f4f5f7'}
export const metadata={metadataBase:site}
export default function Layout({children}){
  return <html lang="ko"><body className={font.className}>
    <a className="skip" href="#content">본문으로 이동</a>
    <header className="topbar"><nav>
      <a className="logo" href="/">
        <span className="logoMark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6" y="7" width="12" height="14" rx="2.5"/>
            <path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>
            <path d="M10 11v6M14 11v6"/>
          </svg>
        </span>
        {brand}
      </a>
      <a className="navPill" href="/battery">보조배터리 체크</a>
    </nav></header>
    <main id="content">{children}</main>
    <footer className="siteFooter">
      <div className="footerLinks">
        <a href={'/week/'+week}>측정 주 {week} 보기</a>
        <a href={gen+'/c/services-travel-airlines'} target="_blank" rel="noopener noreferrer">출처: GenRank.com</a>
      </div>
      <p>GenRank AI 추천 기록과 항공사 공식 안내를 바탕으로 외형 크기만 비교합니다. 실제 운항 여부와 탑승 허용 조건은 예약한 항공사에서 확인하세요.</p>
    </footer>
  </body></html>
}
