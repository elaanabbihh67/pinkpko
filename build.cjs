require('esbuild').buildSync({entryPoints:['src/teacher/adapter.ts'],outfile:'web/teacher-adapter.js',bundle:true,platform:'browser',format:'iife',globalName:'EnglishMapTeacherAdapter',target:['es2020']})
const fs=require('fs')
let assets={}
for(let file of fs.readdirSync('web',{recursive:true}))if(fs.statSync('web/'+file).isFile()){
 let mime={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',mp3:'audio/mpeg'}[file.split('.').pop()]
 if(!mime)throw Error(file)
 let bytes=fs.readFileSync('web/'+file)
 if(file==='account.js')bytes=Buffer.from(bytes.toString().replace('const hostedMode=false','const hostedMode=true'))
 assets['/'+file]=[mime,bytes.toString('base64')]
}
fs.mkdirSync('dist/server',{recursive:true})
if(fs.existsSync('.openai/hosting.json'))fs.cpSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.cpSync('drizzle','dist/drizzle',{recursive:true})
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker.mjs','utf8'))
