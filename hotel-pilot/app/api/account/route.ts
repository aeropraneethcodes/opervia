import {
  authDB, allowAttempt, verifyPassword, digest, match, normalEmail, randomKey,
  credential, deviceCookie, deviceTag, cookieValue, testCookie, getAccount,
} from "@/lib/account"
import { deviceLifetime, idleTime, lifetime } from "@/lib/session-policy"
import { ensureSchema } from "@/lib/ensure-schema"
import { issueReset, resetDigest, resetMailConfigured, validResetToken } from "@/lib/password-reset"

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
const denied = () => fail("Check your email and password, or request a reset link.", 401)
const limited = () => fail("Too many attempts. Wait 15 minutes and try again.", 429)
const invalidLink = () => fail("This reset link has expired or was already used. Request a new one.", 401)
const strong = (password: unknown, email = "") =>
  typeof password === "string" && Array.from(password.trim()).length >= 15 &&
  password.length <= 256 && password.toLowerCase() !== email

type Account = { user_id: string; verifier: string; recovery: string }
export async function POST(req: Request) {
  const origin = req.headers.get("origin")
  if (
    (origin && origin !== new URL(req.url).origin && URL.parse(origin)?.host !== req.headers.get("host")) ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"
  ) return fail("Open Stayline directly in a browser.", 403)
  if (Number(req.headers.get("content-length")) > 4096) return fail("Please shorten your entry.")
  try {
    const raw = await req.text()
    if (raw.length > 4096) return fail("Please shorten your entry.")
    let body
    try { body = JSON.parse(raw) } catch { return fail("Check your details and try again.") }
    const action = body?.action
    if (action === "check-device") {
      const confirm = body.confirm === true
      return reply({ supported: confirm && cookieValue(req, "__Host-opervia-check") === "ok" },
        200, testCookie(!confirm))
    }
    const db = authDB()
    await ensureSchema(db)
    const now = Date.now()
    const ip = req.headers.get("cf-connecting-ip")
    if (action === "logout") {
      const current = credential(req)
      if (current) await db.prepare("DELETE FROM opervia_sessions WHERE digest=? AND remembered=?")
        .bind(current.hash, current.remembered).run()
      return reply({ ok: true }, 200, current?.remembered ? deviceCookie("") : undefined)
    }
    if (action === "status") return reply({ signedIn: !!(await getAccount(req)) })
    if (action === "request-reset") {
      const email = normalEmail(body.email)
      if (!email) return fail("Enter a valid email address.")
      if (!resetMailConfigured()) return fail("Email reset is not available yet. Contact your workspace administrator.", 503)
      if (ip && !(await allowAttempt("reset-ip:" + ip, 20, now))) return limited()
      // Use the same response for unknown addresses and per-address throttling.
      if (await allowAttempt("reset-email:" + email, 3, now)) await issueReset(db, email, now)
      return reply({ ok: true })
    }
    if (action === "reset-password") {
      if (ip && !(await allowAttempt("reset-complete-ip:" + ip, 30, now))) return limited()
      if (!validResetToken(body.token)) return invalidLink()
      if (!strong(body.password)) return fail("Use a unique password of at least 15 characters.")
      const hash = resetDigest(body.token)
      const row = await db.prepare("SELECT user_id FROM opervia_password_resets WHERE digest=? AND expires>?")
        .bind(hash, now).first<{ user_id: string }>()
      if (!row) return invalidLink()
      const verifier = verifyPassword(body.password)
      const [changed] = await db.batch([
        db.prepare("UPDATE opervia_accounts SET verifier=?,recovery=? WHERE user_id=? AND EXISTS(SELECT 1 FROM opervia_password_resets WHERE digest=? AND user_id=? AND expires>?)")
          .bind(verifier, digest("disabled-recovery|" + randomKey()), row.user_id, hash, row.user_id, now),
        db.prepare("DELETE FROM opervia_sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM opervia_accounts WHERE user_id=? AND verifier=?)")
          .bind(row.user_id, row.user_id, verifier),
        db.prepare("DELETE FROM opervia_password_resets WHERE user_id=? AND EXISTS(SELECT 1 FROM opervia_accounts WHERE user_id=? AND verifier=?)")
          .bind(row.user_id, row.user_id, verifier),
      ])
      return changed.meta.changes ? reply({ ok: true }) : invalidLink()
    }
    if (!["login", "register"].includes(action)) return fail("Unknown request.")
    const email = normalEmail(body.email)
    if (!email) return fail("Enter a valid email address.")
    const password = body.password
    if (typeof password !== "string" || !password || password.length > 256)
      return fail("Enter a Stayline password of up to 256 characters.")
    if (action === "register" && !strong(password, email))
      return fail("Use a unique password of at least 15 characters.")
    if (ip && !(await allowAttempt("source:" + ip, 90, now))) return limited()
    if (!(await allowAttempt(action + ":" + email, action === "login" ? 12 : 6, now))) return limited()
    const record = await db.prepare("SELECT user_id,verifier,recovery FROM opervia_accounts WHERE email=?")
      .bind(email).first<Account>()
    const token = randomKey()
    const remembered = body.remember === true ? 1 : 0
    const sessionHash = digest(token)
    if (action === "login") {
      const check = verifyPassword(password, record?.verifier)
      if (!record || !match(check, record.verifier)) return denied()
      const issued = await db.prepare(
        "INSERT INTO opervia_sessions(digest,user_id,issued,active,remembered) SELECT ?,user_id,?,?,? FROM opervia_accounts WHERE user_id=? AND verifier=?",
      ).bind(sessionHash, now, now, remembered, record.user_id, record.verifier).run()
      if (!issued.meta.changes) return denied()
    } else {
      const uid = "member_" + crypto.randomUUID()
      const unusedRecovery = digest("disabled-recovery|" + randomKey())
      const [inserted] = await db.batch([
        db.prepare("INSERT INTO opervia_accounts(user_id,email,verifier,recovery,created) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING")
          .bind(uid, email, verifyPassword(password), unusedRecovery, now),
        db.prepare("INSERT INTO opervia_sessions(digest,user_id,issued,active,remembered) SELECT ?,user_id,?,?,? FROM opervia_accounts WHERE user_id=? AND recovery=?")
          .bind(sessionHash, now, now, remembered, uid, unusedRecovery),
      ])
      if (!inserted.meta.changes) return fail("This sign-in is already in use. Sign in or reset your password.", 409)
    }
    const previous = cookieValue(req)
    await db.batch([
      db.prepare("DELETE FROM opervia_sessions WHERE (remembered=0 AND (issued<=? OR active<=?)) OR (remembered=1 AND (issued<=? OR digest=?))")
        .bind(now - lifetime, now - idleTime, now - deviceLifetime, digest(previous)),
      db.prepare("DELETE FROM opervia_attempts WHERE since<=? OR scope=?")
        .bind(now - 900000, digest("opervia|" + action + ":" + email)),
    ]).catch(() => {})
    if (remembered) return reply({ device: deviceTag(token) }, 200, deviceCookie(token))
    return reply({ token }, 200, previous ? deviceCookie("") : undefined)
  } catch (error) {
    console.error("Stayline account request failed", error instanceof Error ? error.name : "UnknownError")
    return fail("We couldn’t reach your account. Please try again.", 503)
  }
}
