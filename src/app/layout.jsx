import localFont from 'next/font/local'
import {brand,gen} from '../lib/format.mjs'
import {week,site} from '../lib/catalog'
import BottomNav from './BottomNav'
import './globals.css'

const font=localFont({src:'../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',display:'swap',weight:'100 900'})
export const viewport={themeColor:'#090d16'}
export const metadata={metadataBase:site}
export default function Layout({children}){
  return <html lang="ko"><body className={font.className}>
    <a className="skip" href="#content">본문으로 이동</a>
    <main id="content">{children}</main>
    <footer className="siteFooter">
      <div className="footerInner">
        <span>{brand} ({week} 측정 주)</span>
        <a href={gen+'/c/services-travel-airlines'} target="_blank" rel="noopener noreferrer">출처: GenRank.com</a>
      </div>
    </footer>
    <BottomNav week={week}/>
  </body></html>
}
