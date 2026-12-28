"use client"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowLeft, Eye, EyeOff, Mail } from "lucide-react"
import { HotelScene } from "./scene"
import { googleToken, prepareGoogleSignIn } from "@/lib/firebase-client"
import { canRemember, enterAccount, enterGoogle, hasSession, passwordAction } from "./access"

type View = "login" | "register" | "request" | "sent" | "reset"
const titles = {
  login: ["Welcome back", "Sign in to your hotel workspace.", "Sign in"],
  register: ["Create account", "Use Gmail, work email or another address as your sign-in name.", "Create account"],
  request: ["Reset password", "Enter the email address associated with your Stayline account.", "Send reset link"],
  sent: ["Check your email", "If an account matches that address, we’ll send a password reset link. It expires in 30 minutes.", ""],
  reset: ["Choose a new password", "Use a unique password of at least 15 characters.", "Reset password"],
}

export function PilotEntry({ initial, expired, initialView }: {
  initial: number
  expired: boolean
  initialView: "login" | "register"
}) {
  const [view, setView] = useState<View>(initialView)
  const [error, setError] = useState(expired ? "Your session ended. Please sign in again." : "")
  const [notice, setNotice] = useState("")
  const [pending, setPending] = useState(false)
  const [remember, setRemember] = useState(false)
  const [checking, setChecking] = useState(false)
  const [reveal, setReveal] = useState(false)
  const [email, setEmail] = useState("")
  const [token, setToken] = useState("")
  const [linkToken, setLinkToken] = useState("")
  useEffect(() => { void prepareGoogleSignIn().catch(() => {}) }, [])
  const resetLinkOpened = useRef(false)
  async function finishGoogle(idToken: string, password?: string) {
    const result = await enterGoogle(idToken, remember, password)
    if (result.linkRequired) {
      setLinkToken(idToken)
      setError(result.error || "Enter your existing Stayline password to link Google.")
    } else {
      location.replace("/?workspace=1")
    }
  }
  async function googleSignIn() {
    if (pending || checking) return
    setPending(true)
    setError("")
    setNotice("")
    try {
      if (remember && !(await canRemember())) throw Error("Couldn’t save a sign-in on this device.")
      await finishGoogle(await googleToken())
    } catch (e) {
      const code = (e as { code?: string })?.code
      setError(code === "auth/popup-closed-by-user" ? "Google sign-in was cancelled." :
        e instanceof Error ? e.message : "Google sign-in failed. Try again.")
    } finally { setPending(false) }
  }
  async function linkGoogle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const password = String(new FormData(e.currentTarget).get("password") || "")
    setPending(true)
    setError("")
    try { await finishGoogle(linkToken, password) }
    catch (e) { setError(e instanceof Error ? e.message : "Please try again.") }
    finally { setPending(false) }
  }
  useEffect(() => {
    function readLink() {
      const value = new URLSearchParams(location.hash.slice(1)).get("reset")
      if (!value) return false
      resetLinkOpened.current = true
      history.replaceState(null, "", location.pathname + location.search)
      if (!/^[a-f0-9]{64}$/.test(value)) {
        setError("This reset link is invalid. Request a new one.")
        setView("request")
      } else {
        setToken(value)
        setError("")
        setView("reset")
      }
      return true
    }
    const resetting = readLink()
    if (!resetting && !resetLinkOpened.current && !expired && hasSession()) location.replace("/?workspace=1")
    window.addEventListener("hashchange", readLink)
    return () => window.removeEventListener("hashchange", readLink)
  }, [expired])
  function show(next: View) {
    if (pending || checking) return
    setView(next)
    setLinkToken("")
    setReveal(false)
    setError("")
    setNotice("")
    if (next !== "reset") setToken("")
  }
  async function changeRemember(checked: boolean) {
    setError("")
    if (!checked) return setRemember(false)
    setChecking(true)
    if (await canRemember()) setRemember(true)
    else setError("Couldn’t save a sign-in on this device. Allow site cookies or sign in for this tab only.")
    setChecking(false)
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending || checking) return
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    if ((view === "register" || view === "reset") && fields.password !== fields.confirmation) {
      setError("The passwords don’t match.")
      return
    }
    delete fields.confirmation
    setPending(true)
    setError("")
    try {
      if (view === "request") {
        await passwordAction({ action: "request-reset", email })
        setView("sent")
      } else if (view === "reset") {
        await passwordAction({ action: "reset-password", token, password: fields.password })
        setToken("")
        setView("login")
        setNotice("Password updated. Sign in with your new password.")
      } else {
        await enterAccount({ ...fields, action: view }, remember)
        location.replace("/?workspace=1")
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.")
    } finally {
      setPending(false)
    }
  }
  const [title, message, action] = titles[view]
  const accountView = view === "login" || view === "register"
  return (
    <HotelScene initial={initial}>
      {!accountView && <button className="entry-back" disabled={pending} onClick={() => show("login")}>
        <ArrowLeft size={15} /> Back to sign in
      </button>}
      <h1 className={accountView ? "login-title" : undefined}>{title}</h1>
      <p className={accountView ? "arrival-description login-description" : "arrival-description"}>{message}</p>
      {notice && <p role="status" className="key-info">{notice}</p>}
      {accountView && linkToken ? (
        <form className="account-form" onSubmit={linkGoogle}>
          <label>Existing Stayline password
            <input name="password" type="password" autoComplete="current-password" required maxLength={256} />
          </label>
          {error && <div role="alert" className="entry-error">{error}</div>}
          <button className="arrival-submit" disabled={pending}>Link Google and sign in</button>
          <button type="button" className="entry-link" disabled={pending}
            onClick={() => { setLinkToken(""); setError("") }}>Cancel</button>
        </form>
      ) : view === "sent" ? (
        <div className="account-options">
          <p><Mail size={18} style={{ display: "inline-block", verticalAlign: "middle" }} /> Check your spam folder too.</p>
          <button className="entry-link" onClick={() => show("request")}>Request another link</button>
        </div>
      ) : (
        <form className="account-form" key={view} onSubmit={submit} method="post" action="/api/account" autoComplete="on">
          {view !== "reset" && <label>
            Email address
            <input type="email" name="email" autoComplete="username" value={email}
              onChange={(e) => setEmail(e.target.value)} required maxLength={254}
              placeholder="you@example.com" autoCapitalize="none" spellCheck={false} />
          </label>}
          {view !== "request" && <>
            <label>
              {view === "login" ? "Password" : "New Stayline password"}
              <span className="password-field">
                <input name="password" type={reveal ? "text" : "password"} required
                  minLength={view === "login" ? 1 : 15} maxLength={256}
                  autoComplete={view === "login" ? "current-password" : "new-password"}
                  placeholder={view === "login" ? "Your Stayline password" : "At least 15 characters"} />
                <button aria-label={reveal ? "Hide password" : "Show password"} type="button"
                  onClick={() => setReveal(!reveal)}>{reveal ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </span>
            </label>
            {view !== "login" && <label>
              Confirm password
              <input name="confirmation" type={reveal ? "text" : "password"} required minLength={15}
                maxLength={256} placeholder="Repeat your new password" autoComplete="new-password" />
            </label>}
          </>}
          {accountView && <div className="login-preferences">
            <label className="remember-choice">
              <input type="checkbox" checked={remember || checking} disabled={pending || checking}
                onChange={(e) => void changeRemember(e.target.checked)} />
              <span>Keep me signed in for 30 days
                <small aria-live="polite">{checking ? "Checking this browser…" : remember
                  ? "This browser will reopen your workspace." : "Use only on a personal device."}</small>
              </span>
            </label>
          </div>}
          {view === "register" && <small>Choose a separate password for Stayline. You can reset it by email.</small>}
          {error && <div role="alert" className="entry-error">{error}</div>}
          <button type="submit" className="arrival-submit" disabled={pending || checking}>
            {pending ? "Please wait…" : action}
          </button>
          {view === "login" && <button className="entry-link help-link" type="button"
            onClick={() => show("request")}>Forgot password?</button>}
        </form>
      )}
      {accountView && !linkToken && <div style={{ marginTop: 12 }}>
        <button type="button" className="arrival-submit" style={{ width: "100%", background: "transparent", color: "inherit", border: "1px solid currentColor" }}
          disabled={pending || checking} onClick={() => void googleSignIn()}>Continue with Google</button>
      </div>}
      {accountView && !linkToken && <div className="entry-change">
        {view === "login" ? "New to Stayline?" : "Already have an account?"}{" "}
        <button type="button" className="entry-link" disabled={pending || checking}
          onClick={() => show(view === "login" ? "register" : "login")}>
          {view === "login" ? "Create account" : "Sign in"}
        </button>
      </div>}
    </HotelScene>
  )
}
