"use client"
import { useState, useEffect, type ReactNode } from "react"
import { ArrowUpRight, Sun, Moon, LogOut } from "lucide-react"
import { Mark, today, time } from "./ui"
import { signOut } from "./access"

const east = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "2-digit",
  hourCycle: "h23",
})
export const easternHour = (now: number) => Number(east.format(now))
type Theme = "day" | "dusk"
export function useLight(now: number) {
  const [preference, setPreference] = useState<Theme | null>(null)
  useEffect(() => {
    try {
      const theme = sessionStorage.getItem("opervia.lighting")
      if (theme === "day" || theme === "dusk") setPreference(theme)
    } catch {}
  }, [])
  const h = easternHour(now)
  const light = preference || (h < 6 || h >= 18 ? "dusk" : "day")
  function toggle() {
    const next = light === "day" ? "dusk" : "day"
    setPreference(next)
    try {
      sessionStorage.setItem("opervia.lighting", next)
    } catch {}
  }
  return { light, toggle }
}
export function Lighting({ light, toggle }: { light: Theme; toggle: () => void }) {
  const title = light === "day" ? "Switch to evening" : "Switch to daylight"
  return (
    <button type="button" className="light-switch" aria-label={title} title={title} onClick={toggle}>
      {light === "day" ? <Moon size={18} /> : <Sun size={19} />}
    </button>
  )
}
export function HotelScene({
  initial,
  children,
  inside = false,
}: {
  initial: number
  children: ReactNode
  inside?: boolean
}) {
  const [now, setNow] = useState(initial)
  useEffect(() => {
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(id)
  }, [])
  const theme = useLight(now)
  const date = today(now, { weekday: "long", month: "long", day: "numeric" })
  const clock = time(now).split(/\s+/)
  return (
    <div className="arrival" data-light={theme.light}>
      <div className="arrival-backdrop" aria-hidden="true" />
      <header className="arrival-head">
        <a className="wordmark" href="/">
          <Mark />
          <span>Opervia</span>
        </a>
        <div className="arrival-links">
          <Lighting {...theme} />
          {inside ? (
            <button className="visit" onClick={() => void signOut()}>
              Sign out <LogOut size={16} />
            </button>
          ) : (
            <a className="visit" href="/?demo=1">
              Explore demo <ArrowUpRight size={17} />
            </a>
          )}
        </div>
      </header>
      <main className="arrival-body">
        <section className="access-card">{children}</section>
        <div className="arrival-brand">
          <img src="/opervia-brand.svg" alt="" className="brand-art" />
          <div className="brand-caption">
            <strong>Opervia</strong>
            <span>Hotel operations workspace</span>
          </div>
          <div className="lobby-clock">
            <div>{date}</div>
            <time>
              {clock[0]}
              <span>{clock[1]}</span>
            </time>
            <div className="local-time">Eastern Time</div>
          </div>
        </div>
      </main>
    </div>
  )
}
