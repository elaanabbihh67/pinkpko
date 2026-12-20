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
const teacherFixture={sessionId:'worker-test',mode:'conversation',transcript:{rawText:'Hello there.',language:'en',durationSec:0},correction:{isNatural:true,correctedText:'Hello there.',errors:[],repeatPrompt:'Tell me more.'},pronunciation:{overallScore:0,stressScore:0,intonationScore:0,connectedSpeechScore:0,confidence:0,assessmentBasis:'transcript_heuristic_fallback',feedback:{shouldRetry:false,retryTarget:'',howToImproveAr:'Text only; no acoustic assessment.'},phonemeFlags:[]},nextPrompt:{text:'Tell me more.',difficultyLevel:'B1',audioUrl:null},progressDelta:{estimatedLevel:'B1',c1ReadinessPercent:0,weakSkills:[]}}
const aiEnv={...env,AI:{async run(model,input){
 if(model==='@cf/openai/whisper-large-v3-turbo')return {text:'I would like to discuss this proposal.'}
 assert.equal(model,'@cf/zai-org/glm-4.7-flash')
 return {choices:[{message:{content:JSON.stringify(teacherFixture)}}]}
}}}
const teacherResponse=await server.fetch(new Request(base+'/api/tutor',{method:'POST',headers:{origin:base,'content-type':'application/json','oai-authenticated-user-id':'a'},body:JSON.stringify({mode:'conversation',text:'Hello there.',level:'B1',durationSec:4})}),aiEnv)
assert.equal(teacherResponse.status,200)
const teacherData=await teacherResponse.json()
assert.equal(teacherData.transcript.durationSec,4)
assert.equal(teacherData.pronunciation.assessmentBasis,'transcript_heuristic_fallback')
const audioResponse=await server.fetch(new Request(base+'/api/tutor/transcribe',{method:'POST',headers:{origin:base,'content-type':'audio/webm','oai-authenticated-user-id':'a','x-audio-duration':'7'},body:new Uint8Array(700)}),aiEnv)
assert.equal(audioResponse.status,200)
assert.equal((await audioResponse.json()).text,'I would like to discuss this proposal.')
for(let file of fs.readdirSync('web',{recursive:true}))if(fs.statSync('web/'+file).isFile())assert.deepEqual(Buffer.from(await (await api('/'+file)).arrayBuffer()),file==='account.js'?Buffer.from(fs.readFileSync('web/'+file,'utf8').replace('const hostedMode=false','const hostedMode=true')):fs.readFileSync('web/'+file))
assert.equal((await server.fetch(new Request(base+'/clips/1.mp3',{headers:{Range:'bytes=0-9'}}),env)).status,206)
console.log('Storage, isolation and static files passed')
