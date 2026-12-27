import { strict as assert } from "node:assert"
import { readFileSync, readdirSync } from "node:fs"
import { build } from "esbuild"
import { Miniflare } from "miniflare"
import { randomUUID } from "node:crypto"

// Exercise the complete new account -> team -> reports flow with workerd and D1.
// Only the legacy platform identity is simulated. The app sessions and queries are real.
const bundle = await build({
  stdin: {
    contents: `
      import { POST as account } from "./app/api/account/route"
      import { POST as operations } from "./app/api/operations/route"
      import { GET as reports } from "./app/api/pilot-data/route"
      export default {fetch(r){
        globalThis.testIdentity = r.headers.get("test-legacy-id")
        const route = new URL(r.url).pathname
        return route === "/api/account" ? account(r) : route === "/api/operations" ? operations(r) : reports(r)
      }}
    `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  write: false,
  platform: "node",
  bundle: true,
  format: "esm",
  external: ["cloudflare:workers", "node:*"],
  plugins: [
    {
      name: "original-id",
      setup(b) {
        b.onResolve({ filter: /chatgpt-auth$/ }, (args) => ({
          path: args.path,
          namespace: "original-id",
        }))
        b.onLoad({ filter: /.*/, namespace: "original-id" }, () => ({
          contents:
            "export async function getChatGPTUser(){return globalThis.testIdentity ? {userId:globalThis.testIdentity}:null}",
        }))
      },
    },
  ],
})
const worker = new Miniflare({
  modules: true,
  compatibilityDate: "2026-01-01",
  compatibilityFlags: ["nodejs_compat"],
  script: bundle.outputFiles[0].text,
  d1Databases: ["DB"],
})
try {
  const db = await worker.getD1Database("DB")
  for (const f of readdirSync("drizzle")
    .sort()
    .filter((f) => f.endsWith(".sql"))) {
    for (const query of readFileSync("drizzle/" + f, "utf8").split("--> statement-breakpoint"))
      if (query.trim()) await db.prepare(query).run()
  }
  const base = "https://opervia.test"
  let lastCookie = ""
  async function send(path, body, token, status = 200, extra = {}) {
    const res = await worker.dispatchFetch(base + "/api/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        "content-type": "application/json",
        origin: base,
        ...(token ? { "x-opervia-session": token } : {}),
        ...extra,
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    lastCookie = res.headers.get("set-cookie") || ""
    if (res.status !== status)
      throw Error(
        path +
          " " +
          (body?.action || body?.type || "") +
          " returned " +
          res.status +
          " instead of " +
          status +
          " " +
          (await res.text()).slice(0, 150),
      )
    return path.includes("csv") && status === 200 ? res.text() : res.json()
  }
  const email = "test@example.com",
    password = randomUUID()
  const signup = { action: "register", email, password }
  await send("account", signup, "", 403, { origin: "https://example.org" })
  await send("account", { ...signup, password: "tiny" }, "", 400)
  await send("account", { ...signup, email: "example" }, "", 400)
  const registered = await send("account", signup)
  assert.ok(registered.recoveryKey && registered.token)
  await send("account", { ...signup, email: "  TEST@EXAMPLE.COM " }, "", 409)
  await send("account", { ...signup, action: "login", password: "wrong" }, "", 401)
  const owner = await send("account", { ...signup, action: "login", email: "Test@example.com" })
  assert.notEqual(owner.token, registered.token)
  assert.equal(owner.recoveryKey, undefined)
  const existing = await db.prepare("SELECT * FROM opervia_accounts").first()
  assert.ok(
    !JSON.stringify(existing).includes(password) &&
      !JSON.stringify(existing).includes(registered.recoveryKey),
  )
  await send("operations", { type: "read" }, "", 401)
  await send("operations", { type: "read" }, randomUUID(), 401)
  const property = await send(
    "operations",
    { type: "create", name: "Test owner", property: "The Sample", city: "Test City" },
    owner.token,
  )
  const hotel = property.view.hotels[0].id
  const invite = await send(
    "operations",
    {
      type: "invite",
      name: "Test employee",
      hotel,
      dept: "Housekeeping",
      access: "Employee",
      rev: property.rev,
    },
    owner.token,
  )
  const staff = await send("account", {
    ...signup,
    email: "member@gmail.com",
    password: randomUUID(),
    access: "Owner",
    userId: existing.user_id,
  })
  const joined = await send(
    "operations",
    { type: "join", code: invite.info.invite, access: "Owner" },
    staff.token,
  )
  assert.equal(joined.view.people[0].access, "Employee")
  assert.equal(joined.view.assignments.length, 4)
  await send(
    "operations",
    { type: "invite", hotel, dept: "Management", name: "X", access: "Manager", rev: joined.rev },
    staff.token,
    400,
  )
  await send("pilot-data?format=csv", null, staff.token, 403)
  await send("operations", { type: "start", hotel, rev: joined.rev }, staff.token)
  const csv = await send("pilot-data?format=csv", null, owner.token)
  assert.ok(csv.includes("shift_started") && !csv.includes("example.com") && !csv.includes("gmail.com"))
  // Match the browser's cookie round trip before a user elects to stay signed in.
  const check = { action: "check-device" }
  await send("account", check)
  const probe = lastCookie.split(";")[0]
  assert.equal(
    (await send("account", { ...check, confirm: true }, "", 200, { cookie: probe })).supported,
    true,
  )
  assert.match(lastCookie, /Max-Age=0/)
  assert.equal((await send("account", { ...check, confirm: true })).supported, false)

  // A new tab can use the cookie and public tag together. Neither grants access alone.
  const trusted = { ...signup, action: "login", remember: true }
  const openDevice = async () => {
    const remembered = await send("account", trusted)
    assert.equal(remembered.token, undefined)
    assert.ok(remembered.device)
    assert.match(
      lastCookie,
      /^__Host-opervia=[a-f0-9]{64}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=2592000$/,
    )
    return { cookie: lastCookie.split(";")[0], "x-opervia-device": remembered.device }
  }
  const firstDevice = await openDevice()
  const readAction = { type: "read" }
  await send("operations", readAction, "", 401, { cookie: firstDevice.cookie })
  await send("operations", readAction, "", 401, { "x-opervia-device": firstDevice["x-opervia-device"] })
  await send("operations", readAction, firstDevice.cookie.split("=")[1], 401)
  await send("operations", readAction, "", 401, { ...firstDevice, "x-opervia-device": "wrong" })
  await db
    .prepare("UPDATE opervia_sessions SET issued=?, active=? WHERE remembered=1")
    .bind(Date.now() - 7 * 86400000, Date.now() - 2 * 86400000)
    .run()
  assert.equal((await send("operations", readAction, "", 200, firstDevice)).me, property.me)
  assert.ok((await send("pilot-data?format=csv", null, "", 200, firstDevice)).includes("shift_started"))
  const secondDevice = await openDevice()
  await send("operations", readAction, "", 401, { ...firstDevice, cookie: secondDevice.cookie })
  await send("account", { action: "logout" }, "", 200, secondDevice)
  assert.match(lastCookie, /Max-Age=0/)
  await send("operations", readAction, "", 401, secondDevice)
  assert.equal((await send("operations", readAction, "", 200, firstDevice)).me, property.me)
  await db
    .prepare("UPDATE opervia_sessions SET issued=? WHERE remembered=1")
    .bind(Date.now() - 31 * 86400000)
    .run()
  await send("operations", readAction, "", 401, firstDevice)
  const beforeReset = await openDevice()
  await send("account", { action: "logout" }, registered.token)
  await send("operations", { type: "read" }, registered.token, 401)
  const reset = { action: "recover", email, key: registered.recoveryKey, password: randomUUID() }
  await send("account", { ...reset, key: "bad" }, "", 401)
  const changed = await send("account", reset)
  await send("operations", readAction, "", 401, beforeReset)
  await send("account", reset, "", 401)
  await send("operations", { type: "read" }, owner.token, 401)
  await send("account", { ...signup, action: "login" }, "", 401)
  assert.equal((await send("operations", { type: "read" }, changed.token)).me, property.me)
  assert.notEqual(changed.recoveryKey, registered.recoveryKey)
  const transfer = { ...signup, action: "migrate", email: "old@example.org" }
  await send("account", transfer, "", 403)
  await send("account", transfer, "", 403, { "test-legacy-id": "no-membership" })
  const old = {
    people: [
      { id: "person", name: "Test", access: "Owner", dept: "Management", hotel: "", account: "old" },
    ],
    hotels: [{ id: "abc", name: "Earlier", city: "Test" }],
    policies: [],
    tickets: [],
    lessons: [],
    assignments: [],
    shifts: [],
    audit: [],
    queries: [],
    measures: [],
  }
  await db.prepare("INSERT INTO portfolios VALUES(?,?,?)").bind("old", 1, JSON.stringify(old)).run()
  const moved = await send("account", transfer, "", 200, { "test-legacy-id": "old" })
  const read = await send("operations", { type: "read" }, moved.token)
  assert.equal(read.view.hotels[0].name, "Earlier")
  assert.equal(read.me, "person")
  await send("account", { ...transfer, email: "different@example.com" }, "", 409, {
    "test-legacy-id": "old",
  })
  await db.prepare("UPDATE opervia_sessions SET active=0").run()
  await send("operations", { type: "read" }, moved.token, 401)
  await send("pilot-data", null, changed.token, 401)
  const newMember = await send("account", { ...signup, email: "signup@example.org", remember: true })
  assert.ok(newMember.device && newMember.recoveryKey && !newMember.token)
  const ownDevice = { cookie: lastCookie.split(";")[0], "x-opervia-device": newMember.device }
  assert.equal((await send("operations", readAction, "", 200, ownDevice)).empty, true)
  const temporary = await send(
    "account",
    { ...signup, action: "login", email: "signup@example.org" },
    "",
    200,
    ownDevice,
  )
  assert.ok(temporary.token)
  assert.match(lastCookie, /Max-Age=0/)
  await send("operations", readAction, "", 401, ownDevice)
  const bad = { action: "login", email: "unknown@example.com", password: "bad" }
  for (let n = 0; n < 12; n++) await send("account", bad, "", 401)
  await send("account", bad, "", 429)
  console.log(
    "Passed 30-day sign-in, tab sign-in, cookie binding, original membership, invitation, role, CSV, logout, recovery, expiry and throttling tests on isolated D1.",
  )
} finally {
  await worker.dispose()
}
