import fs from 'node:fs'
import assert from 'node:assert/strict'
import {MassWorld} from './mass.mjs'
import {fileURLToPath} from 'node:url'
const output=fileURLToPath(new URL('./output/',import.meta.url))
fs.mkdirSync(output,{recursive:true})
process.chdir(output)
const cfg={population:10000,seed:7,slots:20,extraversion:.5,volatility:.5,marriage:.5,birth:.4,workload:.5,tech:1,migration:.5}
const w=new MassWorld(cfg), C=w.C
const policySeed=991
let s=policySeed
function draw(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
const q=new Float32Array(C*24),a=w.action=new Uint8Array(C),before=new Float32Array(C),visits=new Uint16Array(C*3)
const x=new Float32Array(C*8),probs=new Float32Array(C*3),baseline=new Float32Array(C)
let initialized=0
function init(){
 while(initialized<w.n){
  const b=24*initialized++
  for(let j=0;j<24;j++)q[b+j]=(draw()-.5)*.3
  q[b+1]+=2; q[b+10]+=2; q[b+19]+=1.6; q[b+16]-=.6
 }
}
init()
const save=(name,v)=>fs.writeFileSync(name+'.json',JSON.stringify(v,null,2))
const people=()=>Array.from({length:w.n},(_,id)=>[id,w.dist[id],+w.age[id].toFixed(2),w.alive[id],w.open[id],w.extra[id],...visits.subarray(3*id,3*id+3),...q.subarray(24*id,24*id+24)])
save('initial',people())
save('settings',{cfg,policySeed,inputs:['bias','stress/50','loneliness/50','openness','extraversion','age/100','neuroticism','joy/100'],actions:['rest','social','research'],base:w.lab.base})
let prev=10000,counts=[0,0,0]
for(let m=0;m<1200;m++){
 init()
 const n=w.n
 for(let i=0;i<n;i++)if(w.alive[i]&&w.age[i]>=7){
  before[i]=w.mood(i)
  const k=3*i, adult=w.age[i]>=20&&w.age[i]<65
  const b=i*8
  x[b]=1;x[b+1]=w.stress[i]/50;x[b+2]=w.lone[i]/50;x[b+3]=w.open[i];x[b+4]=w.extra[i]
  x[b+5]=w.age[i]/100;x[b+6]=w.neuro[i];x[b+7]=w.joy[i]/100
  let total=0
  for(let j=0;j<3;j++){
   let z=0
   for(let h=0;h<8;h++)z+=x[b+h]*q[8*(k+j)+h]
   total+=probs[k+j]=j===2&&!adult?0:Math.exp(Math.min(6,Math.max(-6,z)))
  }
  for(let j=0;j<3;j++)probs[k+j]/=total
  const u=draw()
  a[i]=u<probs[k]?0:!adult||u<probs[k]+probs[k+1]?1:2
  counts[a[i]]++
  visits[k+a[i]]++
 }else a[i]=3
 if(m%12===0)w.lab.propose(w,draw)
 w.month()
 for(let i=0;i<n;i++)if(w.alive[i]&&a[i]<3){
  const reward=Math.tanh((w.mood(i)-before[i]+(a[i]===2?3*w.open[i]:0))/10)
  const adv=reward-baseline[i]
  baseline[i]+=.08*adv
  for(let j=0;j<3;j++){
   const delta=.025*adv*((a[i]===j?1:0)-probs[3*i+j])
   for(let h=0;h<8;h++)q[24*i+8*j+h]+=delta*x[8*i+h]
  }
 }
 if(w.m%12===0){
  const row=w.rows.at(-1)
  assert.equal(row.alive,prev+row.births+row.inflow-row.deaths)
  assert.equal(row.capped,0)
  prev=row.alive
  row.actions=counts
  counts=[0,0,0]
 }
 if(w.m%240===0){
  save('results',{cfg,months:w.m,rows:w.rows,tech:w.events.filter(t=>t.kind==='tech'),projects:w.lab.projects,effects:w.lab.effects,base:w.lab.base,proposals:w.lab.proposals})
  console.log(w.year,prev,'명',w.lab.unlocked.size,'건 개발')
 }
}
assert(visits.subarray(0,30000).every((v,k)=>k%3!==0||v+visits[k+1]+visits[k+2]>0))
init()
assert.equal(w.rows.length,100)
assert.equal(w.alive.reduce((a,b)=>a+b,0),prev)
assert(q.subarray(0,w.n*24).every(Number.isFinite))
for(const t of w.lab.projects)for(const part of [t.left,t.right]){
 if(part.length>1)assert(w.lab.projects.some(p=>p.done&&p.completed<(t.proposed-w.startYear)*12&&p.parts.join()===part.join()))
}
save('agents',people())
console.log('PASS')
