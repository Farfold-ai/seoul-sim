// All quantities are synthetic, normalized indices, not engineering measurements.
const plans={
 aiDoctor:['진료 대기','증상 분류로 우선순위 배정','처리 용량'],
 autoTaxi:['야간 이동 공백','수요에 따라 무인차 배차','충전 용량'],
 satNet:['통신 사각지대','위성 사이 신호 중계','대역폭'],
 fourDay:['업무 과부하','반복 작업 자동 배정','처리 용량'],
 flying:['도로 정체','전기 추진으로 수직 이착륙','추력 대비 중량'],
 fusion:['전력 부족','고온 플라스마 가둠','출력 대비 소모 전력'],
 moonBase:['달에서의 보급 부족','물과 공기 순환','자원 회수량'],
 longevity:['노화에 따른 기능 저하','기능 변화 장기 추적','관찰 용량'],
 elevator:['궤도 운송 비용','인장 케이블 승강','인장 강도'],
 mars:['화성 물 부족','얼음 회수 및 재순환','급수 용량'],
 climate:['도심 폭염','위성 관측에 따른 일사 조절','열 제거량'],
 bci:['의사 표현 제약','신경 신호를 문자로 변환','신호 대 잡음'],
 farm:['경작지 부족','층별 조명과 관수 순환','광 공급량'],
 ageless:['고령기 기능 저하','장기 건강 추적과 돌봄 조율','돌봄 용량'],
 hyperloop:['장거리 이동 지연','저압 관 속 자기 부상','제동 여유'],
 orbit:['체류 공간 부족','모듈식 궤도 거주실','산소 공급량'],
 seaCity:['가용 토지 부족','부유 모듈 연결','부력 대비 하중'],
 star:['항성 간 거리','고효율 장거리 추진','추진 에너지']
}
const problems={move:'이동 제약',space:'보급 제약',health:'돌봄 공백',energy:'에너지 손실',work:'작업 부담',social:'소통 제약',city:'도시 기반 시설 부족'}
const round=x=>+x.toFixed(4)
export function review(w,t,lab,tech,pain){
 const m=w.m,lead=lab.lead[t.key],score=lab.progress[t.key]
 if(!t.audit){
  const author=t.author??lead
  const [problem,principle,limit]=plans[t.key]??[problems[t.field],t.needs.length?t.needs.map(k=>tech.find(d=>d.key===k).title).join(' + ')+' → '+t.item:t.title,'공급 용량']
  t.audit={author,problem,principle,limit,stage:2,attempt:0,load:.78+.018*t.cost,capacity:.86+.24*w.open[author],budget:1+.25*w.cons[author],events:[{m:t.m??m,step:1,actor:author,detail:problem+' · '+principle}]}
 }
 const a=t.audit
 if(a.stage===0||score<a.next)return false
 const event=(step,actor,detail,values={})=>a.events.push({m,step,actor,detail,...values})
 const fail=reason=>{a.failure=reason;a.stage=4}
 if(a.stage===2){
  const need=a.load*1.04
  const ok=a.capacity>=need&&a.budget>=a.load
  event(2,lead,a.limit+' '+round(a.capacity)+' / 필요 '+round(need)+' · 예산 '+round(a.budget)+' / 자원 '+round(a.load),{ok})
  if(!ok)fail('자원 여유 부족')
  else {a.stage=3;a.next=Math.max(t.cost,score+.03*t.cost)}
 }else if(a.stage===3||a.stage===5){
  const external=a.stage===5
  let actor=lead
  if(external){
   actor=-1
   for(let j=1;j<w.n;j++){
    const i=(lead+j)%w.n
    if(w.alive[i]&&w.action[i]===2&&i!==a.author&&!a.events.some(e=>e.actor===i)&&w.loc[i]!==w.loc[lead]){actor=i;break}
   }
   if(actor<0)return false
  }
  // Reviewer uses a separate, more demanding set of load cases.
  const loads=external?[1.05,1.13,1.21,1.28]:[.85,1,1.1,1.17]
  const ratios=loads.map(x=>a.capacity/(a.load*x*(1+.045*w.cons[actor])))
  const worst=Math.min(...ratios),ok=worst>=1
  event(a.stage,actor,'부하 4종 · 최저 공급/수요 '+round(worst)+' / 기준 1',{loads,ratios,ok})
  if(!ok)fail(external?'검증 부하 초과':'실험 부하 초과')
  else if(external){a.stage=6;a.reviewer=actor}
  else {a.stage=4;a.failure=null}
 }else if(a.stage===4){
  if(a.failure){
   if(a.attempt>=3){event(4,lead,'재설계 한도 초과 · 보류',{ok:false});a.stage=0;return false}
   a.attempt++
   a.capacity*=1.09+.08*w.open[lead]
   a.load*=.94
   a.budget*=1.04
   event(4,lead,a.failure+' · 용량 '+round(a.capacity)+' · 요구량 '+round(a.load),{retry:true})
   a.next=score+.08*t.cost;a.stage=2
  }else{event(4,lead,'실험 통과 · 설계 유지');a.stage=5}
 }else if(a.stage===6){
  const demand={health:pain.old,move:pain.crowd,city:pain.crowd,energy:pain.crowd,space:pain.open,work:pain.stress,social:pain.lonely}[t.field]
  const expense=(a.load+.07*a.attempt+.012*t.cost)/a.budget
  const value=.90+.32*demand+.12*w.extra[lead]
  const ok=value>=expense
  event(6,lead,'효용 '+round(value)+' / 비용 '+round(expense),{value,expense,ok})
  if(!ok)fail('효용 대비 비용 과다')
  else {a.stage=7;return true}
 }
 return false
}
