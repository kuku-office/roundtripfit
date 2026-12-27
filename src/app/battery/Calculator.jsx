'use client'
import {useState} from 'react'
import {policy,powerCheck} from '../../lib/power.mjs'

export default function Calculator({products}){
 const [id,select]=useState(products[0]?.id??'')
 const [mah,set]=useState(products[0]?.mah??'')
 const [v,volt]=useState(policy.voltage),[count,num]=useState(1),[printed,label]=useState('')
 const product=products.find(p=>p.id===id)
 const result=powerCheck(mah,v,count,printed)
 const tone=!result?'':result.label.includes('불가')||result.label.includes('초과')?'fail':result.label.includes('승인')?'caution':'ok'
 return <section className="subPage">
  <h1>보조배터리 기내 반입 체크</h1>
  <p>제품 표기 Wh가 가장 정확합니다. 없으면 용량(mAh)과 셀 정격 전압(기본 {policy.voltage} V)으로 환산합니다.</p>

  <div className="batResult" role="status">
   {result?<>
    <span className={'batBadge '+tone}>{result.label}</span>
    <strong className="batWh">{result.wh} Wh</strong>
    <small>{result.exact?'제품 표기 Wh 기준':'추정 환산값 (mAh × V ÷ 1,000)'}</small>
   </>:<p>양수와 올바른 개수를 입력하세요.</p>}
  </div>

  <label className="darkLabel">GenRank AI 추천 보조배터리
   <select name="product" value={id} onChange={e=>{
    const p=products.find(x=>x.id===e.target.value)
    select(e.target.value);set(p?.mah??'');label('');volt(policy.voltage)
   }}><option value="">직접 입력</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
  </label>
  {product&&<p className="productMeta">{product.rank?'카테고리 '+product.rank+'위 · ':''}{product.models.join(', ')}</p>}

  <div className="batteryFields">
   {[['용량 (mAh)',mah,x=>{set(x);select('')}],['정격 전압 (V)',v,volt],['수량 (개)',count,num],['표기 Wh (선택)',printed,label]].map(([name,value,fn])=>
    <label key={name}>{name}<input autoComplete="off" name={name} type="number" min="0" step="any" inputMode="decimal" value={value} onChange={e=>fn(e.target.value)}/></label>)}
  </div>

  <div className="ruleBox">
   <p>1인당 합계 {policy.count}개까지 기내 직접 소지할 수 있습니다. 개당 {policy.approvalAbove} Wh 초과 {policy.max} Wh 이하는 항공사 승인이 필요하고, {policy.max} Wh 초과는 반입 불가입니다.</p>
   <p>위탁 수하물 금지 · 단자 절연 후 직접 소지 · 기내 선반 보관 및 기내 사용/충전 금지.</p>
  </div>
  <div className="rowList">
   <a className="row" href={policy.source} target="_blank" rel="noopener noreferrer">국토교통부 개정 수량 및 사용 기준</a>
   <a className="row" href={policy.approval} target="_blank" rel="noopener noreferrer">용량별 승인 안내 (수량은 개정 기준 우선)</a>
  </div>
 </section>
}
