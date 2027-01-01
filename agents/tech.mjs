export const researchRate=(share,stress,n,speed)=>speed*(share/0.18)*(1-stress/200)*(1+0.04*n)*3/12
export class Lab{
 base=['환경 센서','무선 통신','공유 지도','소형 모터','배터리','음성 인식','전자 일정표','건강 기록','위치 측정','자동 제어']
 proposals=[]
 propose(w,draw){
  const pool=this.base.map((_,i)=>[i]).concat(this.projects.filter(t=>t.done&&t.parts.length<4).map(t=>t.parts))
  const votes=new Map()
  for(let i=0;i<w.n;i++)if(w.alive[i]&&w.action[i]===2){
   const left=pool[Math.floor(draw()*pool.length)]
   const right=pool[Math.floor(draw()*pool.length)]
   const parts=[...new Set([...left,...right])].sort((a,b)=>a-b)
   if(parts.length<=Math.max(left.length,right.length)||parts.length>4)continue
   const scores=[.1+w.stress[i]/35,.1+w.lone[i]/60,.1+w.age[i]/100]
   const roll=draw()*(scores[0]+scores[1]+scores[2])
   const effect=roll<scores[0]?'relief':roll<scores[0]+scores[1]?'contact':'life'
   const key=effect+'-'+parts.join('-')
   if(this.projects.some(t=>t.key===key))continue
   if(!votes.has(key))votes.set(key,{key,effect,parts,left,right,author:i,votes:0})
   votes.get(key).votes++
  }
  const winner=[...votes.values()].sort((a,b)=>b.votes-a.votes)[0]
  if(!winner)return
  this.proposals.push({year:w.year,...winner})
  if(this.projects.filter(t=>!t.done).length>=3)return
  const {effect,parts,author}=winner
  const title=parts.map(j=>this.base[j]).join('·')+' 기반 '+({relief:'업무 보조',contact:'이웃 연결',life:'건강 관리'})[effect]
  this.projects.push({...winner,title,who:'주민 '+author,proposed:w.year,cost:5+parts.length*3,progress:0,gain:({relief:1,contact:.035,life:.75})[effect]})
 }
 unlocked=new Set()
 projects=[]
 effects={relief:0,contact:0,life:0}
 month(rate,p){
  const open=this.projects.filter(t=>!t.done)
  const demand=t=>0.15+({contact:p.lonely,relief:p.stress,life:p.old})[t.effect]
  const total=open.reduce((s,t)=>s+demand(t),0)
  const done=[]
  for(const t of open){
   t.progress+=rate*demand(t)/total
   if(t.progress>=t.cost){
    t.done=true
    this.unlocked.add(t.key)
    t.completed=this.monthIndex
    this.effects[t.effect]=Math.min(({relief:7,contact:.35,life:9})[t.effect],this.effects[t.effect]+t.gain)
    done.push(t)
   }
  }
  this.monthIndex++
  return done
 }
 monthIndex=0
}
