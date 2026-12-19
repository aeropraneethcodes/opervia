import test from 'node:test'
import assert from 'node:assert/strict'
import {operate} from './core/engine.mjs'
const start=Date.UTC(2026,11,19,12)
async function fixture(){
 const db=new Map()
 const store={
  load:id=>db.get(id),
  create:(id,payload)=>!db.has(id)&&!!db.set(id,{payload,revision:1}),
  save:(id,v,payload)=>db.get(id).revision===v&&!!db.set(id,{payload,revision:v+1})
 }
 const run=(code,action,rest={},time=start,account='owner')=>operate(store,account,{code,action,revision:db.get(account)?.revision,...rest},time)
 const {issued}=await run('','prepare')
 assert.equal((await run('','status')).initialized,false)
 const {data}=await run('','setup',{issued})
 const mgr=(...args)=>run(issued.manager,...args), emp=(...args)=>run(issued.employee,...args)
 return {run,issued,data,mgr,emp,db}
}
test('First use, separate identities, invalid login, no duplicate setup',async()=>{
 const {run,issued,data,db}=await fixture()
 assert.equal(data.role,'manager')
 assert.deepEqual(data.hotels.map(h=>h.name),['Motel 6','Super 8','Unknown hotel 3','Unknown hotel 4'])
 assert(!data.keys && !db.get('owner').payload.includes(issued.employee))
 await assert.rejects(run('','setup',{issued}),{status:409})
 await assert.rejects(run('bad','read'),{status:401})
 await assert.rejects(run(issued.manager,'read',{},start,'different-owner'),{status:401})
})
test('No management access, draft, answers or other employee records in employee view',async()=>{
 const {emp,mgr}=await fixture()
 await mgr('guide',{hotel:'p1',title:'Draft',body:'Internal',live:false})
 const {data}=await emp('read',{role:'manager'})
 assert.equal(data.role,'employee')
 assert(!data.staff&&!data.keys&&!data.events&&!data.hotels)
 assert(data.guides.every(g=>g.hotel==='p1'&&g.live))
 assert(data.units.every(m=>!('answer'in m)&&!('reason'in m)&&(!m.steps||m.steps.every(s=>!('answer'in s)))))
 for(const act of ['revoke','sign','guide','add','hotel','rotate','follow','archive','observe','lesson','assign','reply'])await assert.rejects(emp(act,{id:'e1',role:'manager'}),{status:403})
 await assert.rejects(emp('answer',{id:'release',choice:0}),{status:404})
})
test('Case retry, observation, manager review, delayed follow-up',async()=>{
 const {mgr,emp,data}=await fixture()
 const check=(step,choice)=>emp('answer',{id:'arrival',step,choice})
 const sign=()=>mgr('sign',{id:'e1',confirm:true})
 await assert.rejects(sign())
 await check(0,1)
 await assert.rejects(check(0,1),{status:409})
 const wrong=await check(1,0)
 assert.equal(wrong.info.correct,false)
 assert.equal(wrong.data.me.results.arrival.step,0)
 await check(0,1);await check(1,2)
 const r=await check(2,0)
 assert(r.info.correct&&!r.data.me.results.arrival.first)
 await assert.rejects(sign())
 await mgr('observe',{id:'e1',obs:data.staff[0].observations[0].id,minutes:5})
 assert.equal((await sign()).data.staff[0].status,'Signed off')
 await assert.rejects(mgr('follow',{id:'e1',note:'Too early'}))
 const checkIn=await mgr('follow',{id:'e1',note:'Observed a handoff'},start+7*86400000)
 assert(checkIn.data.staff[0].followed)
})
test('Questions become approved exercises for the intended role and property only',async()=>{
 const {mgr,emp,data}=await fixture()
 await emp('ask',{question:'Can I release this room?',staff:'e2'})
 const q=(await mgr('read')).data.questions[0]
 assert.equal(q.staff,'e1')
 await mgr('reply',{id:q.id,answer:'Ask your supervisor.'})
 const b={from:q.id,hotel:'p1',track:'Front desk',title:'Approval',question:q.question,reading:'Ask first.',choices:['Yes','No','Maybe'],answer:1,reason:'Review the approval rule.'}
 await mgr('lesson',b)
 assert(!(await emp('read')).data.units.some(x=>x.title==='Approval'))
 await assert.rejects(mgr('lesson',{...b,hotel:'p2'}))
 const id=(await mgr('read')).data.lessons[0].id
 const result=(await mgr('lesson',{...b,id,live:true})).data
 assert.deepEqual(result.staff.map(e=>e.total-data.staff.find(x=>x.id===e.id).total),[1,0,0,0])
 assert.equal((await emp('answer',{id,choice:1})).info.correct,true)
 await mgr('lesson',{...b,id,live:true,reading:'Amended'})
 assert(!(await emp('read')).data.me.results[id])
 assert(result.staff[2].signed)
})
test('New property and employee, role plan, revoked codes, stale edits and archive',async()=>{
 const {run,mgr}=await fixture()
 const h=await mgr('hotel',{name:'Demo North'})
 await assert.rejects(mgr('hotel',{name:'Stale',revision:1}),{status:409})
 const hire=await mgr('add',{name:'Sam',hotel:h.info.id,start:'2026-12-18',track:'Housekeeping'})
 const staff=(await run(hire.info.key,'read')).data
 assert.equal(staff.hotel.name,'Demo North')
 assert(staff.units.some(m=>m.id==='release')&&!staff.units.some(m=>m.id==='arrival'))
 const id=staff.me.id
 const rotate=await mgr('rotate',{id})
 await assert.rejects(run(hire.info.key,'read'),{status:401})
 await mgr('archive',{id})
 await assert.rejects(run(rotate.info.key,'read'),{status:401})
})
