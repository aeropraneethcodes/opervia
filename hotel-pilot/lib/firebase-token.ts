// Verify Firebase ID tokens using Google's public signing keys. Only Google
// provider sessions for this project are accepted.
const project = "stayline-c4331"
const keysUrl = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
let cached: { keys: JsonWebKey[]; expires: number } | undefined

function bytes(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw Error("Invalid token")
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}
function decode(value: string) {
  return JSON.parse(new TextDecoder().decode(bytes(value)))
}
async function signingKeys(refresh = false) {
  if (!refresh && cached && cached.expires > Date.now()) return cached.keys
  const response = await fetch(keysUrl, { signal: AbortSignal.timeout(6000) })
  if (!response.ok) throw Error("Signing keys unavailable")
  const { keys } = await response.json() as { keys: JsonWebKey[] }
  if (!Array.isArray(keys)) throw Error("Invalid signing keys")
  const age = Number(response.headers.get("cache-control")?.match(/max-age=(\d+)/)?.[1] || 300)
  cached = { keys, expires: Date.now() + Math.min(age, 3600) * 1000 }
  return keys
}
export async function verifyGoogleToken(token: unknown) {
  if (typeof token !== "string" || token.length > 3500) throw Error("Invalid token")
  const parts = token.split(".")
  if (parts.length !== 3) throw Error("Invalid token")
  const [head, payload, signature] = parts
  const header = decode(head), claims = decode(payload)
  const now = Math.floor(Date.now() / 1000)
  if (header.alg !== "RS256" || typeof header.kid !== "string" ||
      claims.aud !== project || claims.iss !== "https://securetoken.google.com/" + project ||
      typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 128 ||
      !Number.isFinite(claims.exp) || claims.exp <= now ||
      !Number.isFinite(claims.iat) || claims.iat > now + 60 ||
      !Number.isFinite(claims.auth_time) || claims.auth_time > now + 60 ||
      now - claims.auth_time > 300 || claims.email_verified !== true ||
      claims.firebase?.sign_in_provider !== "google.com" || typeof claims.email !== "string")
    throw Error("Invalid token")
  let key = (await signingKeys()).find(k => (k as JsonWebKey & {kid?: string}).kid === header.kid)
  // Refresh only when the cache has expired. Unknown keys fail closed.
  if (!key) throw Error("Unknown signing key")
  const publicKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"])
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, bytes(signature), new TextEncoder().encode(head + "." + payload))))
    throw Error("Invalid signature")
  return { uid: claims.sub as string, email: claims.email as string }
}
