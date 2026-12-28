import fs from 'node:fs'
import {parseEnv} from 'node:util'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import next from 'next'
import {once} from 'node:events'

const read=f=>fs.readFileSync(f,'utf8')
const key=parseEnv(read('.env')).GENRANK_API_KEY
if(!key)throw Error('local credential required for comparison')
const clean=(content,isClient)=>{
  if(content.includes(key))throw Error('credential value found')
  if(isClient&&content.includes('GENRANK_API_KEY'))throw Error('env name leaked to client')
}
let checked=0
for(const dir of ['.next/static','.next/server/app']){
  const isClient=dir==='.next/static'
  for(const file of fs.readdirSync(dir,{recursive:true})){
    if(!/\.(js|map|css|html|rsc|txt|body|json)$/.test(file))continue
    clean(read(dir+'/'+file),isClient);checked++
  }
}
console.log('scanned files',checked,'secret matches 0')
const week=JSON.parse(read('data/snapshot.json')).week_start
const report=JSON.parse(read('data/conflicts_'+week+'.json'))
const specs=JSON.parse(read('data/airlines_specs.json'))
const staticPaths=['/','/battery','/week/'+week,...specs.map(s=>'/airlines/'+s.canonical_id),...report.questions.map(q=>'/question/'+q.slug)]
const paths=new Set()
for(const path of staticPaths){
  const html=read('.next/server/app'+(path==='/'?'/index':path)+'.html')
  const body=html.split('<script>self.')[0]
  for(const marker of ['lang="ko"','rel="canonical"','name="description"','property="og:image"',week,'GenRank.com','<h1'])if(!body.includes(marker))throw Error(path+' missing '+marker)
  paths.add(html.match(/<title>(.*?)<\/title>/)[1])
}
assert.equal(paths.size,staticPaths.length)
console.log('unique prerendered titles and metadata',paths.size)
const app=next({dev:false,hostname:'127.0.0.1'})
await app.prepare()
const serve=app.getRequestHandler()
const server=createServer((req,res)=>serve(req,res))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const local='http://127.0.0.1:'+server.address().port
try{
  for(const path of ['/',staticPaths[1],staticPaths[2],staticPaths[3],staticPaths.at(-1),'/pair/jeju/airasia?bag=53x36x22&mode=fixed']){
    const response=await fetch(local+path,{headers:{'user-agent':'Twitterbot'}})
    const html=await response.text()
    clean(html);assert.equal(response.status,200)
    const url=new URL(html.match(/<meta property="og:image" content="([^"]+)"/)[1])
    if(path.includes('pair'))assert.equal(url.searchParams.get('path'),path)
    const image=await fetch(local+url.pathname+url.search)
    const buf=Buffer.from(await image.arrayBuffer())
    assert.equal(image.status,200);assert.ok(image.headers.get('content-type').includes('image/png'))
    assert.equal(buf.readUInt32BE(16),1200);assert.equal(buf.readUInt32BE(20),630)
    console.log(path,response.status,'OG PNG 1200x630',buf.length)
  }
  for(const path of ['/pair/missing/bad','/airlines/bad','/question/bad','/week/bad']){
    const res=await fetch(local+path,{headers:{'user-agent':'Twitterbot'}})
    console.log(path,res.status)
    assert.equal(res.status,404)
  }
}catch(error){console.error(error.message);process.exitCode=1}finally{
  server.closeAllConnections()
  server.close()
  await app.close()
}
