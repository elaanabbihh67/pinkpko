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
