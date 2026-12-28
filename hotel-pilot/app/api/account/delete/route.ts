import { authDB, getAccount, match, verifyPassword, allowAttempt, deviceCookie } from "@/lib/account"
import { ensureSchema } from "@/lib/ensure-schema"
import { verifyGoogleToken } from "@/lib/firebase-token"
import { removeMember } from "@/lib/account-removal"
import type { State } from "@/lib/model"

export const dynamic = "force-dynamic"
const reply = (data: object, status = 200, clear = false) => Response.json(data, {
  status, headers: { "cache-control": "private, no-store", ...(clear ? { "set-cookie": deviceCookie("") } : {}) },
})
export async function POST(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin ||
      req.headers.get("sec-fetch-site") === "cross-site" ||
      req.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return reply({ error: "Open Stayline directly." }, 403)
  if (Number(req.headers.get("content-length")) > 12000) return reply({ error: "Request too large." }, 413)
  try {
    const auth = await getAccount(req)
    if (!auth) return reply({ error: "Sign in again." }, 401)
    const db = authDB()
    await ensureSchema(db)
    const raw = await req.text()
    if (raw.length > 12000) return reply({ error: "Request too large." }, 413)
    const body = JSON.parse(raw)
    if (body.confirm !== "DELETE") return reply({ error: "Type DELETE to confirm." }, 400)
    if (!(await allowAttempt("delete:" + auth.userId, 8, Date.now())))
      return reply({ error: "Too many attempts. Try again later." }, 429)
    const account = await db.prepare("SELECT verifier FROM opervia_accounts WHERE user_id=?")
      .bind(auth.userId).first<{ verifier: string }>()
    if (!account) return reply({ error: "Sign in again." }, 401)
    let verified = false
    if (typeof body.password === "string" && body.password.length > 0 && body.password.length <= 256)
      verified = match(verifyPassword(body.password, account.verifier), account.verifier)
    if (!verified && typeof body.token === "string") {
      try {
        const identity = await verifyGoogleToken(body.token)
        const linked = await db.prepare("SELECT user_id FROM opervia_google_identities WHERE google_uid=?")
          .bind(identity.uid).first<{ user_id: string }>()
        verified = linked?.user_id === auth.userId
      } catch {}
    }
    if (!verified) return reply({ error: "Couldn’t verify your sign-in. Try your password or linked Google account." }, 400)
    const row = await db.prepare("SELECT id,revision,state FROM portfolios WHERE EXISTS (SELECT 1 FROM json_each(portfolios.state,'$.people') p WHERE json_extract(p.value,'$.account')=? AND coalesce(json_extract(p.value,'$.archived'),0)=0)")
      .bind(auth.userId).first<{ id: string; revision: number; state: string }>()
    const deletion = () => db.prepare("DELETE FROM opervia_accounts WHERE user_id=? AND verifier=? AND changes()=1")
      .bind(auth.userId, account.verifier)
    if (row) {
      const state: State = JSON.parse(row.state)
      try { removeMember(state, auth.userId, typeof body.successor === "string" ? body.successor : undefined) }
      catch (e) { return reply({ error: e instanceof Error ? e.message : "Couldn’t update the workspace." }, 400) }
      const update = db.prepare("UPDATE portfolios SET state=?,revision=revision+1 WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM opervia_accounts WHERE user_id=? AND verifier=?)")
        .bind(JSON.stringify(state), row.id, row.revision, auth.userId, account.verifier)
      const [, deleted] = await db.batch([update, deletion()])
      if (!deleted.meta.changes) return reply({ error: "Your workspace changed. Refresh and try again." }, 409)
    } else {
      const deleted = await db.prepare("DELETE FROM opervia_accounts WHERE user_id=? AND verifier=? AND NOT EXISTS (SELECT 1 FROM portfolios, json_each(portfolios.state,'$.people') p WHERE json_extract(p.value,'$.account')=?)")
        .bind(auth.userId, account.verifier, auth.userId).run()
      if (!deleted.meta.changes) return reply({ error: "Your account changed. Try again." }, 409)
    }
    return reply({ ok: true }, 200, true)
  } catch {
    return reply({ error: "Couldn’t delete your account. Please try again." }, 503)
  }
}
