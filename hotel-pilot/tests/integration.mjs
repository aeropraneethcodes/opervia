import { createRequire } from "node:module"
import { DatabaseSync } from "node:sqlite"
import { readFileSync } from "node:fs"
import { strict as assert } from "node:assert"
const require = createRequire(process.cwd() + "/test-runner.mjs")
const { build } = require("esbuild")
const { drizzle } = require("drizzle-orm/d1")
const db = new DatabaseSync(":memory:")
db.exec(readFileSync("drizzle/0000_panoramic_kitty_pryde.sql", "utf8"))
db.exec(readFileSync("drizzle/0001_colossal_dreadnoughts.sql", "utf8"))
class D1 {
  constructor(stmt) {
    this.stmt = stmt
    this.vars = []
  }
  bind(...values) {
    this.vars = values
    return this
  }
  async run() {
    return { meta: this.stmt.run(...this.vars), success: true }
  }
  async raw() {
    this.stmt.setReturnArrays(true)
    return this.stmt.all(...this.vars)
  }
  async all() {
    return { results: this.stmt.all(...this.vars) }
  }
}
const binding = {
  prepare: (str) => new D1(db.prepare(str)),
  async batch(statements) {
    db.exec("BEGIN")
    try {
      const results = []
      for (const s of statements) results.push(await s.run())
      db.exec("COMMIT")
      return results
    } catch(e) { db.exec("ROLLBACK"); throw e }
  }
}
globalThis.__testDb = drizzle(binding)
globalThis.__testBinding = binding
const { outputFiles } = await build({
  entryPoints: ["app/api/operations/route.ts"],
  write: false,
  platform: "node",
  bundle: true,
  format: "esm",
  plugins: [
    {
      name: "test-sql",
      setup(b) {
        b.onResolve({ filter: /^(?:@\/db|cloudflare:workers|@\/lib\/account)$/ }, (args) => ({
          path: args.path,
          namespace: "test-sql",
        }))
        b.onLoad({ filter: /.*/, namespace: "test-sql" }, () => ({
          contents:
            "export const env={get DB(){return globalThis.__testBinding}}; export const getDb=()=>globalThis.__testDb; export const getAccount=async()=>globalThis.__testIdentity;",
        }))
      },
    },
  ],
})
const { POST } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64")
)
const request = async (uid, b, status = 200) => {
  globalThis.__testIdentity = uid ? { userId: uid } : null
  const r = await POST(
    new Request("https://example.test/api/operations", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://example.test" },
      body: JSON.stringify(b),
    }),
  )
  const data = await r.json()
  if (r.status !== status) {
    console.log("Failed", uid, b.type, r.status, data.error)
    process.exit(1)
  }
  return data
}
await request(null, { type: "read" }, 401)
assert.deepEqual(await request("owner", { type: "read" }), { empty: true })
const owner = await request("owner", {
  type: "create",
  name: "Olivia Bennett",
  property: "North",
  city: "Durham",
})
const hotel = owner.view.hotels[0].id
let rev = owner.rev
const send = async (uid, type, params = {}, status = 200) => {
  const r = await request(uid, { type, hotel, rev, ...params }, status)
  if (r.rev) rev = r.rev
  return r
}
let result = await send("owner", "hotel", { name: "South", city: "Raleigh" })
const other = result.info.id
await request("owner", { type: "start", hotel, rev: 1 }, 409)
const invite = async (role, dept, user) => {
  const r = await send("owner", "invite", { name: user, access: role, dept, simulate: true })
  const token = r.info.invite
  assert.equal(token.length, 32)
  assert.ok(!JSON.stringify(r.view).includes(token))
  const joined = await send(user, "join", { code: token })
  await send("outsider", "join", { code: token }, 400)
  assert.ok(!JSON.stringify(joined).includes(token))
  assert.deepEqual(
    joined.view.hotels.map((h) => h.id),
    [hotel],
  )
  return joined
}
const employee = await invite("Employee", "Front desk", "employee")
const supervisor = await invite("Supervisor", "Housekeeping", "supervisor")
const manager = await invite("Manager", "Management", "manager")
assert.equal(employee.view.assignments.length, 4)
assert(!JSON.stringify(employee).includes('"account"'))
await send("employee", "approve", { id: "dummy" }, 400)
await send("supervisor", "invite", { name: "wrong", dept: "Front desk", access: "Employee" }, 400)
await send("manager", "invite", { name: "wrong", dept: "Management", access: "Manager" }, 400)
await send("manager", "report", { hotel: other, title: "forbidden" }, 400)
const doc = await send("manager", "draft", {
  title: "Guest parking",
  text: "Parking is free until noon.",
  audience: "Front desk",
})
const draft = doc.info.id
assert.equal((await send("employee", "read")).view.policies.length, 0)
await send("manager", "approve", { id: draft })
assert.equal((await send("supervisor", "read")).view.policies.length, 0)
assert.equal(
  (await send("employee", "ask", { question: "Can I park here?" })).view.queries[0].source,
  draft,
)
assert.equal(
  (await send("supervisor", "ask", { question: "Can I park here?" })).view.queries[0].intent,
  "unknown",
)
const v2 = await send("manager", "draft", {
  title: "Guest parking",
  text: "Parking is complimentary overnight.",
  audience: "All",
})
await send("manager", "approve", { id: v2.info.id })
const latest = await send("employee", "read")
assert.equal(latest.view.policies.length, 1)
assert.equal(latest.view.policies[0].version, 2)
assert.match(latest.view.queries[0].answer, /withdrawn/)
const r = await send("employee", "report", {
  title: "Late arrival",
  category: "Guest concern",
  text: "Who handles this?",
})
await send("supervisor", "resolve", { id: r.info.id, reply: "No" }, 400)
await send("manager", "resolve", { id: r.info.id, reply: "Call the lead." })
assert.equal((await send("employee", "read")).view.tickets[0].reply, "Call the lead.")
const assignment = employee.view.assignments.find((a) => a.lesson === "early")
await send("manager", "attempt", { id: assignment.id, answers: [1, 0, 2] }, 400)
await send("manager", "observe", { id: assignment.id, text: "Good" }, 400)
assert.equal(
  (await send("employee", "attempt", { id: assignment.id, answers: [1, 0, 2] })).info.score,
  100,
)
await send("manager", "observe", { id: assignment.id, text: "Consistent at the desk." })
await send("manager", "observe", { id: assignment.id, text: "Too soon" }, 400)
const shift = await send("employee", "start")
await send("employee", "start", {}, 400)
const id = shift.info.id
await send("manager", "task", { id, text: "Check luggage tags" })
await send("employee", "toggle", { id, index: 0 })
await send("employee", "end", { id, text: "Handed over." })
await send("manager", "archive", { id: employee.me })
assert.deepEqual(await request("employee", { type: "read" }), { empty: true })
await send("employee", "start", {}, 404)
console.log(
  "Passed. Private reads, two hotels, role checks, revocation, invitations, draft isolation, versioning, scoped search, reporting, shifts, practice, review and stale writes.",
)
