const json=(x,status=200)=>Response.json(x,{status,headers:{'cache-control':'private, no-store'}})
async function api(req,env,path){
 const owner=req.headers.get('oai-authenticated-user-id')
 if(!owner)return json({error:'sign-in'},401)
 const db=env.DB
 if(path==='/api/me'&&req.method==='GET'){
  const row=await db.prepare('SELECT revision FROM learner_progress WHERE owner=?').bind(owner).first()
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner))
  return json({key:Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join(''),revision:row?.revision||0})
 }
 if(path==='/api/progress'&&req.method==='GET'){
  const row=await db.prepare('SELECT revision,payload FROM learner_progress WHERE owner=?').bind(owner).first()
  return json(row?{revision:row.revision,state:JSON.parse(row.payload)}:{revision:0})
 }
 if(path==='/api/tutor/transcribe'&&req.method==='POST'){
  if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'origin'},403)
  if(!env.AI?.run)return json({error:'speech-provider-not-configured'},503)
  const mime=(req.headers.get('content-type')||'').split(';')[0].toLowerCase()
  if(!['audio/webm','audio/ogg','audio/mp4','audio/wav','audio/mpeg'].includes(mime))return json({error:'unsupported-audio-type'},415)
  const declared=Number(req.headers.get('content-length')||0)
  if(declared>5*1024*1024)return json({error:'audio-too-large'},413)
  const bytes=new Uint8Array(await req.arrayBuffer())
  if(bytes.length<512||bytes.length>5*1024*1024)return json({error:'invalid-audio-size'},413)
  const durationSec=Math.max(0,Math.min(120,Number(req.headers.get('x-audio-duration')||0)))
  try{
   const result=await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio:bytes,task:'transcribe',language:'english',vad_filter:true})
   const text=String(result?.text||result?.transcription_info?.text||result?.result?.text||'').trim()
   if(!text)return json({error:'no-speech-detected'},422)
   return json({text:text,durationSec:durationSec,provider:'cloudflare-workers-ai-whisper'})
  }catch{return json({error:'transcription-unavailable'},502)}
 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('content-type')!=='application/json')return json({},403)
 if(Number(req.headers.get('content-length'))>750000)return json({},413)
 const body=await req.json().catch(()=>null)
 if(!body)return json({},400)
 if(path==='/api/progress'){
  const {state,revision}=body
  if(!Number.isSafeInteger(revision)||revision<0||!state||typeof state.ar!=='boolean'||!state.done||!state.review||!state.answers)return json({},400)
  let data=JSON.stringify(state)
  if(new TextEncoder().encode(data).length>700000)return json({},413)
  let saved=revision===0?await db.prepare('INSERT OR IGNORE INTO learner_progress(owner,revision,payload) VALUES (?,1,?)').bind(owner,data).run():await db.prepare('UPDATE learner_progress SET revision=revision+1,payload=? WHERE owner=? AND revision=?').bind(data,owner,revision).run()
  return saved.meta.changes?json({revision:revision+1}):json({},409)
 }
 if(path==='/api/tutor'&&req.method==='POST'){
  if(!env.AI?.run&&(!env.TUTOR_API_URL||!env.TUTOR_API_KEY||!env.TUTOR_MODEL))return json({error:'tutor-not-configured'},503)
  if(!env.AI?.run&&!/^https:\/\//i.test(env.TUTOR_API_URL))return json({error:'invalid-provider-url'},503)
  const {mode,text,level,accent,history=[],durationSec=0}=body
  const modes=['conversation','pronunciation_coach','smart_shadowing','conference_simulator','instant_correction','c1_progress']
  const levels=['A1','A2','B1','B2','C1']
  if(!modes.includes(mode)||typeof text!=='string'||!text.trim()||text.length>1800||!levels.includes(level)||!Array.isArray(history)||history.length>12||!Number.isFinite(Number(durationSec))||Number(durationSec)<0||Number(durationSec)>120||history.some(x=>!x||!['learner','teacher'].includes(x.role)||typeof x.text!=='string'||x.text.length>1800))return json({error:'invalid-tutor-request'},400)
  const system='You are EnglishMap, a precise, encouraging English teacher for an Arabic-speaking learner preparing for C1 and international policy conferences. Reply in valid JSON only, matching the TeacherTurnOutput contract: sessionId, mode, transcript {rawText,language:"en",durationSec}, correction {isNatural,correctedText,errors:[{type,span,reasonAr,betterPhrasing}],repeatPrompt}, pronunciation {overallScore,stressScore,intonationScore,connectedSpeechScore,confidence,assessmentBasis,feedback:{shouldRetry,retryTarget,howToImproveAr},phonemeFlags:[{word,issue,tipAr}]}, nextPrompt {text,difficultyLevel,audioUrl}, progressDelta {estimatedLevel,c1ReadinessPercent,weakSkills}. Error type must be grammar, vocabulary, collocation or register. Explain errors in Egyptian Arabic. Preserve meaning; avoid overformal unnatural phrases. Ask one useful next question. Be honest and specific. CRITICAL: you received transcript text, NOT audio. You cannot measure pronunciation, phonemes, stress, intonation or accent. Therefore set all pronunciation scores to 0, confidence to 0, assessmentBasis to transcript_heuristic_fallback, phonemeFlags to [], and explain in Arabic that acoustic analysis was not performed. Never claim otherwise. c1ReadinessPercent is a tentative practice estimate, not certification. mode='+mode+'. Target level='+level+'. Accent preference='+String(accent||'en-US')+'.'
  let raw
  try{
   const messages=[{role:'system',content:system},{role:'user',content:JSON.stringify({text,history:history.slice(-6)})}]
   if(env.AI?.run){
    const completion=await env.AI.run(env.TUTOR_MODEL||'@cf/zai-org/glm-4.7-flash',{messages,temperature:0.3,max_tokens:1100})
    raw=completion?.choices?.[0]?.message?.content||completion?.response
   }else{
    const upstream=await fetch(env.TUTOR_API_URL,{method:'POST',headers:{'authorization':'Bearer '+env.TUTOR_API_KEY,'content-type':'application/json'},body:JSON.stringify({model:env.TUTOR_MODEL,temperature:0.3,response_format:{type:'json_object'},messages})})
    if(!upstream.ok)return json({error:'tutor-provider-error'},502)
    const completion=await upstream.json().catch(()=>null)
    raw=completion?.choices?.[0]?.message?.content
   }
  }catch{return json({error:'tutor-provider-unavailable'},502)}
  let result
  try{result=JSON.parse(String(raw||''))}catch{return json({error:'invalid-tutor-output'},502)}
  if(!result||typeof result!=='object'||!result.correction||!Array.isArray(result.correction.errors)||!result.nextPrompt||!result.progressDelta)return json({error:'invalid-tutor-output'},502)
  result.sessionId=crypto.randomUUID();result.mode=mode
  result.transcript={rawText:text,language:'en',durationSec:Number(durationSec)||0}
  result.pronunciation={overallScore:0,stressScore:0,intonationScore:0,connectedSpeechScore:0,confidence:0,assessmentBasis:'transcript_heuristic_fallback',feedback:{shouldRetry:false,retryTarget:'',howToImproveAr:'لم يتم تحليل الصوت الفعلي؛ النص وحده لا يقيس النطق أو مخارج الحروف أو التنغيم.'},phonemeFlags:[]}
  result.nextPrompt.difficultyLevel=levels.includes(result.nextPrompt.difficultyLevel)?result.nextPrompt.difficultyLevel:level
  result.nextPrompt.audioUrl=null
  result.progressDelta.estimatedLevel=levels.includes(result.progressDelta.estimatedLevel)?result.progressDelta.estimatedLevel:level
  result.progressDelta.c1ReadinessPercent=Math.max(0,Math.min(100,Number(result.progressDelta.c1ReadinessPercent)||0))
  result.progressDelta.weakSkills=Array.isArray(result.progressDelta.weakSkills)?result.progressDelta.weakSkills.slice(0,8):[]
  return json(result)
 }
 return json({},404)
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path.startsWith('/api/')){try{return await api(req,env,path)}catch{return json({},503)}}
 let f=assets[path==='/'?'/index.html':path]
 if(!f)return new Response('Not found',{status:404})
 const [mime,data]=f,bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 let headers={'Content-Type':mime,'Accept-Ranges':'bytes','Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff'}
 let range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('Range')||'')
 if(range){
  let a=+range[1],b=Math.min(range[2]?+range[2]:bytes.length-1,bytes.length-1)
  if(b<a)return new Response(null,{status:416})
  headers['Content-Range']='bytes '+a+'-'+b+'/'+bytes.length
  return new Response(bytes.slice(a,b+1),{status:206,headers})
 }
 return new Response(req.method==='HEAD'?null:bytes,{headers})
}}
