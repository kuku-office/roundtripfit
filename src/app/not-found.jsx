import {brand} from '../lib/format.mjs'

const heading='해당 기록을 찾을 수 없어요'
export const metadata={title:heading+' | '+brand}

export default function Missing(){
  return <section><h1>{heading}</h1><p>항공사 이름이나 측정 주를 다시 확인해 주세요.</p><a href="/">왕복 체험으로 돌아가기</a></section>
}
