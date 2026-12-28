import { authDB, allowAttempt, verifyPassword, match, normalEmail, randomKey, digest, deviceTag, deviceCookie, cookieValue } from "@/lib/account"
import { ensureSchema } from "@/lib/ensure-schema"
import { verifyGoogleToken } from "@/lib/firebase-token"

export const dynamic = "force-dynamic"
const reply = (body: object, status = 200, cookie?: string) => Response.json(body, {
  status, headers: { "cache-control": "private, no-store", ...(cookie ? { "set-cookie": cookie } : {}) },
})
export async function POST(req: Request) {
  const origin = req.headers.get("origin")
  if (!origin || origin !== new URL(req.url).origin || req.headers.get("sec-fetch-site") === "cross-site" ||
      req.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return reply({ error: "Open Stayline directly in your browser." }, 403)
  if (Number(req.headers.get("content-length")) > 4096) return reply({ error: "Request too large." }, 413)
  try {
    const raw = await req.text()
    if (raw.length > 4096) return reply({ error: "Request too large." }, 413)
    const body = JSON.parse(raw)
    const db = authDB()
    await ensureSchema(db)
    const now = Date.now(), ip = req.headers.get("cf-connecting-ip")
    if (ip && !(await allowAttempt("google-ip:" + ip, 90, now)))
      return reply({ error: "Too many attempts. Try again later." }, 429)
    let identity
    try { identity = await verifyGoogleToken(body.token) }
    catch { return reply({ error: "Google sign-in expired or could not be verified. Try again." }, 401) }
    const email = normalEmail(identity.email)
    if (!email) return reply({ error: "Google email is not supported." }, 400)
    let linked = await db.prepare("SELECT user_id FROM opervia_google_identities WHERE google_uid=?")
      .bind(identity.uid).first<{ user_id: string }>()
    if (!linked) {
      const existing = await db.prepare("SELECT user_id,verifier FROM opervia_accounts WHERE email=?")
        .bind(email).first<{ user_id: string; verifier: string }>()
      if (existing) {
        // Never attach Google to an existing account based on email alone.
        if (typeof body.password !== "string" || !body.password || body.password.length > 256)
          return reply({ error: "An existing Stayline account uses this email. Enter its Stayline password to link Google.", linkRequired: true }, 409)
        if (!(await allowAttempt("google-link:" + email, 12, now)))
          return reply({ error: "Too many attempts. Try again later." }, 429)
        if (!match(verifyPassword(body.password, existing.verifier), existing.verifier))
          return reply({ error: "That Stayline password didn’t match.", linkRequired: true }, 401)
        await db.prepare("INSERT OR IGNORE INTO opervia_google_identities(google_uid,user_id) SELECT ?,user_id FROM opervia_accounts WHERE user_id=? AND verifier=?")
          .bind(identity.uid, existing.user_id, existing.verifier).run()
      } else {
        const uid = "member_" + crypto.randomUUID()
        // Google-only accounts have an unguessable password verifier.
        const verifier = verifyPassword(randomKey()), recovery = digest(randomKey())
        await db.batch([
          db.prepare("INSERT OR IGNORE INTO opervia_accounts(user_id,email,verifier,recovery,created) VALUES(?,?,?,?,?)")
            .bind(uid, email, verifier, recovery, now),
          db.prepare("INSERT OR IGNORE INTO opervia_google_identities(google_uid,user_id) SELECT ?,user_id FROM opervia_accounts WHERE user_id=?")
            .bind(identity.uid, uid),
        ])
      }
      linked = await db.prepare("SELECT user_id FROM opervia_google_identities WHERE google_uid=?")
        .bind(identity.uid).first<{ user_id: string }>()
      if (!linked) return reply({ error: "Couldn’t link this account. Sign in with your existing account or try again." }, 409)
    }
    const token = randomKey(), remembered = body.remember === true ? 1 : 0
    await db.prepare("INSERT INTO opervia_sessions(digest,user_id,issued,active,remembered) VALUES(?,?,?,?,?)")
      .bind(digest(token), linked.user_id, now, now, remembered).run()
    return remembered ? reply({ device: deviceTag(token) }, 200, deviceCookie(token)) :
      reply({ token }, 200, cookieValue(req) ? deviceCookie("") : undefined)
  } catch {
    return reply({ error: "Couldn’t complete Google sign-in. Please try again." }, 503)
  }
}
