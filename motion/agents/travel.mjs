import {TECH,DEMAND} from '../research/tech.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
export const layout=[['도봉',4,0],['노원',5,0],['은평',1,1],['강북',3,1],['성북',4,1],['중랑',5,1],['서대문',1,2],['종로',2,2],['동대문',4,2],['강서',0,3],['마포',1,3],['중',2,3],['성동',4,3],['광진',5,3],['강동',6,3],['양천',0,4],['영등포',1,4],['용산',2,4],['구로',0,5],['동작',2,5],['서초',3,5],['강남',4,5],['송파',5,5],['금천',1,6],['관악',2,6]]
const hubs={health:7,move:21,work:16,social:10,energy:9,space:24,city:12}
const near=layout.map(([,x,y])=>layout.flatMap(([,u,v],i)=>Math.hypot(x-u,y-v)<=1.5&&Math.hypot(x-u,y-v)>0?[i]:[]))
let fd
export const history=[]
export function move(w,draw){
 fd??=fs.openSync('travel.bin','w')
 w.lab.propose(w,draw)
 const open=new Map()
 for(const t of TECH)if(t.audit?.stage!==0&&w.lab.unlocked.size>=(t.min||0)&&!w.has(t.key)&&t.needs.every(k=>w.has(k))&&!open.has(t.field))open.set(t.field,t)
 const pain=w.lastPain||{stress:.3,lonely:.4,old:.23,sad:.2,open:.5,crowd:0}
 const pool=[...open.values()],weights=pool.map(t=>DEMAND[t.field](pain)),sum=weights.reduce((a,b)=>a+b,0)
 const staff={},lead={},flow=Array(625).fill(0),loc=w.loc??=new Uint8Array(w.C)
 let alive=0,cross=0
 const trace=Buffer.alloc(w.n*2,255)
 for(let i=0;i<w.n;i++)if(w.alive[i]){
  const home=w.dist[i],adj=near[home]
  let to=home
  if(w.action[i]===1&&draw()<.32+.3*w.extra[i])to=adj[Math.floor(draw()*adj.length)]
  if(w.action[i]===2&&sum>0){
   let roll=draw()*sum,j=0
   while(j<pool.length-1&&roll>=weights[j])roll-=weights[j++]
   const t=pool[j]
   to=hubs[t.field]
   staff[t.key]=(staff[t.key]||0)+1
   lead[t.key]??=i
  }
  loc[i]=to
  trace[2*i]=home
  trace[2*i+1]=to+32*w.action[i]
  alive++; flow[25*home+to]++; if(home!==to)cross++
 }
 fs.writeSync(fd,trace)
 w.lab.staff=staff
 w.lab.lead=lead
 w.encounters=0
 history.push({m:w.m,n:w.n,alive,cross,staff,flow})
}
export function record(w){
 const row=history.at(-1)
 row.research=w.research
 row.encounters=w.encounters
 row.progress={...w.lab.progress}
 assert.equal(row.flow.reduce((a,b)=>a+b),row.alive)
 if(w.m===1200)fs.closeSync(fd)
}
