import {createServer} from 'node:http'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {operate} from './core/engine.mjs'
const base=new URL('./',import.meta.url)
const files=new Map([
 ['/', ['index.html','text/html; charset=utf-8']],
 ['/globals.css',['public/globals.css','text/css']],
 ['/bundle.js',['public/bundle.js','text/javascript']],
 ['/favicon.svg',['public/favicon.svg','image/svg+xml']],
 ['/desk.webp',['public/desk.webp','image/webp']]
])
export function fileStore(folder){
 mkdirSync(folder,{recursive:true,mode:0o700})
 const file=new URL('training.json',folder), temp=new URL('update.tmp',folder)
 const load=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):null
 return {
  load,
  create(_,payload){
   try{writeFileSync(file,JSON.stringify({revision:1,payload}),{flag:'wx',mode:0o600});return true}
   catch(e){if(e.code==='EEXIST')return false;throw e}
  },
  save(_,revision,payload){
   if(load()?.revision!==revision)return false
   writeFileSync(temp,JSON.stringify({revision:revision+1,payload}),{mode:0o600})
   renameSync(temp,file)
   return true
  }
 }
}
const host='127.0.0.1:4327'
export const handler=store=>async(req,res)=>{
 const respond=(value,status=200,type='application/json')=>{
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'self'"})
  res.end(type==='application/json'?JSON.stringify(value):value)
 }
 try{
  if(req.headers.host!==host||req.headers['sec-fetch-site']==='cross-site')return respond({error:'Local requests only.'},403)
  if(req.method==='GET'&&files.has(req.url)){
   const [file,mime]=files.get(req.url)
   return respond(readFileSync(new URL(file,base)),200,mime)
  }
  if(req.method!=='POST'||req.url!=='/api/workspace')return respond({error:'No such resource.'},404)
  if(req.headers.origin!=='http://'+host||req.headers['content-type']?.split(';')[0]!=='application/json')return respond({error:'Unsupported request.'},403)
  let raw=''
  req.setEncoding('utf8')
  for await(const piece of req){
   raw+=piece
   if(raw.length>18000)return respond({error:'Request too large.'},413)
  }
  let request
  try{request=JSON.parse(raw)}catch{return respond({error:'Invalid input.'},400)}
  respond(await operate(store,'local',request))
 }catch(e){respond({error:e.status?e.message:'Could not load the local demo.'},e.status||500)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!existsSync(new URL('public/bundle.js',base)))throw Error('Run npm ci and npm run build first, or use the prebuilt demo.')
 const server=createServer(handler(fileStore(new URL('.opervia/',base))))
 server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Port 4327 is busy. Close the earlier demo before starting another.':err.message);process.exitCode=1})
 server.listen(4327,'127.0.0.1',()=>{
  const url='http://'+host+'/'
  console.log('Stayline is ready. Open '+url+' and keep this window open. Press Control+C to stop.')
  if(process.argv.includes('--open')&&process.platform==='darwin')spawn('open',[url],{stdio:'ignore'}).on('error',()=>console.log('Open the local address above in your browser.'))
 })
}
