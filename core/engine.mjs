import {roles,base} from './content.mjs'
const DAY=86400000, uid=()=>crypto.randomUUID()
function fail(message,status=400){throw Object.assign(new Error(message),{status})}
const valid=(str,max=180)=>{if(typeof str!=='string'||!str.trim()||str.trim().length>max)fail('Enter between 1 and '+max+' characters.');return str.trim()}
const one=(list,id)=>list.find(v=>v.id===id)??fail('Item unavailable. Refresh and try again.',404)
function code(){return Array.from(crypto.getRandomValues(new Uint8Array(20)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('').match(/.{5}/g).join('-')}
async function digest(key){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key.trim().toUpperCase().replace(/[ -]/g,'')))),c=>c.toString(16).padStart(2,'0')).join('')}
function learner(id,name,hotel,track,start){
 return {id,name,hotel,track,start,results:{},observations:[{id:uid(),title:track==='Housekeeping'?'Observe a room inspection and handoff':'Observe a complete arrival and handoff',done:0}],signed:0,followed:0,reviewNote:'',coaching:[],active:true}
}
function seed(t){
 const hotels=[
 {id:'p1',name:'Motel 6',system:'HotelKey',confirmed:false},
 {id:'p2',name:'Super 8',system:'SynXis',confirmed:false},
 {id:'p3',name:'Unknown hotel 3',system:'',confirmed:false},
 {id:'p4',name:'Unknown hotel 4',system:'',confirmed:false}]
 const staff=[learner('e1','Alex Rivera','p1','Front desk',t-4*DAY),learner('e2','Jamie Lee','p1','Housekeeping',t-7*DAY),learner('e3','Morgan Ellis','p2','Front desk',t-18*DAY),learner('e4','Taylor Jones','p2','Shift lead',t-DAY)]
 const db={hotels,staff,keys:{},guides:[{id:'g1',hotel:'p1',title:'Early arrival',body:'Check the room type and inspection status first. A supervisor must approve entry before the regular arrival time. Confirm the decision in the hotel system.',live:true},{id:'g2',hotel:'p1',title:'Room handoff',body:'Record the room, open issue and person responsible for the next step. Request inspection before release.',live:true},{id:'g3',hotel:'p2',title:'Inspection status',body:'Check the approved inspection record before assigning a room. Ask the shift lead if the status is unclear.',live:true}],lessons:[],questions:[{id:'q1',hotel:'p1',staff:'e1',question:'If a king room is ready before check-in time, can I release it myself?',created:t-3600000}],events:[]}
 for(const e of staff.slice(0,3)){
  for(const m of plan(db,e)){
   if(e.id==='e1'&&m.id==='arrival')continue
   e.results[m.id]={attempts:1,first:true,passed:t-2*DAY}
  }
  if(e.id==='e3'){e.observations[0].done=t-11*DAY;e.signed=t-10*DAY;e.coaching.push({at:e.signed,minutes:20});for(const r of Object.values(e.results))r.passed=t-12*DAY}
 }
 return db
}
const plan=(d,e)=>[...base,...d.lessons].filter(x=>x.live&&(!x.hotel||x.hotel===e.hotel)&&x.tracks.includes(e.track))
const publicUnit=({answer,reason,steps,...unit})=>({...unit,steps:steps?.map(({question,choices,layout})=>({question,choices,layout}))})
function progress(d,e,now){
 const units=plan(d,e), passed=units.filter(m=>e.results[m.id]?.passed).length,observed=!!e.observations.length&&e.observations.every(o=>o.done)
 const status=e.signed?'Signed off':passed<units.length?(passed?'In training':'New hire'):observed?'Ready for review':'Observation due'
 const reviewAt=e.signed?e.signed+7*DAY:0
 return {...e,passed,total:units.length,observed,status,reviewAt,followUp:!!(reviewAt&&now>=reviewAt&&!e.followed),plan:units.map(m=>m.id)}
}
const log=(d,t,hotel,action)=>{d.events.unshift({id:uid(),at:t,hotel,action});d.events=d.events.slice(0,500)}
function visible(d,id,now){
 const manager=id==='manager',e=manager?null:one(d.staff,id)
 if(e&&!e.active)fail('This login has been deactivated.',401)
 const {keys,...state}=d
 if(manager)return {...state,role:'manager',now,units:[...base,...d.lessons],staff:d.staff.map(e=>({...progress(d,e,now),hasCode:!!keys[e.id]}))}
 return {role:'employee',now,me:progress(d,e,now),hotel:one(d.hotels,e.hotel),guides:d.guides.filter(x=>x.live&&x.hotel===e.hotel),questions:d.questions.filter(x=>x.staff===id&&x.hotel===e.hotel),units:plan(d,e).map(publicUnit)}
}
const clearSign=e=>{e.signed=0;e.followed=0;e.reviewNote=''}
async function manage(d,b,now){
 const e=()=>one(d.staff,b.id),hotel=()=>one(d.hotels,b.hotel),track=()=>roles.includes(b.track)?b.track:fail('Choose a role.')
 async function issue(emp){const key=code();d.keys[emp.id]=await digest(key);return {key,name:emp.name}}
 switch(b.action){
  case 'hotel':{
   const h={name:valid(b.name,80),system:b.system?valid(b.system,80):'',confirmed:b.confirmed===true&&!!b.system,id:b.id||uid()}
   if(b.id)Object.assign(one(d.hotels,b.id),h);else d.hotels.push(h)
   log(d,now,h.id,'Property saved · '+h.name);return {id:h.id}
  }
  case 'add':{
   const start=new Date(b.start+'T12:00:00Z').getTime()
   if(!Number.isFinite(start)||start>now+DAY)fail('Check the start date.')
   const x=learner(uid(),valid(b.name,60),hotel().id,track(),Math.min(now,start))
   d.staff.push(x);log(d,now,x.hotel,'Added '+x.name);return issue(x)
  }
  case 'rotate': {const x=e();if(!x.active)fail('Restore access first.');log(d,now,x.hotel,'Reissued access for '+x.name);return issue(x)}
  case 'archive': {const x=e(); x.active=!x.active;delete d.keys[x.id];log(d,now,x.hotel,(x.active?'Restored ':'Archived ')+x.name);return x.active?issue(x):{}}
  case 'assign':{const x=e();x.observations.push({id:uid(),title:valid(b.title),done:0});clearSign(x);log(d,now,x.hotel,'Assigned observation · '+x.name);break}
  case 'observe':{
   const x=e(),obs=one(x.observations,b.obs)
   if(obs.done){obs.done=0;clearSign(x)}
   else {obs.done=now;const m=Number(b.minutes);if(!Number.isInteger(m)||m<1||m>720)fail('Enter 1 to 720 minutes.');x.coaching.push({minutes:m,at:now})}
   log(d,now,x.hotel,(obs.done?'Observed ':'Reopened observation for ')+x.name);break
  }
  case 'sign':{
   const x=e(),p=progress(d,x,now)
   if(!x.active||x.signed||!p.observed||p.passed!==p.total||b.confirm!==true)fail('Confirm all required work and supervised observations first.')
   x.signed=now;log(d,now,x.hotel,'Signed off · '+x.name);break
  }
  case 'revoke':{const x=e();clearSign(x);log(d,now,x.hotel,'Reopened training · '+x.name);break}
  case 'follow':{const x=e();if(!progress(d,x,now).followUp)fail('Review is not due.');x.followed=now;x.reviewNote=valid(b.note,300);log(d,now,x.hotel,'Completed follow-up · '+x.name);break}
  case 'reply':{const q=one(d.questions,b.id);q.answer=valid(b.answer,1500);q.replied=now;q.firstReply??=now;log(d,now,q.hotel,'Answered a staff question');break}
  case 'guide':{
   const g={id:b.id||uid(),hotel:hotel().id,title:valid(b.title,90),body:valid(b.body,2000),live:b.live===true}
   if(b.id)Object.assign(one(d.guides,b.id),g);else d.guides.unshift(g)
   log(d,now,g.hotel,'Saved procedure · '+g.title);break
  }
  case 'lesson':{
   const l={id:b.id||uid(),kind:'lesson',tracks:[track()],hotel:hotel().id,title:valid(b.title,90),reading:valid(b.reading,2000),question:valid(b.question,400),choices:[0,1,2].map(i=>valid(b.choices?.[i],200)),answer:b.answer,reason:valid(b.reason,450),live:b.live===true}
   if(![0,1,2].includes(l.answer)||new Set(l.choices).size!==3)fail('Provide three different answers and select the correct one.')
   const prev=b.id?one(d.lessons,b.id):null
   if(b.from){const q=one(d.questions,b.from);if(!q.answer||q.hotel!==l.hotel)fail('Check the property and reply first.');q.lesson=l.id}
   for(const x of d.staff){
    const matches=a=>a?.live&&a.hotel===x.hotel&&a.tracks.includes(x.track)
    if(matches(prev)||matches(l)){delete x.results[l.id];if(matches(l))clearSign(x)}
   }
   if(prev)Object.assign(prev,l);else d.lessons.unshift(l)
   log(d,now,l.hotel,(l.live?'Published exercise · ':'Saved draft · ')+l.title);break
  }
  default:fail('Manager action unavailable.',403)
 }
}
function learn(d,id,b,now){
 const x=one(d.staff,id)
 if(!x.active)fail('Sign in again.',401)
 if(b.action==='ask'){
  d.questions.unshift({id:uid(),staff:id,hotel:x.hotel,question:valid(b.question,400),created:now})
  log(d,now,x.hotel,'New question · '+x.name);return
 }
 if(b.action!=='answer')fail('This action requires a manager.',403)
 const m=one(plan(d,x),b.id),lab=m.kind==='practice',r=x.results[m.id]??={attempts:0}
 const i=lab?(r.step||0):0
 if((b.step??0)!==i)fail('Step changed. Refresh this exercise.',409)
 const check=lab?m.steps[i]:m
 if(!Number.isInteger(b.choice)||!check.choices[b.choice])fail('Choose one answer.')
 const correct=check.answer===b.choice
 r.first??=correct
 if(!correct){if(!r.attempts&&!r.passed)r.first=false;r.misses=(r.misses||0)+1;r.skill=check.skill||m.id;r.tip=check.reason;r.step=0;r.attempts++;r.lastWrong=now
  log(d,now,x.hotel,'Practice requested · '+x.name+' · '+m.title)
 }else if(lab&&i<m.steps.length-1){r.step=i+1;return {next:true}}
 else{r.attempts++;r.passed??=now;r.tip='';r.step=0;r.checked=now
  log(d,now,x.hotel,'Completed · '+x.name+' · '+m.title)}
 return {correct,feedback:check.reason}
}
export async function operate(store,account,b,now=Date.now()){
 if(!account)fail('Open Stayline with the account that owns this demo.',401)
 if(!b||typeof b.action!=='string')fail('Request missing.')
 let rec=await store.load(account)
 if(b.action==='status')return {initialized:!!rec}
 if(b.action==='prepare'||b.action==='setup'){
  if(rec)fail('Sign in with your existing code.',409)
  if(b.action==='prepare')return {issued:{manager:code(),employee:code()}}
  const {manager,employee}=b.issued||{}
  const wellFormed=x=>typeof x==='string'&&/^[A-HJ-NP-Z2-9]{5}(-[A-HJ-NP-Z2-9]{5}){3}$/.test(x)
  if(!wellFormed(manager)||!wellFormed(employee)||manager===employee)fail('Generate a new pair of sign-in codes.')
  const d=seed(now)
  d.keys.manager=await digest(manager);d.keys.e1=await digest(employee)
  if(!await store.create(account,JSON.stringify(d)))fail('Workspace already set up.',409)
  return {data:visible(d,"manager",now),revision:1,initialized:true}
 }
 if(!rec||typeof b.code!=='string'||b.code.length>60)fail('Check your personal code and try again.',401)
 const d=JSON.parse(rec.payload),h=await digest(b.code)
 const id=Object.keys(d.keys).find(k=>d.keys[k]===h)
 if(!id)fail('Check your personal code and try again.',401)
 if(b.action==='read')return {data:visible(d,id,now),revision:rec.revision}
 if(b.revision!==rec.revision)fail('The workspace was updated. Refresh and try again.',409)
 const info=id==='manager'?await manage(d,b,now):learn(d,id,b,now)
 if(!await store.save(account,rec.revision,JSON.stringify(d)))fail('A teammate saved a change. Refresh before retrying.',409)
 return {info,data:visible(d,id,now),revision:rec.revision+1}
}
