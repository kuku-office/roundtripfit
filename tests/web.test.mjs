import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeIndex} from '../src/engine/index.mjs'
import {analyze} from '../src/engine/pairs.mjs'
import {parseBag,pairPath} from '../src/lib/format.mjs'
import {powerCheck} from '../src/lib/power.mjs'
const specs=JSON.parse(readFileSync('data/airlines_specs.json','utf8'))
test('lookup handles missing and non-string names and slug fallback',()=>{
 const lookup=makeIndex(specs)
 for(const bad of [undefined,null,42,{}])assert.equal(lookup(bad),null)
 const data={week_start:'w',question:{slug:'test'},responses:[{week_start:'w',model_id:'m',entities:[{slug:'jeju'},{name:null,slug:'airasia'}]}]}
 assert.equal(analyze(data,specs,[50,35,20]).same_response_pairs.total,1)
})
test('share URL preserves axis order, decimals and mode',()=>{
 const bag=[20,38.25,53]
 const url=new URL(pairPath(['a','b'],bag,'fixed'),'http://localhost')
 assert.deepEqual(parseBag(url.searchParams.get('bag')),bag)
 assert.equal(url.searchParams.get('mode'),'fixed')
 for(const bad of [null,[],['1x2x3'],'-1x2x3','3x2x0','4x5','301x2x3','1e2x3x4'])assert.equal(parseBag(bad),null)
})
test('battery voltage, rated Wh precedence and approval thresholds',()=>{
 assert.equal(powerCheck(20000,3.7,1,'').wh,74)
 assert.equal(powerCheck(20000,3.7,1,'100').label,'용량과 개수 기준 이내')
 assert.match(powerCheck(0,0,2,100.01).label,/승인/)
 assert.match(powerCheck(0,0,2,160).label,/승인/)
 assert.match(powerCheck(0,0,2,160.01).label,/불가/)
 assert.match(powerCheck(0,0,3,74).label,/개수 초과/)
 assert.equal(powerCheck(0,3.7,1,''),null)
 assert.equal(powerCheck(20000,3.7,1.2,''),null)
})
