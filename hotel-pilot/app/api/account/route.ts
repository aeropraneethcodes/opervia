import { getChatGPTUser } from "../../chatgpt-auth"
import {
  authDB,
  allowAttempt,
  verifyPassword,
  digest,
  match,
  normalEmail,
  recoveryKey,
  randomKey,
  recoveryDigest,
  credential,
  deviceCookie,
  deviceTag,
  cookieValue,
  testCookie,
  getAccount,
} from "@/lib/account"

import { deviceLifetime, idleTime, lifetime } from "@/lib/session-policy"

export const dynamic = "force-dynamic"
const reply = (value: unknown, status = 200, cookie?: string) =>
  Response.json(value, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      ...(cookie ? { "set-cookie": cookie } : {}),
    },
  })
const fail = (error: string, status = 400) => reply({ error }, status)
const denied = () => fail("Check your email and password, or use your recovery key.", 401)
const limited = () => fail("Too many attempts. Wait 15 minutes and try again.", 429)

type Account = { user_id: string; verifier: string; recovery: string }
export async function POST(req: Request) {
  const origin = req.headers.get("origin")
  if (
    (origin &&
      origin !== new URL(req.url).origin &&
      URL.parse(origin)?.host !== req.headers.get("host")) ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"
  )
    return fail("Open Opervia directly in a browser.", 403)
  if (Number(req.headers.get("content-length")) > 4096) return fail("Please shorten your entry.")
  try {
    const raw = await req.text()
    if (raw.length > 4096) return fail("Please shorten your entry.")
    let body
    try {
      body = JSON.parse(raw)
    } catch {
      return fail("Check your details and try again.")
    }
    const action = body?.action
    // Check that this browser retains first-party cookies before creating a long session.
    if (action === "check-device") {
      const confirm = body.confirm === true
      return reply(
        { supported: confirm && cookieValue(req, "__Host-opervia-check") === "ok" },
        200,
        testCookie(!confirm),
      )
    }
    const db = authDB()
    const now = Date.now()
    if (action === "logout") {
      const current = credential(req)
      if (current)
        await db
          .prepare("DELETE FROM opervia_sessions WHERE digest=? AND remembered=?")
          .bind(current.hash, current.remembered)
          .run()
      return reply({ ok: true }, 200, current?.remembered ? deviceCookie("") : undefined)
    }
    if (action === "status") return reply({ signedIn: !!(await getAccount(req)) })
    if (!["login", "register", "recover", "migrate"].includes(action)) return fail("Unknown request.")
    const email = normalEmail(body.email)
    if (!email) return fail("Enter a valid email address.")
    const password = body.password
    if (typeof password !== "string" || !password || password.length > 256)
      return fail("Enter an Opervia password of up to 256 characters.")
    if (
      action !== "login" &&
      (Array.from(password.trim()).length < 15 || password.toLowerCase() === email)
    )
      return fail("Use a unique password of at least 15 characters.")
    const ip = req.headers.get("cf-connecting-ip")
    if (ip && !(await allowAttempt("source:" + ip, 90, now))) return limited()
    if (!(await allowAttempt(action + ":" + email, action === "login" ? 12 : 6, now))) return limited()
    const record = await db
      .prepare("SELECT user_id,verifier,recovery FROM opervia_accounts WHERE email=?")
      .bind(email)
      .first<Account>()
    const token = randomKey()
    const remembered = body.remember === true ? 1 : 0
    const sessionHash = digest(token)
    let code: string | undefined
    if (action === "login") {
      const check = verifyPassword(password, record?.verifier)
      if (!record || !match(check, record.verifier)) return denied()
      const issued = await db
        .prepare(
          "INSERT INTO opervia_sessions(digest,user_id,issued,active,remembered) SELECT ?,user_id,?,?,? FROM opervia_accounts WHERE user_id=? AND verifier=?",
        )
        .bind(sessionHash, now, now, remembered, record.user_id, record.verifier)
        .run()
      if (!issued.meta.changes) return denied()
    } else if (action === "recover") {
      const recovery = recoveryDigest(typeof body.key === "string" ? body.key : "")
      if (!record || !match(record.recovery, recovery))
        return fail("Check your email and recovery key.", 401)
      code = recoveryKey()
      const replacement = recoveryDigest(code)
      const [changed] = await db.batch([
        db
          .prepare("UPDATE opervia_accounts SET verifier=?,recovery=? WHERE user_id=? AND recovery=?")
          .bind(verifyPassword(password), replacement, record.user_id, recovery),
        db
          .prepare(
            "DELETE FROM opervia_sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM opervia_accounts WHERE user_id=? AND recovery=?)",
          )
          .bind(record.user_id, record.user_id, replacement),
        db
          .prepare(
            "INSERT INTO opervia_sessions(digest,user_id,issued,active,remembered) SELECT ?,user_id,?,?,? FROM opervia_accounts WHERE user_id=? AND recovery=?",
          )
          .bind(sessionHash, now, now, remembered, record.user_id, replacement),
      ])
      if (!changed.meta.changes) return fail("That key has already been used.", 409)
    } else {
      let uid = "member_" + crypto.randomUUID()
      if (action === "migrate") {
        // A typed address never identifies a legacy member. Only the old session proves ownership.
        const legacy = await getChatGPTUser()
        if (!legacy) return fail("Sign in with your original pilot account first.", 403)
        const member = await db
          .prepare(
            "SELECT 1 FROM portfolios, json_each(portfolios.state,'$.people') AS p WHERE json_extract(p.value,'$.account')=? AND coalesce(json_extract(p.value,'$.archived'),0)=0 LIMIT 1",
          )
          .bind(legacy.userId)
          .first()
        if (!member)
          return fail(
            "No existing hotel membership was found. Choose Create account to get started.",
            403,
          )
        uid = legacy.userId
      }
      code = recoveryKey()
      const replacement = recoveryDigest(code)
      const [inserted] = await db.batch([
        db
          .prepare(
            "INSERT INTO opervia_accounts(user_id,email,verifier,recovery,created) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING",
          )
          .bind(uid, email, verifyPassword(password), replacement, now),
        db
          .prepare(
            "INSERT INTO opervia_sessions(digest,user_id,issued,active,remembered) SELECT ?,user_id,?,?,? FROM opervia_accounts WHERE user_id=? AND recovery=?",
          )
          .bind(sessionHash, now, now, remembered, uid, replacement),
      ])
      if (!inserted.meta.changes)
        return fail("This sign-in is already in use. Sign in or try a different email.", 409)
    }
    const previous = cookieValue(req)
    // Bounded, best-effort housekeeping must never cost a member their new recovery key.
    await db
      .batch([
        db
          .prepare(
            "DELETE FROM opervia_sessions WHERE (remembered=0 AND (issued<=? OR active<=?)) OR (remembered=1 AND (issued<=? OR digest=?))",
          )
          .bind(now - lifetime, now - idleTime, now - deviceLifetime, digest(previous)),
        db
          .prepare("DELETE FROM opervia_attempts WHERE since<=? OR scope=?")
          .bind(now - 900000, digest("opervia|" + action + ":" + email)),
      ])
      .catch(() => {})
    if (remembered)
      return reply({ device: deviceTag(token), recoveryKey: code }, 200, deviceCookie(token))
    return reply({ token, recoveryKey: code }, 200, previous ? deviceCookie("") : undefined)
  } catch {
    return fail("We couldn’t reach your account. Please try again.", 503)
  }
}
