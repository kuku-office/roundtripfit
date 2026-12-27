'use client'
import {useState} from 'react'
import {policy,powerCheck} from '../../lib/power.mjs'
export default function Calculator({products}){
 const [id,select]=useState(products[0]?.id??'')
 const [mah,set]=useState(products[0]?.mah??'')
 const [v,volt]=useState(policy.voltage),[count,num]=useState(1),[printed,label]=useState('')
 const product=products.find(p=>p.id===id)
 const result=powerCheck(mah,v,count,printed)
 return <section><h1>보조배터리도 들고 탈 수 있을까?</h1>
 <p>제품에 적힌 Wh가 가장 정확합니다. 없으면 셀 정격 전압을 확인하세요. 기본 {policy.voltage} V는 추정값입니다.</p>
 <label>추천 제품 선택<select name="product" value={id} onChange={e=>{
   const p=products.find(x=>x.id===e.target.value)
   select(e.target.value);set(p?.mah??'');label('');volt(policy.voltage)
 }}><option value="">직접 입력</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 {product&&<p>{product.name}<br/>{product.rank?'카테고리 '+product.rank+'위 ':''}{product.models.join(', ')}</p>}
 {!products.length&&<p>용량이 명시된 제품이 없습니다. 직접 입력하세요.</p>}
 <div className="batteryFields">{[['용량 (mAh)',mah,x=>{set(x);select('')}],['정격 전압 (V)',v,volt],['수량',count,num],['표기 Wh (선택)',printed,label]].map(([name,value,fn])=>
 <label key={name}>{name}<input autoComplete="off" name={name} type="number" min="0" step="any" inputMode="decimal" value={value} onChange={e=>fn(e.target.value)}/></label>)}</div>
 <div role="status">{result?<><h2>{result.exact?'제품 표기':'환산값'} {result.wh} Wh</h2><strong>{result.label}</strong></>:<p>양수와 올바른 개수를 입력하세요.</p>}</div>
 <p>Wh = mAh × V ÷ 1,000. 제품 표기 Wh를 입력하면 환산값보다 우선합니다.</p>
 <p>1인당 합계 {policy.count}개까지입니다. 개당 {policy.approvalAbove} Wh 초과 {policy.max} Wh 이하는 항공사 승인이 필요하고, {policy.max} Wh 초과는 반입할 수 없습니다.</p>
 <p>위탁하지 말고 단자를 절연해 직접 소지하세요. 기내 선반에 두거나 기내에서 사용하거나 충전하면 안 됩니다. 항공사와 출발국의 추가 제한도 확인하세요.</p>
 <a className="row" href={policy.source}>국토교통부 수량 및 사용 기준</a>
 <a className="row" href={policy.approval}>용량별 승인 안내 (수량은 개정 기준 우선)</a>
 </section>
}
