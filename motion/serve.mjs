import http from 'node:http'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
import {experimental,outputDir} from './config/scenario.mjs'
const port=experimental?8766:8765
const host='127.0.0.1:'+port
if(!fs.existsSync(outputDir+'/verification.json'))throw Error('Run both simulations before opening '+outputDir)
const files=['months.json','results.json','journal.json','first.json','runtime.json','verification.json','travel.bin','agents.json','initial.json','proposals.json','settings.json']
let running=false,log=''
function launch(trace=false){
 running=true
 const child=spawn(process.execPath,['run.mjs',...(trace?['--trace']:[])])
 child.stdout.on('data',s=>log+=s)
 child.stderr.on('data',s=>log+=s)
 child.on('close',code=>{
  if(!code&&!trace)return launch(true)
  running=false
  log+=code?'실패':'완료'
 })
}
http.createServer((req,res)=>{
 const path=req.url.slice(1)
 res.setHeader('Cache-Control','no-store')
 if(req.headers.host!==host){res.writeHead(403);return res.end()}
 if(path==='run'&&req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['x-run']==='1'){
  if(!running){log='';launch()}
  return res.end('ok')
 }
 if(path==='status')return res.end(JSON.stringify({running,log}))
 if(path.startsWith('id/')&&/^id\/\d{1,6}$/.test(path)){
  const id=+path.slice(3)
  return res.end(JSON.stringify(['initial','agents'].map(k=>JSON.parse(fs.readFileSync(outputDir+'/'+k+'.json'))[id])))
 }
 const file=!path?'map/index.html':files.includes(path)?outputDir+'/'+path:null
 if(!file||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',!path?'text/html; charset=utf-8':path.endsWith('bin')?'application/octet-stream':'application/json')
 fs.createReadStream(file).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('http://'+host))
