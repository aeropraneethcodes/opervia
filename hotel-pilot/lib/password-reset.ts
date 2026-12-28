import { env } from "cloudflare:workers"
import { digest, randomKey } from "./account"

export const resetLifetime = 30 * 60_000
export const resetDigest = (token: string) => digest("password-reset|" + token)
export const validResetToken = (token: unknown): token is string =>
  typeof token === "string" && /^[a-f0-9]{64}$/.test(token)

function mailConfig() {
  const key = env.RESEND_API_KEY?.trim()
  const from = env.RESET_FROM_EMAIL?.trim()
  const rawOrigin = env.STAYLINE_PUBLIC_ORIGIN || "https://opervia.aravellisimha.workers.dev"
  try {
    const url = new URL(rawOrigin)
    if (!key || !from || url.protocol !== "https:" || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash) return null
    return { key, from, origin: url.origin }
  } catch {
    return null
  }
}

export const resetMailConfigured = () => !!mailConfig()

export async function sendResetEmail(email: string, token: string) {
  const config = mailConfig()
  if (!config) throw Error("Reset email is not configured")
  const link = config.origin + "/#reset=" + token
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + config.key,
      "Content-Type": "application/json",
      "Idempotency-Key": "stayline-reset-" + resetDigest(token),
    },
    body: JSON.stringify({
      from: config.from,
      to: [email],
      subject: "Reset your Stayline password",
      text: "Someone requested a password reset for your Stayline account.\n\n" + link +
        "\n\nThis link expires in 30 minutes and can be used once. If you didn’t request it, you can ignore this email.",
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error("Reset email delivery failed")
}

// Only a digest is stored. A link is never generated for an unknown account.
export async function issueReset(db: D1Database, email: string, now: number) {
  const account = await db.prepare("SELECT user_id FROM opervia_accounts WHERE email=?")
    .bind(email).first<{ user_id: string }>()
  if (!account) return
  const token = randomKey()
  const hash = resetDigest(token)
  await db.batch([
    db.prepare("DELETE FROM opervia_password_resets WHERE expires<=?").bind(now),
    db.prepare("INSERT INTO opervia_password_resets(digest,user_id,expires) VALUES(?,?,?)")
      .bind(hash, account.user_id, now + resetLifetime),
  ])
  try {
    await sendResetEmail(email, token)
  } catch {
    await db.prepare("DELETE FROM opervia_password_resets WHERE digest=?").bind(hash).run()
    console.error("Stayline reset email delivery failed")
  }
}
