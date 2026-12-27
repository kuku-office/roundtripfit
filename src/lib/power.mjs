export const policy={max:160,approvalAbove:100,count:2,voltage:3.7,
  source:'https://www.korea.kr/news/policyNewsView.do?newsId=148962298',
  approval:'https://www.korea.kr/multi/visualNewsView.do?newsId=148953067'}
export function powerCheck(mah,voltage,count,printed){
  const exact=printed!==''
  const valid=x=>Number.isFinite(+x)&&+x>0
  if(!Number.isInteger(+count)||+count<1||(exact?!valid(printed):!valid(mah)||!valid(voltage)))return null
  const wh=exact?+printed:Number((mah*voltage/1000).toFixed(8))
  if(!valid(wh))return null
  const notes=[]
  if(wh>policy.max)notes.push('반입 불가')
  else if(wh>policy.approvalAbove)notes.push('항공사 사전 승인 필요')
  if(+count>policy.count)notes.push('허용 개수 초과')
  return {wh,exact,label:notes.join(', ')||'용량과 개수 기준 이내'}
}
