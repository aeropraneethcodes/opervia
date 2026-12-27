'use client'
import React,{useState,useEffect,useRef,useMemo} from 'react'
import {KeyRound,Eye,EyeOff,Copy,Download,Building2,UsersRound,LayoutDashboard,BookOpen,BookOpenCheck,MessageSquare,ChartColumn,LogOut,Plus,Check,CheckCheck,X,Search,Menu,Clock3,RefreshCw,ClipboardCheck,LockKeyhole,Hotel,NotebookText,GraduationCap,PanelTop,Play,CalendarCheck,UserRound,TriangleAlert,CircleHelp,SquarePen,History,MapPin,BellRing,Archive,Layers,Printer,CheckCircle2,FileText} from 'lucide-react'

const tracks=['Front desk','Housekeeping','Shift lead']
const day=86400000
const date=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'})
const fmt=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const initials=name=>name.split(/\s+/).map(n=>n[0]).join('').slice(0,2).toUpperCase()
const avg=a=>a.length?a.reduce((v,n)=>v+n,0)/a.length:0
const duration=ms=>ms<60000?'<1 min':ms<3600000?Math.round(ms/60000)+' min':ms<day?(ms/3600000).toFixed(1)+' hr':(ms/day).toFixed(1)+' days'
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2})
const MGR=[['Overview',LayoutDashboard],['Team',UsersRound],['Properties',Building2],['Training',GraduationCap],['Procedures',BookOpen],['Inbox',MessageSquare],['Workforce analytics',ChartColumn],['Activity',History]]
const EMP=[['My shift',LayoutDashboard],['My training',GraduationCap],['Practice lab',PanelTop],['Procedures',BookOpen],['Ask a manager',MessageSquare],['My progress',ChartColumn]]
function saveFile(file,txt){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download=file;a.href=u;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function Brand(){return <div className="brand"><img src="/favicon.svg" width="39" height="39" alt=""/>Stayline</div>}
function Code({title,value}){const [copied,set]=useState(false);return <div className="code"><strong>{title}</strong><div><code>{value}</code><button className="icon" aria-label={'Copy '+title} onClick={async()=>{try{await navigator.clipboard.writeText(value);set(true);setTimeout(()=>set(false),1800)}catch{window.prompt('Copy the code',value)}}}>{copied?<Check/>:<Copy/>}</button></div></div>}
function Login({api,busy,error,initialized,issued,onLogin}){
 const [code,set]=useState(''),[show,toggle]=useState(false),[saved,ack]=useState(false)
 return <main className="login">
 <section className="loginPanel"><Brand/><div className="loginForm">
 {issued?<><h1>Save your codes</h1><p>Each code opens a different workspace. Keep the manager code private. Save both before opening the manager workspace. That activates them.</p>
 <Code title="Manager" value={issued.manager}/><Code title="Employee · Alex Rivera" value={issued.employee}/>
 <button className="textbtn" onClick={()=>saveFile('Stayline-private-codes.txt','Private Stayline demo sign-ins\n\nManager\n'+issued.manager+'\n\nEmployee · Alex Rivera\n'+issued.employee+'\n\nKeep this file private. Use codes only for this demo.\n')}><Download/>Save both codes</button>
 <label className="check"><input type="checkbox" checked={saved} onChange={e=>ack(e.target.checked)}/>I saved the codes somewhere private.</label>
 <button className="primary full" disabled={!saved||busy} onClick={()=>onLogin(issued.manager)}>Open manager workspace</button></>:
 initialized===false?<><h1>Welcome to Stayline</h1><p>Set up a hotel training demo with a manager account and a front desk trainee. Each gets a personal sign-in code.</p>
 <div className="init"><div><span><Building2/></span><div><strong>Manager</strong><small>Coach the team and review sign-offs</small></div></div><div><span><GraduationCap/></span><div><strong>Employee</strong><small>Practice the next shift and ask for help</small></div></div></div>
 <button className="primary full" disabled={busy} onClick={()=>api({action:'prepare'})}><KeyRound/>{busy?'Creating accounts…':'Create sign-in codes'}</button>
 <small className="help">Use fictional records during the demo.</small></>:
 <form onSubmit={e=>{e.preventDefault();onLogin(code)}}>
 <h1>{initialized===null?'Stayline':'Welcome back'}</h1><p>{initialized===null?'Opening your training workspace…':'Sign in to your hotel training workspace.'}</p>
 <label htmlFor="personal">Personal access code</label>
 <div className="pass"><KeyRound/><input id="personal" type={show?'text':'password'} value={code} placeholder="Enter your code" autoCapitalize="off" autoComplete="current-password" spellCheck="false" required onChange={e=>set(e.target.value)}/><button type="button" className="icon" aria-label={show?'Hide code':'Show code'} onClick={()=>toggle(!show)}>{show?<EyeOff/>:<Eye/>}</button></div>
 <button type="submit" className="primary full" disabled={busy||initialized===null}>{busy?'Opening workspace…':'Sign in'}</button>
 <details><summary>Need help signing in?</summary><p>Use the code saved during setup. Staff can request a replacement from a manager in Team. Manager codes stay in the original private download.</p></details>
 {initialized===null&&error&&<button type="button" onClick={()=>api({action:'status'})}>Try again</button>}</form>}
 {error&&<div role="alert" className="error">{error}</div>}
 </div><div className="loginFoot"><LockKeyhole/>Private training workspace</div></section>
 <div className="loginImage"><img src="/desk.webp" alt="Brass bell and a green ledger on a hotel reception desk"/></div></main>
}
function Dialog({title,close,children,error}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();close()}} aria-label={title}><div className="dialogTitle"><h2>{title}</h2><button onClick={close} className="icon" aria-label="Close dialog"><X/></button></div>{children}{error&&<div className="error" role="alert">{error}</div>}</dialog>
}
function Field({label,children,...props}){return <label className="field">{label}{children||<input required {...props}/>}</label>}
function ListSelect({label,name,initial,items}){return <Field label={label}><select name={name} required defaultValue={initial}>{items.map(x=><option key={x.id||x} value={x.id||x}>{x.name||x}</option>)}</select></Field>}
function Form({children,submit,label,busy,close}){return <form onSubmit={e=>{e.preventDefault();submit(Object.fromEntries(new FormData(e.currentTarget).entries()))}}>{children}<div className="buttons end"><button type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy}>{busy?'Saving…':label||'Save'}</button></div></form>}
function Progress({e}){return <div className="progress"><progress value={e.passed} max={e.total}/><small>{e.passed}/{e.total}</small></div>}
function State({children,tone}){return <span className={'tag '+(tone||'')}>{children}</span>}
function Badge({e}){return e.followUp?<State tone="amber">Follow-up due</State>:<State tone={e.signed?'green':e.passed===e.total?'amber':e.passed?'blue':''}>{e.status}</State>}
function Person({e,description}){return <div className="person"><span className={'avatar a'+e.name.charCodeAt(0)%4}>{initials(e.name)}</span><div><strong>{e.name}</strong><small>{description||e.track}</small></div></div>}
function Header({title,sub,children}){return <header className="pageHead"><div><h1>{title}</h1>{sub&&<p>{sub}</p>}</div><div className="buttons">{children}</div></header>}
function Panel({title,extra,children,sub,cls=''}){return <section className={'panel '+cls}>{title&&<header><div><h2>{title}</h2>{sub&&<small>{sub}</small>}</div>{extra}</header>}{children}</section>}
function Empty({children}){return <div className="empty">{children}</div>}
function Stat({icon:Icon,label,value,sub}){return <div className="stat"><span><Icon/>{label}</span><b>{value}</b><small>{sub}</small></div>}
function SearchBox({query,change,placeholder}){return <div className="search"><Search/><input type="search" value={query} onChange={e=>change(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></div>}
function matches(q,...values){return values.join(' ').toLowerCase().includes(q.trim().toLowerCase())}
function nameOf(hotels,id){return hotels.find(h=>h.id===id)?.name}
function Row({children,action}){return <div className="row"><div>{children}</div>{action}</div>}
function saveCSV(name,rows){
 const csv=rows.map(row=>row.map(value=>'"'+String(value).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
 saveFile(name,csv)
}
export default function Workspace(){
 const [pack,update]=useState(null),[busy,setBusy]=useState(false),[error,err]=useState(''),[notice,notify]=useState(''),[issued,issue]=useState(null),[initialized,init]=useState(null),[page,setPage]=useState(''),[property,scope]=useState('all'),[dialog,openDialog]=useState(null),[menu,toggle]=useState(false),[active,start]=useState(null),[query,search]=useState('')
 const credential=useRef(''),sending=useRef(false),generation=useRef(0),clock=useRef(null)
 const data=pack?.data,manager=data?.role==='manager'
 function logout(msg=''){generation.current++;credential.current='';update(null);issue(null);scope('all');setPage('');openDialog(null);start(null);search('');toggle(false);notify('');err(msg)}
 const show=(d)=>{err('');openDialog(d)}
 const close=()=>show(null)
 function go(name,target=null){setPage(name);search('');toggle(false);start(target);close();window.scrollTo(0,0)}
 function toast(s){notify(s);clearTimeout(clock.current);clock.current=setTimeout(()=>notify(''),3200)}
 async function api(body,key=credential.current){
  if(sending.current)return
  sending.current=true;setBusy(true);err('')
  const gen=generation.current
  try{
   const res=await fetch('/api/workspace',{method:'POST',headers:{'content-type':'application/json'},cache:'no-store',body:JSON.stringify({...body,code:key,revision:pack?.revision})})
   if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Open Stayline through its private link and try again.')
   const result=await res.json()
   if(generation.current!==gen)return
   if(!res.ok){
    if(res.status===401&&pack)logout(result.error)
    else if(res.status===409){close();err(result.error);if(!pack){init(true);issue(null)}}
    else err(result.error||'Could not save this change.')
    return
   }
   if(result.initialized!==undefined)init(result.initialized)
   if(result.issued)issue(result.issued)
   if(result.data){
    if(!pack){credential.current=key;issue(null);setPage(result.data.role==='manager'?'Overview':'My shift')}
    update({data:result.data,revision:result.revision})
   }
   return result
  }catch(ex){err('Connection interrupted. Reopen the private link or refresh and try again.')}finally{sending.current=false;setBusy(false)}
 }
 useEffect(()=>{api({action:'status'})},[])
 useEffect(()=>{
  if(!pack)return
  let timer
  function reset(){clearTimeout(timer);timer=setTimeout(()=>logout('Signed out after 30 minutes of inactivity.'),1800000)}
  reset();const events=['pointerdown','keydown','scroll']
  events.forEach(k=>window.addEventListener(k,reset))
  return ()=>{events.forEach(k=>window.removeEventListener(k,reset));clearTimeout(timer)}
 },[!!pack])
 async function save(body,message,keep=false){
   const res=await api(body)
   if(!res)return
   if(res.info?.key)show({type:'issued',...res.info})
   else if(!keep)close()
   if(message)toast(message)
   return res
 }
 if(!data)return <Login {...{api,busy,error,initialized,issued}} onLogin={key=>api(issued?{action:'setup',issued}:{action:'read'},key)}/>
 const nav=manager?MGR:EMP,home=manager?'Management':data.hotel.name,person=manager?'Manager':data.me.name
 const scoped=list=>property==='all'?list:list.filter(v=>v.hotel===property)
 const staff=manager?scoped(data.staff).filter(e=>e.active):[],hotels=manager?data.hotels.filter(p=>property==='all'||property===p.id):[]
 const inbox=manager?scoped(data.questions):data.questions
 const count=inbox.filter(q=>!q.answer).length
 const ctx={data,staff,hotels,scoped,inbox,property,scope,query,search,go,show,save,busy,api,active,start,manager,toast}
 return <div className="shell">
 {menu&&<button className="veil" aria-label="Dismiss navigation" onClick={()=>toggle(false)}/>}
 <aside className={menu?'visible':''}><Brand/><div className="navlabel">{manager?'Management':'Employee'}</div>
 <nav>{nav.map(([label,Icon])=><button key={label} className={page===label?'on':''} aria-current={page===label?'page':undefined} onClick={()=>go(label)}><Icon/>{label}{label==='Inbox'&&count>0&&<em>{count}</em>}</button>)}</nav>
 <div className="asideBottom"><div className="profile"><span className="avatar">{initials(person)}</span><div><strong>{person}</strong><small>{manager?'All hotels':data.me.track}</small></div></div><button onClick={()=>logout()}><LogOut/>Sign out</button></div></aside>
 <main className="workspace">
 <div className="bar"><div className="buttons"><button className="icon burger" aria-label="Open menu" onClick={()=>toggle(true)}><Menu/></button>
 {manager?<div className="scope"><Building2/><select aria-label="Filter by property" value={property} onChange={e=>{scope(e.target.value);go(page)}}><option value="all">All properties</option>{data.hotels.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}</select></div>:<div className="location"><MapPin/>{home}</div>}</div>
 <div className="buttons"><span className="demo"><Layers/>Training demo</span><button onClick={async()=>{if(await api({action:'read'}))toast('Up to date')}} className="icon" title="Refresh workspace" aria-label="Refresh workspace" disabled={busy}><RefreshCw/></button><button onClick={()=>logout()} className="mobileout icon" aria-label="Sign out of workspace"><LogOut/></button></div></div>
 <div className="work" key={page+property}>
 {error&&!dialog&&<div className="error" role="alert">{error}</div>}
 {manager?<Management page={page} {...ctx}/>:<Employee page={page} {...ctx}/>}</div></main>
 {dialog&&<ModalBody dialog={dialog} close={close} error={error} {...ctx}/>}
 {notice&&!dialog&&<div className="toast" role="status"><CheckCircle2/>{notice}</div>}</div>
}

function Management(c){
 const {staff,data,go,show,page,hotels,inbox,property,scope,query,search,scoped}=c
 const [archived,archive]=useState(false)
 const signed=staff.filter(x=>x.signed),pending=staff.filter(x=>!x.signed&&x.passed===x.total),todo=staff.filter(e=>e.followUp||pending.includes(e)),qs=inbox.filter(q=>!q.answer)
 const prop=id=>nameOf(data.hotels,id),review=e=>show({type:'staff',id:e.id})
 const add=<button className="primary" onClick={()=>show({type:'add'})}><Plus/>Add employee</button>
 function roster(list){return list.length?<div className="roster">{list.map(e=><button className="rosterRow" key={e.id} onClick={()=>review(e)}><Person e={e} description={e.track+' · '+prop(e.hotel)}/><Progress e={e}/>{e.active?<Badge e={e}/>:<State>Archived</State>}<span className="review">Review</span></button>)}</div>:<Empty>No matching team members.</Empty>}
 if(page==='Overview')return <>
 <Header title="Team overview" sub={new Date(data.now).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+'  ·  '+hotels.length+(hotels.length===1?' hotel':' hotels')}>{add}</Header>
 <div className="stats"><Stat icon={GraduationCap} label="Learning" value={staff.length-signed.length-pending.length} sub="Lessons or practice left"/><Stat icon={ClipboardCheck} label="Manager review" value={todo.length} sub="Observations and follow-ups"/><Stat icon={CheckCircle2} label="Signed off" value={signed.length} sub={'Of '+staff.length+' active staff'}/><Stat icon={MessageSquare} label="Open questions" value={qs.length} sub="Waiting for a reply"/></div>
 <div className="cols"><div>
 <Panel title="Training progress" extra={<button className="textbtn" onClick={()=>go('Team')}>View team</button>}>{roster(staff.slice(0,6))}</Panel>
 <Panel title="By property" extra={<button className="textbtn" onClick={()=>go('Properties')}>Manage hotels</button>}>{hotels.map(h=>{const s=staff.filter(e=>e.hotel===h.id);return <Row key={h.id} action={<button onClick={()=>{scope(h.id);go('Team')}}>View team</button>}><strong>{h.name}</strong><small>{s.length?s.filter(e=>e.signed).length+' of '+s.length+' signed off':'No staff assigned'}</small></Row>})}</Panel>
 </div><div>
 <Panel title="Needs your attention" cls="attention">{!todo.length&&!qs.length&&<Empty>No outstanding reviews or questions.</Empty>}
 {qs.slice(0,3).map(q=><div className="focus" key={q.id}><small><MessageSquare/>{prop(q.hotel)} · Staff question</small><h3>{q.question}</h3><button onClick={()=>show({type:'reply',id:q.id})}>Reply</button></div>)}
 {todo.map(e=><div className="focus" key={e.id}><small><ClipboardCheck/>{prop(e.hotel)} · {e.followUp?'One-week check':e.status}</small><h3>{e.name}</h3><p>{e.followUp?'Check how the first week went.':e.observed?'All required tasks are verified.':e.observations.find(o=>!o.done)?.title}</p><button onClick={()=>review(e)}>Review progress</button></div>)}</Panel>
 <Panel title="Training library" sub="Create a check for a property-specific policy."><button onClick={()=>show({type:'lesson'})}><Plus/>New exercise</button></Panel>
 </div></div></>
 if(page==='Team')return <><Header title="Team" sub="Open a profile to review practice, issue a code or sign off.">{add}</Header><Panel><div className="toolbar"><SearchBox query={query} change={search} placeholder="Find a name, role or hotel"/><button onClick={()=>archive(!archived)}><Archive/>{archived?'Show active':'Show archived'}</button></div>{roster(scoped(data.staff).filter(e=>e.active!==archived&&matches(query,e.name,e.track,prop(e.hotel))))}</Panel></>
 if(page==='Properties')return <><Header title="Properties" sub="Keep hotel procedures and training assignments separate."><button className="primary" onClick={()=>show({type:'hotel'})}><Plus/>Add property</button></Header><div className="grid">{hotels.map(h=><Panel key={h.id} title={h.name} extra={<button className="icon" aria-label={'Edit '+h.name} onClick={()=>show({type:'hotel',item:h})}><SquarePen/></button>}><div className="propertyLine"><Building2/>{staff.filter(e=>e.hotel===h.id).length} active staff</div><div className="propertyLine"><PanelTop/>{h.system||'System unknown'} {h.system&&<State tone={h.confirmed?'green':'amber'}>{h.confirmed?'Confirmed':'Unconfirmed'}</State>}</div><div className="buttons"><button onClick={()=>{scope(h.id);go('Team')}}>Team</button><button onClick={()=>{scope(h.id);go('Procedures')}}>Procedures</button></div></Panel>)}</div><p className="note">System names are reference labels. No guest or booking data is connected.</p></>
 if(page==='Training')return <><Header title="Training library" sub="Create role-specific exercises or review the shared curriculum."><button className="primary" onClick={()=>show({type:'lesson'})}><Plus/>New exercise</button></Header>
 <Panel title="Property exercises">{scoped(data.lessons).map(l=><Row key={l.id} action={<button onClick={()=>show({type:'lesson',item:l})}>Edit</button>}><strong>{l.title}</strong><small>{prop(l.hotel)} · {l.tracks[0]} · {l.live?'Published':'Draft'}</small></Row>)}{!scoped(data.lessons).length&&<Empty>Turn an inbox reply or procedure into your first exercise.</Empty>}</Panel>
 <Panel title="Shared curriculum" sub="Sample scenarios for manager review">{data.units.filter(m=>!m.hotel).map(m=><Row key={m.id} action={<button onClick={()=>show({type:'preview',item:m})}>Preview</button>}><strong>{m.title}</strong><small>{m.kind==='lesson'?'Knowledge check':'Practice lab'} · {m.tracks.join(', ')}</small></Row>)}</Panel></>
 if(page==='Inbox'||page==='Procedures')return <Resources {...c}/>
 if(page==='Workforce analytics')return <Analytics {...c}/>
 return <><Header title="Activity" sub="Recent training and coaching updates."/><Panel>{scoped(data.events).map(a=><Row key={a.id}><strong>{a.action}</strong><small>{prop(a.hotel)} · {fmt(a.at)}</small></Row>)}{!scoped(data.events).length&&<Empty>Changes will appear here as the team works.</Empty>}</Panel></>
}
function Analytics({data,staff,inbox,hotels}){
 const [rate,setRate]=useState('')
 const report=hotels.map(h=>{
  const group=staff.filter(e=>e.hotel===h.id),completed=group.filter(e=>e.signed),answered=inbox.filter(q=>q.hotel===h.id&&q.firstReply),minutes=group.flatMap(e=>e.coaching).reduce((n,r)=>n+r.minutes,0)
  return [h.name,group.length,completed.length,completed.length?avg(completed.map(e=>(e.signed-e.start)/day)).toFixed(1):'—',answered.length?Math.round(avg(answered.map(q=>(q.firstReply-q.created)/60000))):'—',minutes]
 })
 const cols=['Property','Staff','Signed off','Days to sign-off','Reply time (min)','Coaching (min)']
 const events=staff.flatMap(e=>e.coaching),replies=inbox.filter(q=>q.firstReply),finished=staff.filter(e=>e.signed),minutes=events.reduce((n,t)=>n+t.minutes,0)
 const mistakes=data.units.map(m=>({title:m.title,count:staff.filter(e=>e.plan.includes(m.id)&&e.results[m.id]?.first===false).length})).filter(m=>m.count).sort((a,b)=>b.count-a.count)
 return <><Header title="Workforce analytics" sub="Sample records and activity for the selected properties."><button onClick={()=>saveCSV('stayline-workforce.csv',[cols,...report])}><Download/>Export summary</button></Header>
 <div className="stats"><Stat icon={CheckCircle2} label="Signed off" value={finished.length+'/'+staff.length} sub="Active staff"/><Stat icon={CalendarCheck} label="Time to sign-off" value={finished.length?duration(avg(finished.map(e=>e.signed-e.start))):'—'} sub="Average from start date"/><Stat icon={MessageSquare} label="First response" value={replies.length?duration(avg(replies.map(q=>q.firstReply-q.created))):'—'} sub={'Across '+replies.length+' answered questions'}/><Stat icon={Clock3} label="Coaching" value={minutes+' min'} sub="Recorded by managers"/></div>
 <Panel title="Property comparison" sub="Averages use completed sign-offs and answered questions only."><div className="scroll"><table><thead><tr>{cols.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{report.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></Panel>
 <div className="grid"><Panel title="Where staff needed another try" sub="First attempts missed, by exercise.">{mistakes.map((m,i)=><Row key={i} action={<b>{m.count}</b>}>{m.title}</Row>)}{!mistakes.length&&<Empty>No first-attempt errors recorded.</Empty>}</Panel>
 <Panel title="Coaching cost" sub="Uses logged manager time for active staff."><Field label="Manager cost per hour ($)"><input type="number" min="0" value={rate} placeholder="Enter a rate" onChange={e=>setRate(e.target.value)}/></Field><h2>{rate!==''&&Number(rate)>=0?money(Number(rate)*minutes/60):'—'}</h2><small>Estimated cost for {minutes} minutes. This rate is not saved.</small></Panel></div></>
}
function Resources({manager,inbox,data,scoped,page,show,query,search,go}){
 const isGuide=page==='Procedures'
 const [tab,set]=useState('All')
 const guides=manager?scoped(data.guides):data.guides
 const asks=inbox.filter(q=>tab==='All'||(tab==='Open'?!q.answer:!!q.answer))
 const employee=q=>data.staff.find(e=>e.id===q.staff)
 if(isGuide){
 const rows=guides.filter(g=>matches(query,g.title,g.body,manager?nameOf(data.hotels,g.hotel):''))
 return <><Header title="Procedures" sub={manager?'Review instructions before staff can see them.':data.hotel.name+' · Manager-reviewed guidance'}>{manager?<button className="primary" onClick={()=>show({type:'guide'})}><Plus/>Add procedure</button>:<button onClick={()=>show({type:'ask',prefill:query})}><MessageSquare/>Ask a manager</button>}</Header>
 <div className="toolbar"><SearchBox query={query} change={search} placeholder="Search by topic or phrase"/></div>
 <div className="grid">{rows.map(g=><Panel key={g.id} title={g.title} sub={manager?nameOf(data.hotels,g.hotel):null} extra={manager?<State tone={g.live?'green':'amber'}>{g.live?'Published':'Draft'}</State>:<BookOpenCheck/>}><p className="copy">{g.body}</p>{manager?<div className="buttons"><button onClick={()=>show({type:'guide',item:g})}>Edit</button><button onClick={()=>show({type:'lesson',source:g})}>Create exercise</button></div>:<button onClick={()=>show({type:'ask',prefill:'About '+g.title+' — '})}>Ask a question</button>}</Panel>)}</div>
 {!rows.length&&<Panel><Empty>{manager?'No procedures match this view.':'No published answer here. Ask your manager before proceeding.'}</Empty></Panel>}</>
 }
 return <><Header title={manager?'Staff inbox':'Ask a manager'} sub={manager?'Answer a question once and reuse it in a future lesson.':'Questions go to your property manager.'}>{!manager&&<button className="primary" onClick={()=>show({type:'ask'})}><Plus/>New question</button>}</Header>
 <div className="tabs">{['All','Open','Answered'].map(n=><button key={n} className={tab===n?'selected':''} onClick={()=>set(n)}>{n}</button>)}</div>
 {asks.map(q=><Panel key={q.id} title={q.question} sub={(manager?employee(q)?.name+' · '+nameOf(data.hotels,q.hotel)+' · ':'')+fmt(q.created)} extra={<State tone={q.answer?'green':'amber'}>{q.answer?'Answered':'Open'}</State>}>
 {q.answer&&<div className="talk"><strong>Manager reply</strong><p className="copy">{q.answer}</p><small>{fmt(q.replied)}</small></div>}
 {manager&&<div className="buttons"><button className={!q.answer?'primary':''} onClick={()=>show({type:'reply',id:q.id})}>{q.answer?'Edit reply':'Reply'}</button>
 {q.answer&&(q.lesson?<button onClick={()=>go('Training')}>View training library</button>:<button className="primary" onClick={()=>show({type:'lesson',source:{from:q.id,hotel:q.hotel,track:employee(q)?.track,body:q.answer,question:q.question}})}><GraduationCap/>Turn into exercise</button>)}</div>}</Panel>)}
 {!asks.length&&<Panel><Empty>No questions in this view.</Empty></Panel>}</>
}
function ModalBody({dialog:d,close,error,data,property,show,save,busy,manager,scope}){
 const e=data.staff?.find(x=>x.id===d.id),q=data.questions.find(x=>x.id===d.id),x=d.item||{},s=d.source||{}
 const wrap=(title,content)=><Dialog {...{title,close,error}}>{content}</Dialog>
 const form=(title,label,submit,fields)=>wrap(title,<Form {...{label,submit,busy,close}}>{fields}</Form>)
 const hotelSelector=manager?<ListSelect name="hotel" label="Property" initial={x.hotel||s.hotel||(property==='all'?data.hotels[0].id:property)} items={data.hotels}/>:null
 const trackSelector=<ListSelect name="track" label="Role" initial={x.tracks?.[0]||s.track||tracks[0]} items={tracks}/>
 const live=<label className="check"><input type="checkbox" name="live" defaultChecked={x.live||false}/>I reviewed this content. Publish it to staff.</label>
 if(d.type==='issued')return wrap('Employee sign-in',<><p>Save this personal code now. You can replace it later from Team.</p><Code title={d.name} value={d.key}/><div className="buttons end"><button onClick={()=>saveFile('Stayline-employee.txt',d.name+'\nEmployee access code\n'+d.key+'\nKeep private.')}><Download/>Save code</button><button className="primary" onClick={close}>Done</button></div></>)
 if(d.type==='hotel')return form(x.id?'Edit property':'Add property','Save property',async f=>{const r=await save({action:'hotel',...f,id:x.id,system:f.system.trim(),confirmed:f.confirmed==='on'},'Property saved');if(r&&!x.id&&property!=='all')scope(r.info.id)},<>
 <Field name="name" label="Hotel name" maxLength={80} defaultValue={x.name}/><Field label="Hotel software (optional)"><input list="systems" name="system" maxLength={80} defaultValue={x.system}/><datalist id="systems"><option value="HotelKey"/><option value="SynXis"/><option value="OPERA Cloud"/></datalist></Field>
 <label className="check"><input type="checkbox" name="confirmed" defaultChecked={x.confirmed}/>The property has confirmed this system.</label></>)
 if(d.type==='add')return form('Add employee','Create staff code',f=>save({action:'add',...f}),<>
 <Field name="name" label="Sample name" maxLength={60} placeholder="Fictional staff name"/>{hotelSelector}{trackSelector}<Field label="Start date" type="date" name="start" defaultValue={new Date().toLocaleDateString('sv-SE')}/><p className="hint">The employee receives the selected role’s training plan and a supervised observation.</p></>)
 if(d.type==='guide')return form(x.id?'Edit procedure':'New procedure','Save procedure',f=>save({...f,id:x.id,live:f.live==='on',action:'guide'},'Procedure saved'),<>
 {hotelSelector}<Field name="title" label="Procedure name" maxLength={90} defaultValue={x.title}/><Field label="Instructions"><textarea name="body" required rows={6} maxLength={2000} defaultValue={x.body}/></Field>{live}</>)
 if(d.type==='lesson')return form(x.id?'Edit exercise':'New exercise','Save exercise',f=>save({action:'lesson',...f,id:x.id,from:s.from,live:f.live==='on',answer:+f.answer,choices:[f.c0,f.c1,f.c2]},f.live?'Exercise added to training plans':'Draft saved'),<>
 {s.from&&<p className="box">The question and manager reply are filled in. Remove identifying details before publishing.</p>}
 <div className="grid">{s.from?<><input type="hidden" name="hotel" value={s.hotel}/><div className="field">Property<strong>{nameOf(data.hotels,s.hotel)}</strong></div></>:hotelSelector}{trackSelector}</div>
 <Field label="Title" name="title" maxLength={90} defaultValue={x.title||s.title||(s.from?s.question.slice(0,80):'')}/><Field label="What should staff know?"><textarea name="reading" required maxLength={2000} rows={3} defaultValue={x.reading||s.body}/></Field>
 <Field label="Practice question" name="question" maxLength={400} defaultValue={x.question||s.question}/>
 <fieldset><legend>Select the correct response</legend>{[0,1,2].map(i=><label className="answerField" key={i}><input type="radio" name="answer" value={i} aria-label={'Mark option '+(i+1)+' correct'} required defaultChecked={x.answer===i}/><input type="text" name={'c'+i} required maxLength={200} defaultValue={x.choices?.[i]} placeholder={'Option '+(i+1)} aria-label={'Option '+(i+1)}/></label>)}</fieldset>
 <Field label="Feedback after a choice"><textarea name="reason" maxLength={450} required rows={2} defaultValue={x.reason}/></Field>
 {live}<p className="hint">Publishing or revising a live exercise requires affected staff to repeat it and get a fresh sign-off.</p></>)
 if(d.type==='preview')return wrap(x.title,<><p>{x.reading||x.context}</p>{(x.steps||[x]).map((m,i)=><div className="box" key={i}><h3>{m.question}</h3><p>{[].concat(m.choices[m.answer]).join(' · ')}</p><small>{m.reason}</small></div>)}</>)
 if(d.type==='ask')return form('Ask your manager','Send question',f=>save({...f,action:'ask'},'Question sent'),<><Field label="What do you need help with?"><textarea name="question" rows={5} maxLength={400} required defaultValue={d.prefill||''}/></Field><p className="hint">Leave out guest names, payment details and access codes.</p></>)
 if(d.type==='reply')return form('Reply to staff','Save reply',f=>save({...f,action:'reply',id:q.id},'Reply saved'),<><p className="box">{q.question}</p><Field label="Reply"><textarea name="answer" rows={5} maxLength={1500} required defaultValue={q.answer}/></Field><small>Use the approved policy for {nameOf(data.hotels,q.hotel)}.</small></>)
 if(d.type==='staff'&&e)return wrap('Employee review',<>
 <div className="personrow"><Person e={e} description={nameOf(data.hotels,e.hotel)+' · '+e.track}/><Badge e={e}/></div>
 <div className="space"><Progress e={e}/><small>Started {date(e.start)}{e.signed?' · Signed off '+date(e.signed):''}</small></div>
 {e.active&&<><h3>Lessons and practice</h3>
 {e.plan.map(id=>{const m=data.units.find(x=>x.id===id),r=e.results[id];return <Row key={id} action={<State tone={r?.passed?'green':r?.tip?'amber':''}>{r?.passed?'Passed':r?.tip?'Retry':'Pending'}</State>}>
 {m.title}{r?.misses>0&&<small>{r.misses} incorrect {r.misses===1?'decision':'decisions'} · {r.tip||'Completed after practice'}</small>}</Row>})}
 <h3 className="space">Supervised work</h3>
 {e.observations.map(o=><Row key={o.id} action={<button onClick={()=>show({type:'observe',id:e.id,o})}>{o.done?'Reopen':'Verify'}</button>}>{o.title}<small>{o.done?'Verified '+date(o.done):'Awaiting observation'}</small></Row>)}
 <button className="textbtn" onClick={()=>show({type:'assign',id:e.id})}><Plus/>Assign observation</button>
 <div className="box">{e.signed?<><strong>{e.followed?'Follow-up completed':e.followUp?'Follow-up due':'Follow up '+date(e.reviewAt)}</strong><p>{e.reviewNote||'Check how the employee handles the same task on shift.'}</p>{e.followUp&&<button className="primary" onClick={()=>show({type:'follow',id:e.id})}>Record follow-up</button>}</>:<><strong>Manager sign-off</strong><p>{e.passed!==e.total?'Complete the remaining training before sign-off.':!e.observed?'Verify the supervised observation first.':'Confirm the employee can perform the work independently.'}</p></>}
 <button disabled={!e.signed&&(!e.observed||e.passed!==e.total)} className={e.signed?'':'primary'} onClick={()=>show({type:e.signed?'revoke':'sign',id:e.id})}>{e.signed?'Revoke sign-off':'Record sign-off'}</button></div></>}
 <div className="buttons">{e.active&&<button onClick={()=>show({type:'rotate',id:e.id})}><KeyRound/>{e.hasCode?'Replace login code':'Issue login code'}</button>}<button onClick={()=>show({type:'archive',id:e.id})}>{e.active?'Archive employee':'Restore employee'}</button></div></>)
 if(d.type==='observe')return form(d.o.done?'Reopen observation':'Verify observation',d.o.done?'Reopen':'Verify',async f=>{if(await save({action:'observe',id:e.id,obs:d.o.id,minutes:+f.minutes}))show({type:'staff',id:e.id})},<><p>{d.o.title}</p>{!d.o.done?<><Field label="Manager coaching time in minutes" name="minutes" type="number" min="1" max="720"/><label className="check"><input required type="checkbox"/>I observed this task and verified its completion.</label></>:<p>Reopening also clears any sign-off. Coaching time stays in the record.</p>}</>)
 if(d.type==='assign')return form('Assign observation','Assign',async f=>{if(await save({action:'assign',...f,id:e.id}))show({type:'staff',id:e.id})},<><Field label="Task to observe" name="title" maxLength={180}/><small>Adding an observation reopens sign-off.</small></>)
 if(d.type==='follow')return form('First-week follow-up','Save follow-up',f=>save({action:'follow',...f,id:e.id},'Follow-up saved'),<Field label="What did you observe on shift?"><textarea required name="note" maxLength={300} rows={4}/></Field>)
 const [title,msg]=({rotate:['Issue access code','A new personal code replaces any existing code immediately.'],sign:['Record sign-off','I observed this employee and confirm they can complete the required tasks independently.'],revoke:['Revoke sign-off','Reopen this employee’s readiness review.'],archive:e?.active?['Archive employee','This revokes access and keeps the training record.']:['Restore employee','This restores their record and issues a new code.']})[d.type]
 return form(title,'Confirm',f=>save({action:d.type,id:e.id,confirm:f.confirm==='on'},'Saved'),<><p>{e.name}</p><label className="check"><input required type="checkbox" name="confirm"/>{msg}</label></>)
}

function Employee(c){
 const {page,data,show,go,active,start,save,busy}=c
 const {me:e,units}=data
 const [fb,feedback]=useState(null)
 const result=m=>e.results[m.id]||{}
 const open=m=>{feedback(null);go(m.kind==='practice'?'Practice lab':'My training',m.id)}
 const retry=units.find(m=>result(m).tip&&!result(m).passed)
 const next=retry||units.find(m=>!result(m).passed)
 const unit=units.find(m=>m.id===active)
 const showProgress=m=>{const r=result(m);return <State tone={r.passed?'green':r.tip?'amber':''}>{r.passed?'Passed':r.tip?'Retry':r.step?'In progress':'To do'}</State>}
 function courseRow(m){return <Row key={m.id} action={<button onClick={()=>open(m)}>{result(m).passed?'Review':result(m).tip?'Retry':result(m).step?'Resume':'Start'}</button>}>
 <strong>{m.title}</strong><small>{m.kind==='practice'?m.steps.length+' decisions':'Knowledge check'} · {m.hotel?'Property lesson':'Shared training'}</small>{showProgress(m)}</Row>}
 if(unit){
  const r=result(unit),lab=unit.kind==='practice',idx=r.step||0,step=lab?unit.steps[idx]:unit,table=step.layout==='room'||step.layout==='stay'
  const related=units.find(m=>m.id===r.skill)
  async function answer(i){
   const res=await save({action:'answer',id:unit.id,step:idx,choice:i})
   if(!res)return
   feedback(res.info.next?null:res.info)
  }
  return <><Header title={unit.title} sub={lab?'Practice lab · Fictional records':'Knowledge check'}><button onClick={()=>go(page)}>Close exercise</button></Header>
  <div className="exercise">{lab?<Panel cls="case" title="Shift brief"><p>{unit.context}</p></Panel>:<Panel title="What to remember"><p className="copy">{unit.reading}</p></Panel>}
  {fb?<Panel title={fb.correct?'Exercise complete':'Try this decision again'} extra={fb.correct?<CheckCircle2/>:<TriangleAlert/>}><p>{fb.feedback}</p>{!fb.correct&&lab&&<p>Restart the case and complete every step correctly.</p>}
  {!fb.correct&&related&&<div className="box"><strong>{related.title}</strong><p>{related.reading}</p></div>}
  <div className="buttons">{fb.correct?<><button className="primary" onClick={()=>next?open(next):go('My progress')}>{next?'Continue training':'View progress'}</button><button onClick={()=>go('My shift')}>My shift</button></>:<button className="primary" onClick={()=>feedback(null)}>{lab?'Restart case':'Try again'}</button>}</div></Panel>:
  <Panel title={step.question} sub={lab?'Decision '+(idx+1)+' of '+unit.steps.length:undefined}>
  {table?<div className="scroll"><table><thead><tr><th>{step.layout==='room'?'Room':'Booking'}</th><th>Type</th><th>Status</th><th/></tr></thead><tbody>{step.choices.map((opt,i)=><tr key={i}>{opt.map((value,j)=><td key={j}>{value}</td>)}<td><button aria-label={'Select '+opt[0]} disabled={busy} onClick={()=>answer(i)}>Select</button></td></tr>)}</tbody></table></div>:
  <div className="choices">{step.choices.map((opt,i)=><button key={i} disabled={busy} onClick={()=>answer(i)}><span>{String.fromCharCode(65+i)}</span>{opt}</button>)}</div>}
  </Panel>}
  <button className="textbtn" onClick={()=>show({type:'ask',prefill:'About '+unit.title+' — '})}><CircleHelp/>Ask a manager</button>
  </div></>
 }
 if(page==='Ask a manager'||page==='Procedures')return <Resources {...c}/>
 if(page==='My shift')return <>
 <Header title={'Hello, '+e.name.split(' ')[0]} sub={e.track+' · '+data.hotel.name}><Badge e={e}/></Header>
 <section className="feature"><div><span className="overline">{next?(retry?'Practice again':'Up next'):e.signed?'Training complete':'Manager review'}</span><h2>{next?.title||(e.signed?'You’ve been signed off':'Your checks are complete')}</h2><p>{next?(result(next).tip||next.context||next.reading):(e.signed?'Keep the property guide nearby on your next shift.':'Ask your supervisor to review your work on shift.')}</p><button onClick={()=>next?open(next):go('My progress')}>{next?<Play/>:<ClipboardCheck/>}{next?(next.kind==='practice'?'Start practice':'Open lesson'):'View progress'}</button></div><img alt="" src="/desk.webp"/></section>
 <div className="cols"><Panel title="Your training" extra={<span>{e.passed} of {e.total} passed</span>}><Progress e={e}/>{units.map(courseRow)}</Panel>
 <div><Panel title="Supervised tasks">{e.observations.map(o=><Row key={o.id}><strong>{o.title}</strong><small>{o.done?'Verified '+date(o.done):'Your manager will observe this on shift.'}</small></Row>)}</Panel>
 <Panel title="During your shift"><p>Look up a procedure or ask about an exception.</p><div className="buttons"><button onClick={()=>go('Procedures')}><BookOpen/>Procedures</button><button onClick={()=>go('Ask a manager')}>Questions</button></div></Panel></div></div></>
 if(page==='My progress')return <><Header title="My progress" sub={'Started '+date(e.start)}><Badge e={e}/></Header><Panel title="Training record"><Progress e={e}/>{units.map(m=><Row key={m.id} action={showProgress(m)}><strong>{m.title}</strong><small>{result(m).attempts||0} attempts</small></Row>)}</Panel><Panel title="On-shift review">{e.observations.map(o=><Row key={o.id} action={<State tone={o.done?'green':''}>{o.done?'Verified':'Pending'}</State>}>{o.title}</Row>)}<p>{e.signed?'Signed off '+date(e.signed)+(e.followed?' · Follow-up complete':' · Follow-up '+date(e.reviewAt)):'Your manager reviews your supervised tasks before sign-off.'}</p>{e.reviewNote&&<p className="box">{e.reviewNote}</p>}</Panel></>
 const isLab=page==='Practice lab'
 return <><Header title={page} sub={isLab?'Practice with fictional bookings. No room assignments are changed.':'Lessons for your role and hotel.'}/><Panel title={isLab?'Shift scenarios':'Knowledge checks'}>{units.filter(m=>(m.kind==='practice')===isLab).map(courseRow)}</Panel>
 {isLab&&<p className="note">These are original training cases. Use your property’s approved software and procedures for live work.</p>}</>
}
