import { strict as assert } from "node:assert"
import { DatabaseSync } from "node:sqlite"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
const require = createRequire(process.cwd()+"/test-runner.mjs")
const { build } = require("esbuild")
const { drizzle } = require("drizzle-orm/d1")
const db = new DatabaseSync(":memory:")
for (const file of ["drizzle/0000_panoramic_kitty_pryde.sql","drizzle/0001_colossal_dreadnoughts.sql"]) db.exec(readFileSync(file,"utf8"))
class Statement {
  constructor(s){this.s=s;this.v=[]}
  bind(...v){this.v=v;return this}
  async run(){return {meta:this.s.run(...this.v),success:true}}
  async raw(){this.s.setReturnArrays(true);return this.s.all(...this.v)}
  async all(){return {results:this.s.all(...this.v)}}
}
globalThis.__db = drizzle({prepare:s=>new Statement(db.prepare(s))})
const {outputFiles} = await build({
  entryPoints:["app/api/pilot-data/route.ts"], write:false, platform:"node", bundle:true, format:"esm",
  plugins:[{name:"test",setup(b){
    b.onResolve({filter:/^(?:@\/db|@\/lib\/account)$/},args=>({path:args.path,namespace:"test"}))
    b.onLoad({filter:/.*/,namespace:"test"},()=>({contents:"export const getDb=()=>globalThis.__db; export const getAccount=async()=>globalThis.__identity;"}))
  }}]
})
const {GET} = await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"))
const {start} = await import("../lib/model.ts")
const s = start("owner","Owner","Hotel A","Durham")
const hotel=s.hotels[0].id
s.people.push({id:"employee",account:"staff",name:"Staff",access:"Employee",dept:"Front desk",hotel})
db.prepare("INSERT INTO portfolios VALUES (?,?,?)").run("portfolio",1,JSON.stringify(s))
const insert=db.prepare("INSERT INTO pilot_events VALUES (?,?,?,?,?,?,?,?,?,?)")
insert.run("1","portfolio",hotel,"employee","Employee","Front desk","training_attempt",1000,"assignment",100)
insert.run("2","portfolio",hotel,"employee","Employee","Front desk","pilot_feedback",1001,"",4)
insert.run("3","other",hotel,"other","Owner","Management","shift_ended",1002,"",null)
async function call(uid,path=""){globalThis.__identity=uid?{userId:uid}:null;return GET(new Request("https://example.test/api/pilot-data"+path))}
assert.equal((await call(null)).status,401)
assert.equal((await call("staff","?format=csv")).status,403)
assert.equal((await call("owner","?hotel=other")).status,403)
const stats=await (await call("owner")).json()
assert.equal(stats.events,2);assert.equal(stats.passes,1);assert.equal(stats.rating,4);assert.equal(stats.activePeople,1)
const csv=await (await call("owner","?format=csv")).text()
assert.match(csv,/training_attempt/);assert.match(csv,/pilot_feedback/);assert(!csv.includes("shift_ended"))
assert.equal(csv.split("\r\n").length,3)
console.log("Passed pilot activity scope, access, aggregation and CSV export.")

