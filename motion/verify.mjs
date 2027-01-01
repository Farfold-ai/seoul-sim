// Run after node run.mjs and node run.mjs --trace. No simulation writes here.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {outputDir,experimental,initialResearch,cfg as expectedCfg} from './config/scenario.mjs'
const path=name=>new URL('./'+outputDir+'/'+name,import.meta.url)
const json=name=>JSON.parse(fs.readFileSync(path(name+'.json')))
const {TECH,tech,rows,cfg}=json('results'), months=json('months')
const reference=JSON.parse(fs.readFileSync(new URL('./verification/reference.json',import.meta.url)))
assert.deepEqual(cfg,expectedCfg)
assert.equal(TECH.filter(t=>t.fixed).length,initialResearch?18:0)
assert.equal(months.length,1200)
assert.equal(rows.length,100)
const trace=fs.readFileSync(path('travel.bin'))
let offset=0,decisions=0,alive=cfg.population
for(const row of months){
 const flow=Array(625).fill(0)
 let cross=0,people=0
 for(let i=0;i<row.n;i++){
  const a=trace[offset++],v=trace[offset++]
  if(a===255){assert.equal(v,255);continue}
  assert(a<25&&v%32<25&&v<128)
  flow[a*25+v%32]++
  people++
  if(a!==v%32)cross++
  if(v<96)decisions++
 }
 assert.deepEqual(flow,row.flow)
 assert.equal(cross,row.cross)
 assert.equal(people,row.alive)
}
assert.equal(offset,trace.length)
for(const r of rows){
 alive+=r.births+r.inflow-r.deaths
 assert.equal(alive,r.alive)
}
assert.equal(decisions,json('runtime').decisions)
assert.equal(decisions,json('verification').decisions)
for(const t of TECH){
 const event=tech.find(e=>e.key===t.key)
 if(!event){assert(t.audit?.stage!==7);continue}
 const m=(event.year-2026)*12+event.month-1
 const log=t.audit.events
 assert.equal(log.at(-1).m,m)
 assert.equal(log.at(-1).step,6)
 assert(log.at(-1).value>=log.at(-1).expense)
 assert(log.findLast(e=>e.step===5).actor!==t.audit.author)
 for(const dep of t.needs)assert(TECH.find(d=>d.key===dep).audit.events.at(-1).m<log[0].m)
}
if(experimental){
 const proposals=json('proposals')
 assert.equal(proposals.length,TECH.filter(t=>!t.fixed).length)
 for(const {t,ballots} of proposals)assert(ballots.some(([id,title])=>id===t.author&&title===t.title))
 console.log('Experiment:',outputDir,'(structural checks only)')
}
if(!experimental)for(const [name,expected] of Object.entries(reference.sha256)){
 const actual=createHash('sha256').update(fs.readFileSync(path(name))).digest('hex')
 assert.equal(actual,expected,name)
}
console.log('PASS',{alive,decisions,approved:tech.length,files:experimental?0:Object.keys(reference.sha256).length})
