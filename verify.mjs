import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {default:server}=await import('data:text/javascript;base64,'+fs.readFileSync('dist/server/index.js').toString('base64'))
const db=new DatabaseSync(':memory:')
for(let f of fs.readdirSync('drizzle'))db.exec(fs.readFileSync('drizzle/'+f,'utf8'))
const env={DB:{prepare(sql){return {bind(...args){return {first:()=>db.prepare(sql).get(...args),run:()=>({meta:db.prepare(sql).run(...args)})}}}}}}
const base='https://example.test',api=(url,who='',payload,origin=base)=>server.fetch(new Request(base+url,{method:payload?'POST':'GET',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':who},body:JSON.stringify(payload)}),env)
let body={state:{ar:false,answers:{},done:{},review:{}},revision:0}
assert.equal((await api('/api/me')).status,401)
assert.equal((await api('/api/progress','a',body,'https://other.test')).status,403)
assert.equal((await api('/api/progress','a',body)).status,200)
assert.equal((await api('/api/progress','a',body)).status,409)
assert.equal((await api('/api/progress','b').then(x=>x.json())).revision,0)
assert.equal((await api('/api/progress','a',{...body,revision:1})).status,200)
assert.equal((await api('/api/me','a').then(x=>x.json())).revision,2)
assert.equal((await api('/api/tutor','a',{text:'sample',mode:'conversation',level:'B1'})).status,503)
for(let file of fs.readdirSync('web',{recursive:true}))if(fs.statSync('web/'+file).isFile())assert.deepEqual(Buffer.from(await (await api('/'+file)).arrayBuffer()),file==='account.js'?Buffer.from(fs.readFileSync('web/'+file,'utf8').replace('const hostedMode=false','const hostedMode=true')):fs.readFileSync('web/'+file))
assert.equal((await server.fetch(new Request(base+'/clips/1.mp3',{headers:{Range:'bytes=0-9'}}),env)).status,206)
console.log('Storage, isolation and static files passed')
