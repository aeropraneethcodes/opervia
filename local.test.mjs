import {handler,fileStore} from './serve.mjs'
import {test} from 'node:test'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
test('Local request interface, persistent data, file boundaries and both sign-ins',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'opervia-test-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 async function hit(body,url='/api/workspace',origin='http://127.0.0.1:4327'){
  const req=Object.assign(Readable.from([Buffer.from(JSON.stringify(body??{}))]),{headers:{host:'127.0.0.1:4327',origin,'content-type':'application/json'},method:body?'POST':'GET',url})
  let status,output
  await handler(fileStore(pathToFileURL(dir+'/')))(req,{writeHead(n){status=n},end(buf){output=Buffer.isBuffer(buf)?buf:JSON.parse(buf)}})
  return {status,output}
 }
 const {issued}=(await hit({action:'prepare'})).output
 const manager=(await hit({action:'setup',issued})).output
 assert.equal(manager.data.role,'manager')
 const login=code=>hit({action:'read',code})
 assert.equal((await login(issued.employee)).output.data.role,'employee')
 assert.equal((await login(issued.manager)).output.data.role,'manager')
 assert.equal((await login('incorrect')).status,401)
 assert.equal((await hit({action:'read'},undefined,'https://example.org')).status,403)
 assert.equal((await hit(null,'/.opervia/training.json')).status,404)
 assert.equal((await hit(null,'/core/content.mjs')).status,404)
 for(const path of ['/','/desk.webp','/globals.css','/favicon.svg','/bundle.js'])assert.equal((await hit(null,path)).status,200)
})
