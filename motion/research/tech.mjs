import {initialResearch} from '../config/scenario.mjs'
import {review} from './review.mjs'
import {seeds} from './seeds.mjs'
const names=['AI 주치의','자율주행 택시','저궤도 위성 인터넷','주 4일제 업무 자동화','하늘을 나는 자동차','핵융합 발전','달 기지','노화 지연 치료','우주 엘리베이터','화성 정착촌','기후 조절 위성','뇌·컴퓨터 연결','100층 수직 농장','수명 연장 연구','서울–부산 하이퍼루프','궤도 호텔','해상 도시','성간 탐사선']
export const TECH=(initialResearch?seeds:[]).map((s,i)=>({...s,title:names[i],originalCost:s.cost,cost:Math.ceil(Math.sqrt(2*s.cost)),fixed:true}))
// Each capability opens new design choices in compatible application areas.
const branches=[
 ['aiDoctor','웨어러블','health work social','보행 보조기|수면 코치|수어 통역 장갑|산업용 근력 보조복|열사병 경보 밴드'],
 ['autoTaxi','자율주행','move city work','도로 보수차|이동식 도서관|제설 로봇|산악 구조차|야간 순찰 로봇'],
 ['satNet','위성 연동','city energy move','산불 조기 경보망|태양광 발전량 지도|홍수 대피 표지판|해류 관측 부표|해상 조난 탐지기'],
 ['fourDay','협업 로봇용','work health social','촉각 피부|동작 학습 장갑|음성 지시 모듈|충돌 방지 관절|시선 추적 카메라'],
 ['flying','공중 이동식','move health city','응급 처치실|산불 진화 장치|교량 검사기|공기질 관측소|재난 통신 기지국'],
 ['fusion','고출력','energy work space','해수 담수화 플랜트|플라스마 폐기물 처리기|무선 송전탑|초전도 전력 저장소|달 암석 용융로'],
 ['moonBase','달 표면용','space city energy','먼지 차단막|얼음 채굴기|방사선 대피소|지하 탐사차|야간 축열 벽돌'],
 ['longevity','고령자용','health social move','균형 보정 신발|계단 이동 의자|청각 보조 안경|낙상 알림 바닥재|기억 보조 수첩'],
 ['elevator','궤도 수송용','space move work','자기 부상 승강기|케이블 복구 로봇|무중력 화물함|전력 회수 브레이크|진동 흡수 소재'],
 ['mars','화성 기지용','space city energy','모래폭풍 차폐막|이산화탄소 회수기|물 순환 샤워실|압력 복원 외벽|지하 농장 조명'],
 ['climate','기후 적응형','energy city','변색 창문|증발 냉각 지붕|빗물 저장 보도블록|도시 바람길 제어벽|그늘막 발전소'],
 ['bci','신경 신호 제어','social health work','무음 대화 키보드|의수|전동 휠체어|가상 악기|원격 작업 로봇'],
 ['farm','실내 농장용','city energy work','과실 수확 로봇|수분 매개 드론|폐열 난방관|안개 관수기|파장 조절 조명'],
 ['ageless','장기 돌봄용','health social','동행 로봇|촉각 통화 단말기|재활 운동 거울|스마트 식기|수면 감지 침대'],
 ['hyperloop','진공관 수송용','move energy work','비상 격리문|자동 환승 캡슐|자기 베어링|누설 감지 필름|회생 발전 코일'],
 ['orbit','무중력 환경용','space social health','운동복|수면 캡슐|물방울 회수기|회전식 식탁|공간 음향 헤드셋'],
 ['seaCity','해상 도시용','city energy move','파력 발전 부두|부유식 학교|염분 차단 도료|해저 대피 터널|조류 발전기'],
 ['star','심우주용','space energy social','광자 돛|항성 위치 나침반|지연 통신 중계기|동면실 전력 관리기|자가 수리 안테나']
].map(([key,prefix,fields,items])=>({key,prefix,fields:fields.split(' '),items:items.split('|')}))
const traits={health:'생체 감응형',move:'자율 이동형',work:'자가 진단형',social:'개인 맞춤형',energy:'전력 자립형',space:'극한 환경용',city:'모듈 조립식'}
export const DEMAND={health:p=>.3+p.old,move:p=>.4+p.crowd,work:p=>.3+p.stress,social:p=>.25+p.lonely,energy:p=>.4+p.crowd,space:p=>p.open,city:p=>.35+p.crowd}
export const researchRate=(share,stress,n,mult)=>mult*share/.15*(1-stress/200)*(1+.04*Math.min(n,18))*3/12
export class Lab{
 unlocked=new Set()
 progress={}
 rounds=[]
 effects={relief:0,life:0,contact:0}
 propose(w,draw){
  if(w.m%24)return
  const fields=Object.keys(DEMAND),freq=fields.map(f=>TECH.filter(t=>!t.fixed&&t.field===f).length)
  const options=new Map(),ballots=[]
  const available=branches.filter(b=>!initialResearch||w.has(b.key)).map(b=>({...b,items:b.items.filter(item=>!TECH.some(t=>t.item===item))})).filter(b=>b.items.length)
  const choices=fields.map(f=>available.filter(b=>b.fields.includes(f)))
  const donors=fields.map(f=>TECH.filter(t=>!t.fixed&&w.has(t.key)&&t.field!==f))
  const pick=a=>a[Math.floor(draw()*a.length)]
  for(let i=0;i<w.n;i++)if(w.alive[i]&&w.action[i]===2&&available.length){
   const scores=[w.age[i]/60,w.loc?.[i]!==w.dist[i]?1:.3,w.stress[i]/30,w.lone[i]/60,w.cons[i],w.open[i],w.extra[i]]
   let best=-1,index
   scores.forEach((v,k)=>{if(!choices[k].length)return
    const score=(v+.25)*draw()/(1+freq[k]);if(score>best){best=score;index=k}})
   const field=fields[index],b=pick(choices[index]),item=pick(b.items)
   const donor=donors[index].length&&draw()<w.open[i]+.22?pick(donors[index]):null
   const title=(donor?traits[donor.field]+' ':'')+b.prefix+' '+item
   if(!options.has(item))options.set(item,{item,votes:0,variants:new Map()})
   const o=options.get(item)
   o.votes++
   if(!o.variants.has(title))o.variants.set(title,{title,field,author:i,needs:[...(initialResearch?[b.key]:[]),...(donor?[donor.key]:[])],support:0})
   o.variants.get(title).support++
   ballots.push([i,title])
  }
  const ranked=[...options.values()].map(({item,votes,variants})=>{
   const designs=[...variants.values()]
   // Select a submitted design by lottery weighted by support for each variant.
   let roll=draw()*votes
   return {item,votes,...designs.find(d=>(roll-=d.support)<0)}
  }).sort((a,b)=>b.votes-a.votes)
  if(!ranked.length)return
  const winner=pick(ranked.filter(t=>t.votes===ranked[0].votes))
  const t={...winner,key:'r'+(this.rounds.length+1),m:w.m,cost:1+winner.needs.length+Math.floor(draw()*2),fixed:false}
  TECH.push(t)
  this.rounds.push({m:w.m,t,ranked,ballots})
 }
 month(rate,pain,w){
  const total=Object.values(this.staff).reduce((a,b)=>a+b,0), done=[]
  for(const t of TECH)if(this.staff[t.key]){
   const k=t.key
   this.progress[k]=(this.progress[k]||0)+rate*this.staff[k]/total
   if(review(w,t,this,TECH,pain)){
    this.unlocked.add(k);done.push(t)
    if(t.field==='health')this.effects.life+=.75
    if(t.field==='work')this.effects.relief++
    if(['social','move'].includes(t.field))this.effects.contact+=.04
   }
  }
  return done
 }
}
