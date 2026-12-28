import test from "node:test"
import assert from "node:assert/strict"
import { generateKeyPairSync, sign } from "node:crypto"
import { verifyGoogleToken } from "../lib/firebase-token.ts"

test("accepts only signed, recent Google tokens for Stayline", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 })
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test" }
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => Response.json({ keys: [jwk] }, { headers: { "cache-control": "max-age=300" } })
  const encode = v => Buffer.from(JSON.stringify(v)).toString("base64url")
  const now = Math.floor(Date.now() / 1000)
  const claims = {
    aud: "stayline-c4331", iss: "https://securetoken.google.com/stayline-c4331",
    sub: "google-firebase-uid", email: "person@example.com", email_verified: true,
    iat: now, exp: now + 3600, auth_time: now, firebase: { sign_in_provider: "google.com" },
  }
  const token = changes => {
    const data = encode({ alg: "RS256", kid: "test" }) + "." + encode({ ...claims, ...changes })
    return data + "." + sign("RSA-SHA256", Buffer.from(data), privateKey).toString("base64url")
  }
  try {
    assert.deepEqual(await verifyGoogleToken(token({})), { uid: claims.sub, email: claims.email })
    for (const change of [
      { aud: "other" }, { exp: now - 1 }, { email_verified: false },
      { auth_time: now - 600 }, { firebase: { sign_in_provider: "password" } },
    ]) await assert.rejects(() => verifyGoogleToken(token(change)))
    const parts = token({}).split(".")
    parts[1] = encode({ ...claims, sub: "tampered" })
    await assert.rejects(() => verifyGoogleToken(parts.join(".")))
  } finally { globalThis.fetch = originalFetch }
})
