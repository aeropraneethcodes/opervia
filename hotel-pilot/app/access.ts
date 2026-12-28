import { deviceLifetime, idleTime } from "@/lib/session-policy"

// Temporary logins remain isolated to the tab. Remembered logins require the
// HttpOnly cookie AND a matching public label. No password or bearer token
// goes into localStorage, and an old tab can't act as a newly signed-in user.
const key = "opervia.access.v1"
const last = "opervia.seen.v1"
const deviceKey = "opervia.device.v1"
let pinned: string | undefined

function forgetTab() {
  try {
    sessionStorage.removeItem(key)
    sessionStorage.removeItem(last)
  } catch {}
}
function forgetDevice(tag: string) {
  try {
    if (localStorage.getItem(deviceKey)?.startsWith(tag + ".")) localStorage.removeItem(deviceKey)
  } catch {}
}
function current() {
  try {
    const token = sessionStorage.getItem(key)
    if (token) {
      if (Date.now() - Number(sessionStorage.getItem(last)) >= idleTime) {
        forgetTab()
        return null
      }
      return { name: "x-opervia-session", value: token }
    }
    const [tag, until] = (localStorage.getItem(deviceKey) || "").split(".")
    if (!/^[a-f0-9]{64}$/.test(tag) || (pinned && tag !== pinned)) return null
    if (!(Number(until) > Date.now())) {
      forgetDevice(tag)
      return null
    }
    pinned = tag
    return { name: "x-opervia-device", value: tag }
  } catch {
    return null
  }
}

export const hasSession = () => !!current()
export const isRemembered = () => current()?.name === "x-opervia-device"
export function requireSession() {
  if (hasSession()) return true
  location.replace("/?expired=1")
  return false
}
export function watchSignOut() {
  function onStorage(event: StorageEvent) {
    if (pinned && (!event.key || event.key === deviceKey)) requireSession()
  }
  window.addEventListener("storage", onStorage)
  return () => window.removeEventListener("storage", onStorage)
}

export async function memberFetch(url: string, init: RequestInit = {}) {
  const session = current()
  if (!session) {
    location.replace("/?expired=1")
    throw Error("Sign in again to continue.")
  }
  const headers = new Headers(init.headers)
  headers.set(session.name, session.value)
  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
    redirect: "error",
    credentials: "same-origin",
  })
  if (response.status === 401) {
    if (session.name === "x-opervia-device") forgetDevice(session.value)
    else forgetTab()
    location.replace("/?expired=1")
    throw Error("Your sign-in expired.")
  }
  if (response.ok && session.name === "x-opervia-session")
    sessionStorage.setItem(last, String(Date.now()))
  return response
}

function request(fields: Record<string, string | boolean>) {
  return fetch("/api/account", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  })
}
export async function canRemember() {
  try {
    localStorage.setItem("opervia.check", "1")
    localStorage.removeItem("opervia.check")
    const probe = { action: "check-device" }
    if (!(await request(probe)).ok) return false
    const result = await request({ ...probe, confirm: true })
    return result.ok && ((await result.json()) as { supported?: boolean }).supported === true
  } catch {
    return false
  }
}

export async function enterAccount(fields: Record<string, string>, remember = false) {
  try {
    sessionStorage.setItem("opervia.check", "1")
    sessionStorage.removeItem("opervia.check")
  } catch {
    throw Error("Allow site storage to keep your sign-in in this tab.")
  }
  const r = await request({ ...fields, remember })
  return acceptSession(r)
}

async function acceptSession(r: Response) {
  const result = (await r.json()) as {
    token?: string
    device?: string
    error?: string
  }
  if (!r.ok || !(result.token || result.device))
    throw Error(result.error || "Couldn’t sign in. Try again.")
  forgetTab()
  pinned = result.device
  if (result.device) {
    localStorage.setItem(deviceKey, result.device + "." + (Date.now() + deviceLifetime))
  } else if (result.token) {
    try {
      localStorage.removeItem(deviceKey)
    } catch {}
    sessionStorage.setItem(key, result.token)
    sessionStorage.setItem(last, String(Date.now()))
  }
}

export async function enterGoogle(token: string, remember: boolean, password?: string) {
  const response = await fetch("/api/google", {
    method: "POST", cache: "no-store", credentials: "same-origin", redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, remember, password }),
  })
  const result = await response.clone().json() as { error?: string; linkRequired?: boolean }
  if (result.linkRequired) return { linkRequired: true, error: result.error }
  await acceptSession(response)
  return { linkRequired: false }
}

export async function signOut() {
  const session = current()
  forgetTab()
  if (session) {
    if (session.name === "x-opervia-device") forgetDevice(session.value)
    try {
      await fetch("/api/account", {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        credentials: "same-origin",
        keepalive: true,
        signal: AbortSignal.timeout(4500),
        headers: { "Content-Type": "application/json", [session.name]: session.value },
        body: JSON.stringify({ action: "logout" }),
      })
    } catch {}
  }
  pinned = undefined
  location.replace("/")
}

export async function passwordAction(fields: Record<string, string>) {
  const response = await request(fields)
  let result: { ok?: boolean; error?: string }
  try { result = await response.json() } catch { throw Error("Couldn’t reach Stayline. Try again.") }
  if (!response.ok || !result.ok) throw Error(result.error || "Couldn’t complete the request.")
}
