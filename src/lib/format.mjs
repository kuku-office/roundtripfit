export const brand='갈 땐 됐는데요+'
export const gen='https://www.genrank.com/ko-kr'
export const dims=v=>v?.join(' × ')+' cm'
export const size=s=>{
  if(!s || s.status==='unverified')return '규격 미확인'
  const terms=[s.max_dims_cm && dims(s.max_dims_cm),s.max_sum_cm && '합 '+s.max_sum_cm+' cm 이하'].filter(Boolean)
  return terms.join(s.limit_logic==='any'?' 또는 ':' / ') || '규격 미확인'
}
export function verdict(r){
  if(r.pass===null)return '규격 미확인'
  if(r.pass)return '크기 통과'
  const issues=(r.excess_cm||[]).map((x,i)=>x && ['높이','폭','두께'][i]+' '+x+' cm 초과')
  if(r.sum_exceeded)issues.push('합계 '+r.sum_excess_cm+' cm 초과')
  return issues.filter(Boolean).join(', ')
}
export const pairPath=(ids,bag,mode)=>'/pair/'+ids.join('/')+(bag?'?bag='+bag.join('x')+'&mode='+mode:'')
export function parseBag(raw){
  if(typeof raw!=='string'||!/^\d{1,3}(?:\.\d{1,2})?(?:x\d{1,3}(?:\.\d{1,2})?){2}$/.test(raw))return null
  const b=raw.split('x').map(Number)
  return b.every(n=>n>0 && n<=300)?b:null
}
export const percent=x=>x.ratio==null?'산출 불가':(x.ratio*100).toFixed(2)+'%'
