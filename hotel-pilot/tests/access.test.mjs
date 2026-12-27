import test from "node:test"
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import {
  enterAccount,
  hasSession,
  isRemembered,
  memberFetch,
  signOut,
  canRemember,
} from "../app/access.ts"

function storage() {
  const data = new Map()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    clear: () => data.clear(),
    keys: () => [...data.keys()],
  }
}

test("reopening a private browser resumes the same account, signing out removes it", async (t) => {
  const device = randomBytes(32).toString("hex")
  const session = randomBytes(32).toString("hex")
  const local = storage(),
    tab = storage()
  let destination,
    sent,
    option,
    allowCookies = true
  const install = (key, value) => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    })
  }
  install("localStorage", local)
  install("sessionStorage", tab)
  install("location", {
    replace(path) {
      destination = path
    },
  })
  install("fetch", async (url, init) => {
    assert.equal(init.credentials, "same-origin")
    sent = new Headers(init.headers)
    if (url !== "/api/account") return Response.json({ ok: true })
    const fields = JSON.parse(init.body)
    if (fields.action === "check-device")
      return Response.json({ supported: allowCookies && fields.confirm })
    if (fields.action === "logout") return Response.json({ ok: true })
    option = fields.remember
    return Response.json(option ? { device } : { token: session })
  })

  assert.equal(await canRemember(), true)
  allowCookies = false
  assert.equal(await canRemember(), false)
  assert.equal(hasSession(), false)
  await enterAccount({ action: "login" })
  assert.equal(option, false)
  assert.equal(isRemembered(), false)
  assert.equal(hasSession(), true)
  assert.deepEqual(local.keys(), [])
  tab.clear()
  assert.equal(hasSession(), false)

  await enterAccount({ action: "login" }, true)
  assert.equal(option, true)
  assert.deepEqual(tab.keys(), [])
  assert.deepEqual(local.keys(), ["opervia.device.v1"])
  tab.clear()
  assert.equal(isRemembered(), true)
  await memberFetch("/api/operations")
  assert.equal(sent.get("x-opervia-device"), device)
  assert.ok(!sent.has("x-opervia-session"))

  const saved = local.getItem("opervia.device.v1")
  local.setItem("opervia.device.v1", randomBytes(32).toString("hex") + "." + (Date.now() + 100000))
  assert.equal(hasSession(), false, "a different account cannot take over the open tab")
  local.setItem("opervia.device.v1", saved)
  await signOut()
  assert.equal(sent.get("x-opervia-device"), device)
  assert.equal(destination, "/")
  assert.deepEqual(local.keys(), [])
  assert.equal(hasSession(), false)
  local.setItem("opervia.device.v1", device + ".1")
  assert.equal(hasSession(), false)
  assert.deepEqual(local.keys(), [])
})
