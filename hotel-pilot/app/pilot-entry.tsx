"use client"
import { useEffect, useState, type FormEvent } from "react"
import { ArrowLeft, ArrowRight, Check, Copy, Eye, EyeOff, KeyRound, Hotel } from "lucide-react"
import { HotelScene } from "./scene"
import { canRemember, enterAccount, hasSession } from "./access"
type View = "login" | "register" | "recover" | "migrate" | "help" | "saved"

const titles = {
  login: ["Welcome back", "Sign in to your hotel workspace.", "Sign in"],
  register: [
    "Create account",
    "Use Gmail, work email or another address as your sign-in name.",
    "Create account",
  ],
  recover: [
    "Reset password",
    "Use the private recovery key you saved when creating your account.",
    "Reset password",
  ],
  migrate: [
    "Move your account",
    "Keep your original hotel, team and training records. Choose your new Opervia sign-in.",
    "Save email sign-in",
  ],
  help: ["Sign-in help", "Choose the option that applies to your account.", ""],
  saved: [
    "Save your key",
    "Keep this recovery key somewhere private. You’ll need it if you forget your password.",
    "",
  ],
}
export function PilotEntry({
  initial,
  expired,
  initialView,
  transfer,
}: {
  initial: number
  expired: boolean
  initialView: View
  transfer: string
}) {
  const [view, setView] = useState<View>(initialView)
  const [error, setError] = useState(expired ? "Your session ended. Please sign in again." : "")
  const [pending, setPending] = useState(false)
  const [remember, setRemember] = useState(false)
  const [checking, setChecking] = useState(false)
  const [reveal, setReveal] = useState(false)
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [copied, setCopied] = useState(false)
  const [previous, setPrevious] = useState(false)
  useEffect(() => {
    if ((initialView === "login" || initialView === "register") && !expired && hasSession()) {
      location.replace("/?workspace=1")
      return
    }
    try {
      setPrevious(localStorage.getItem("op-live") === "1")
    } catch {}
  }, [initialView, expired])
  async function changeRemember(checked: boolean) {
    setError("")
    if (!checked) return setRemember(false)
    setChecking(true)
    if (await canRemember()) setRemember(true)
    else
      setError(
        "Couldn’t save a sign-in on this device. Allow site cookies and try again, or sign in for this tab only.",
      )
    setChecking(false)
  }
  function show(next: View) {
    if (pending || checking) return
    setView(next)
    setReveal(false)
    setError("")
  }
  const [title, message, action] = titles[view]
  const open = () => location.replace("/?workspace=1")
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending || checking) return
    const form = e.currentTarget
    const fields = Object.fromEntries(new FormData(form)) as Record<string, string>
    if (view !== "login" && fields.password !== fields.confirmation) {
      setError("The passwords don’t match.")
      return
    }
    delete fields.confirmation
    setPending(true)
    setError("")
    try {
      const recovery = await enterAccount({ ...fields, action: view }, remember)
      if (view === "migrate") {
        try {
          localStorage.removeItem("op-live")
        } catch {}
      }
      form.reset()
      if (recovery) {
        setCode(recovery)
        setView("saved")
      } else open()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.")
    } finally {
      setPending(false)
    }
  }
  return (
    <HotelScene initial={initial}>
      {["recover", "migrate", "help"].includes(view) && (
        <button className="entry-back" disabled={pending || checking} onClick={() => show("login")}>
          <ArrowLeft size={15} /> Back to sign in
        </button>
      )}
      <h1>{title}</h1>
      <p className="arrival-description">{message}</p>
      {previous && (view === "login" || view === "register") && (
        <p className="move-hint">
          <a href={transfer} target="_top">
            Move your existing pilot workspace
          </a>
        </p>
      )}
      {view === "help" ? (
        <div className="account-options">
          <button onClick={() => show("recover")}>
            <KeyRound />
            <span>
              <b>Use a recovery key</b>
              <small>Reset an Opervia password</small>
            </span>
            <ArrowRight />
          </button>
          <a href={transfer} target="_top">
            <Hotel />
            <span>
              <b>Move an earlier pilot account</b>
              <small>Confirm your old ChatGPT sign-in once</small>
            </span>
            <ArrowRight />
          </a>
          <p>
            Lost the key? Staff can ask a manager to remove the old membership and send a fresh
            invitation to use with a new account.
          </p>
        </div>
      ) : view === "saved" ? (
        <>
          <div className="key-field">
            <code>{code}</code>
            <button
              type="button"
              aria-label="Copy recovery key"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code)
                  setCopied(true)
                  setError("")
                } catch {
                  setError("Select and copy the recovery key above.")
                }
              }}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <p className="key-info">
            {copied ? "Copied. " : ""}This key is shown once. Password resets by email are unavailable.
          </p>
          <button className="arrival-submit" onClick={open}>
            Continue to workspace <ArrowRight size={18} />
          </button>
        </>
      ) : (
        <form
          className="account-form"
          key={view}
          onSubmit={submit}
          method="post"
          action="/api/account"
          autoComplete="on"
        >
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={254}
              placeholder="you@example.com"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          {view === "recover" && (
            <label>
              Recovery key
              <input
                type="text"
                name="key"
                autoComplete="off"
                required
                maxLength={64}
                placeholder="Enter your saved key"
                autoCapitalize="none"
                spellCheck={false}
              />
            </label>
          )}
          <label>
            {view === "login" ? "Password" : "New Opervia password"}
            <span className="password-field">
              <input
                name="password"
                type={reveal ? "text" : "password"}
                required
                minLength={view === "login" ? 1 : 15}
                maxLength={256}
                autoComplete={view === "login" ? "current-password" : "new-password"}
                placeholder={view === "login" ? "Your Opervia password" : "At least 15 characters"}
              />
              <button
                aria-label={reveal ? "Hide password" : "Show password"}
                type="button"
                onClick={() => setReveal(!reveal)}
              >
                {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {view !== "login" && (
            <label>
              Confirm password
              <input
                name="confirmation"
                type={reveal ? "text" : "password"}
                required
                minLength={15}
                maxLength={256}
                placeholder="Repeat your new password"
                autoComplete="new-password"
              />
            </label>
          )}
          <div className="login-preferences">
            <label className="remember-choice">
              <input
                type="checkbox"
                checked={remember || checking}
                disabled={pending || checking}
                onChange={(e) => void changeRemember(e.target.checked)}
              />
              <span>
                Keep me signed in for 30 days
                <small aria-live="polite">
                  {checking
                    ? "Checking this browser…"
                    : remember
                      ? "This browser will reopen your workspace."
                      : "Use only on a personal device."}
                </small>
              </span>
            </label>
          </div>
          {(view === "register" || view === "migrate") && (
            <small>Choose a separate password for Opervia. We’ll give you a recovery key to save.</small>
          )}
          {error && (
            <div role="alert" className="entry-error">
              {error}
            </div>
          )}
          <button type="submit" className="arrival-submit" disabled={pending || checking}>
            {pending ? "Please wait…" : action}
          </button>
          {view === "login" && (
            <button className="entry-link help-link" type="button" onClick={() => show("help")}>
              Need help signing in?
            </button>
          )}
        </form>
      )}
      {view === "saved" && error && (
        <div className="entry-error" role="alert">
          {error}
        </div>
      )}
      {(view === "login" || view === "register") && (
        <div className="entry-change">
          {view === "login" ? "New to Opervia?" : "Already have an account?"}{" "}
          <button
            type="button"
            className="entry-link"
            disabled={pending || checking}
            onClick={() => show(view === "login" ? "register" : "login")}
          >
            {view === "login" ? "Create account" : "Sign in"}
          </button>
        </div>
      )}
    </HotelScene>
  )
}
