import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { env } from "cloudflare:workers"

import { deviceLifetime, idleTime, lifetime } from "./session-policy"

export const randomKey = () => randomBytes(32).toString("hex")
export const digest = (v: string) => createHash("sha256").update(v).digest("hex")
export const recoveryKey = () => randomBytes(18).toString("hex").match(/.{6}/g)!.join("-")
export const recoveryDigest = (v: string) => digest("recovery|" + v.toLowerCase().replace(/[\s-]/g, ""))
export const match = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}
export function verifyPassword(password: string, stored?: string) {
  const salt = stored ? stored.split("$")[1] : randomBytes(16).toString("hex")
  const hash = scryptSync(password, salt, 32, { N: 16384, r: 8, p: 5, maxmem: 32 * 1024 * 1024 })
  return "s1$" + salt + "$" + hash.toString("hex")
}
export function normalEmail(value: unknown) {
  if (typeof value !== "string") return ""
  const email = value.trim().toLowerCase()
  const [local, domain] = email.split("@")
  if (
    !local ||
    !domain ||
    email.length > 254 ||
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    email.includes("..") ||
    !/^[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(email) ||
    domain
      .split(".")
      .some((piece) => !piece || piece.length > 63 || piece.startsWith("-") || piece.endsWith("-"))
  )
    return ""
  return email
}
export function authDB() {
  if (!env.DB) throw Error("Database unavailable")
  return env.DB
}
const cookieName = "__Host-opervia"
const attributes = "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="
export const deviceCookie = (token: string) =>
  cookieName + "=" + token + attributes + (token ? deviceLifetime / 1000 : 0)
export const testCookie = (set: boolean) =>
  "__Host-opervia-check=" + (set ? "ok" : "") + attributes + (set ? 60 : 0)
export function cookieValue(req: Request, name = cookieName) {
  const field = (req.headers.get("cookie") || "")
    .split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(name + "="))
  return field?.slice(name.length + 1) || ""
}

// A public tag pins a tab to the session it opened. A tag by itself conveys no access.
export const deviceTag = (token: string) => digest("device-tag|" + token)
export function credential(req: Request) {
  const token = req.headers.get("x-opervia-session")
  if (token !== null) return /^[\da-f]{64}$/.test(token) ? { hash: digest(token), remembered: 0 } : null
  const tag = req.headers.get("x-opervia-device")
  const device = cookieValue(req)
  if (!tag || !/^[\da-f]{64}$/.test(device) || !match(deviceTag(device), tag)) return null
  return { hash: digest(device), remembered: 1 }
}
export async function getAccount(req: Request) {
  const session = credential(req)
  if (!session) return null
  const db = authDB()
  const now = Date.now()
  const issuedAfter = now - (session.remembered ? deviceLifetime : lifetime)
  const activeAfter = now - (session.remembered ? deviceLifetime : idleTime)
  const args = [session.hash, session.remembered, issuedAfter, activeAfter]
  const account = await db
    .prepare(
      "SELECT user_id AS userId, active FROM opervia_sessions WHERE digest=? AND remembered=? AND issued>? AND active>?",
    )
    .bind(...args)
    .first<{ userId: string; active: number }>()
  if (!account) return null
  if (now - account.active > 60_000) {
    const result = await db
      .prepare(
        "UPDATE opervia_sessions SET active=? WHERE digest=? AND remembered=? AND issued>? AND active>?",
      )
      .bind(now, ...args)
      .run()
    if (!result.meta.changes) return null
  }
  return { userId: account.userId }
}
export async function allowAttempt(scope: string, max: number, now: number) {
  const past = now - 15 * 60_000
  const updated = await authDB()
    .prepare(
      "INSERT INTO opervia_attempts(scope,since,requests) VALUES(?,?,1) ON CONFLICT(scope) DO UPDATE SET " +
        "requests=CASE WHEN since<=? THEN 1 ELSE requests+1 END, since=CASE WHEN since<=? THEN ? ELSE since END " +
        "WHERE requests<? OR since<=?",
    )
    .bind(digest("opervia|" + scope), now, past, past, now, max, past)
    .run()
  return updated.meta.changes === 1
}
