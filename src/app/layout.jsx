import localFont from 'next/font/local'
import {brand,gen} from '../lib/format.mjs'
import {week,site} from '../lib/catalog'
import './style.css'

const font=localFont({src:'../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',display:'swap',weight:'100 900'})
export const viewport={themeColor:'#f5f7f5'}
export const metadata={metadataBase:site}
export default function Layout({children}){
  return <html lang="ko"><body className={font.className}>
    <a className="skip" href="#content">본문으로 이동</a>
    <header><nav><a className="logo" href="/"><svg aria-hidden="true" width="30" height="32" viewBox="0 0 32 32"><rect x="1" y="1" width="30" height="30" rx="9" fill="#075a50"/><path fill="#fff" d="m5 17 8-4 2-7q1-3 2 0l2 7 8 4v3l-8-2-1 6 3 2v1l-5-1-5 1v-1l3-2-1-6-8 2z"/></svg>{brand}</a>
    <a href="/battery">보조배터리</a></nav></header>
    <main id="content">{children}</main>
    <footer><a href={'/week/'+week}>측정 주 {week} 보기</a><a href={gen+'/c/services-travel-airlines'} target="_blank" rel="noopener noreferrer">출처: GenRank.com</a>
    <p>추천 기록을 바탕으로 외형 크기만 비교합니다. 운항 여부와 실제 허용 조건은 예약한 항공사에서 확인하세요.</p></footer>
  </body></html>
}
