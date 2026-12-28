"use client"
import { useState, useEffect, useRef } from "react"
import {
  PanelLeft,
  Menu,
  Bell,
  Settings,
  Search,
  LayoutGrid,
  Inbox,
  CalendarClock,
  Users,
  GraduationCap,
  BookOpen,
  Building2,
  ClipboardCheck,
  ChartNoAxesCombined,
  ChevronsUpDown,
  ChevronDown,
  Check,
  X,
  RefreshCw,
  Hotel,
  Plus,
  BriefcaseBusiness,
  TicketCheck,
  ArrowRight,
} from "lucide-react"
import {
  type State,
  type Action,
  canManage,
  canLead,
  visible,
  getUser,
  scopeState,
  stats,
} from "@/lib/model"
import { demo } from "@/lib/demo"
import { apply, type Info } from "@/lib/actions"
import { Context, Avatar, Mark, Sun, Photo, attention, type Modal, type Ctx } from "./ui"
import { memberFetch, requireSession, watchSignOut } from "./access"
import { HotelScene } from "./scene"
import { AssistantMark } from "./assistant-mark"
import { Overview, Pages } from "./pages"
import { Dialogs } from "./dialogs"
const localKey = "opervia.v4"
const groups = [
  ["Workspace", ["Overview", "Ask Stayline", "Inbox", "Shifts"], [LayoutGrid, Sun, Inbox, CalendarClock]],
  ["People", ["Team", "Training", "Knowledge base"], [Users, GraduationCap, BookOpen]],
  [
    "Management",
    ["Properties", "Approvals", "Reports"],
    [Building2, ClipboardCheck, ChartNoAxesCombined],
  ],
] as const
type Session = { me: string; view: State; rev: number; info?: Info; enhanced?: boolean }
async function post(a: Action): Promise<Session & { empty?: boolean; login?: boolean }> {
  const r = await memberFetch("/api/operations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(a),
  })
  const data = (await r.json()) as Session & { empty?: boolean; login?: boolean; error?: string }
  if (data.login) return data
  if (!r.ok) throw Error(data.error || "Could not save your changes. Try again.")
  return data
}
function sample(t: number, uid = "o", reset = false) {
  let data: State = demo(t)
  try {
    if (!reset && localStorage.getItem(localKey)) data = JSON.parse(localStorage.getItem(localKey)!)
  } catch {}
  const me = data.people.find((x) => x.account === uid && !x.archived) || data.people[0]
  return { data, session: { me: me.id, view: visible(data, me), rev: 0 } }
}
export default function Workspace({
  initial,
  liveEntry = false,
}: {
  initial: number
  liveEntry?: boolean
}) {
  const [gate, setGate] = useState(liveEntry)
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session>(() => {
    const data = demo(initial)
    return { me: "o", view: visible(data, data.people[0]), rev: 0 }
  })
  const isDemo = !session.rev,
    all = session.view,
    u = all.people.find((p) => p.id === session.me)!,
    manage = canManage(u),
    lead = canLead(u)
  const [now, setTime] = useState(initial),
    [filter, setFilter] = useState(""),
    [page, setPage] = useState("Overview"),
    [tab, setTab] = useState(""),
    [pop, setPop] = useState<Modal | null>(null)
  const [dropdown, setDrop] = useState(false),
    [nav, setNav] = useState(false),
    [slim, setSlim] = useState(false),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [notice, setNotice] = useState("")
  const liveLoaded = useRef(false)
  const record = useRef<State | null>(null),
    lock = useRef(false),
    timer = useRef<number>(0)
  const s = scopeState(all, filter),
    home = filter || u.hotel || all.hotels[0].id,
    m = stats(s),
    items = attention(s, u),
    reviews = items.filter((a) => ["policy", "assignment"].includes(a.kind) && a.order !== 4).length
  const close = () => {
    setPop(null)
    setErr("")
    setNotice("")
    setDrop(false)
    setNav(false)
  }
  const toast = (msg: string) => {
    clearTimeout(timer.current)
    setNotice(msg)
    timer.current = window.setTimeout(() => setNotice(""), 3150)
  }
  const go = (p: string, t = "") => {
    close()
    setPage(p)
    setTab(t)
    window.scrollTo(0, 0)
  }
  const scope = (hotel: string) => {
    setFilter(hotel)
    close()
    setTab("")
    window.scrollTo(0, 0)
  }
  const open: Ctx["open"] = (kind, id, hotel, text, extra) => {
    close()
    setPop({ kind, id, hotel, text, extra })
  }
  const switchUser = (uid: string, reset = false) => {
    setGate(false)
    const { data, session } = sample(Date.now(), uid, reset)
    record.current = data
    setSession(session)
    setFilter("")
    go("Overview")
    setTime(Date.now())
    try {
      localStorage.setItem(localKey, JSON.stringify(data))
      sessionStorage.setItem("op-person", session.me)
    } catch {
      toast("Demo changes will last until you reload.")
    }
  }
  const connect = async (a: Action = { type: "read" }) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setErr("")
    try {
      const result = await post(a)
      if (result.login) return location.replace("/")
      if (result.empty) {
        liveLoaded.current = false
        setReady(true)
        setGate(true)
        return close()
      }
      liveLoaded.current = true
      setSession(result)
      setGate(false)
      setTime(Date.now())
      if (a.refresh) {
        close()
        toast("Workspace refreshed")
      } else {
        setFilter("")
        go("Overview")
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load this workspace.")
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  useEffect(() => {
    if (liveEntry) {
      if (!requireSession()) return
      void connect()
    } else
      try {
        const persona = sessionStorage.getItem("op-person") || "o",
          sampleData = sample(initial, persona)
        record.current = sampleData.data
        setSession(sampleData.session)
        localStorage.setItem(localKey, JSON.stringify(record.current))
      } catch {
        record.current = demo(initial)
      }
    setTime(Date.now())
    const t = window.setInterval(() => {
      if (!liveEntry || requireSession()) setTime(Date.now())
    }, 30000)
    function checkSession() {
      if (liveEntry && document.visibilityState !== "hidden") requireSession()
    }
    const unwatch = liveEntry ? watchSignOut() : undefined
    window.addEventListener("pageshow", checkSession)
    document.addEventListener("visibilitychange", checkSession)
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (!liveEntry || liveLoaded.current) open("search")
      }
      if (e.key === "Escape") {
        setDrop(false)
        setNav(false)
      }
    }
    window.addEventListener("keydown", keys)
    return () => {
      clearInterval(t)
      unwatch?.()
      window.removeEventListener("keydown", keys)
      window.removeEventListener("pageshow", checkSession)
      document.removeEventListener("visibilitychange", checkSession)
    }
  }, [])
  const send: Ctx["send"] = async (a, msg = "", keep = false) => {
    if (lock.current) return null
    lock.current = true
    setBusy(true)
    setErr("")
    try {
      const payload = { hotel: home, ...a }
      let info: Info = {}
      if (isDemo) {
        let data = structuredClone(record.current || demo(initial))
        try {
          const saved = localStorage.getItem(localKey)
          if (saved) data = JSON.parse(saved)
        } catch {}
        const member = getUser(data, u.id)
        info = await apply(data, member, { ...payload, simulate: true })
        try {
          localStorage.setItem(localKey, JSON.stringify(data))
        } catch {
          toast("Storage is full. Changes may not persist.")
        }
        record.current = data
        setSession({ view: visible(data, member), me: u.id, rev: 0 })
      } else {
        const result = await post({ ...payload, rev: session.rev })
        if (result.login) {
          location.replace("/")
          return null
        }
        setSession(result)
        info = result.info || {}
      }
      setTime(Date.now())
      if (!keep) close()
      if (msg) toast(msg)
      if (info.invite) open("code", info.id, undefined, info.invite, info.name)
      return info
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Unable to save. Please try again.")
      return null
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const ctx: Ctx = {
    s,
    all,
    u,
    manage,
    lead,
    home,
    filter,
    page,
    tab,
    now,
    isDemo,
    enhanced: !!session.enhanced,
    busy,
    pop,
    notice,
    err,
    open,
    close,
    go,
    scope,
    toast,
    fail: setErr,
    send,
    switchUser,
    connect,
    hotel: (id) => all.hotels.find((h) => h.id === id)?.name || "All properties",
    person: (id) => all.people.find((p) => p.id === id),
  }
  const toggleNav = () => (window.innerWidth <= 1020 ? setNav((v) => !v) : setSlim((v) => !v))
  if (gate)
    return (
      <Context.Provider value={ctx}>
        <HotelScene initial={initial} inside>
          {ready ? (
            <>
              <h1>Choose your hotel</h1>
              <p className="arrival-description">Your hotel sets your role when they invite you.</p>
              <div className="account-options">
                <button disabled={busy} onClick={() => open("join")}>
                  <TicketCheck />
                  <span>
                    <b>Join a team</b>
                    <small>Use your invitation code</small>
                  </span>
                  <ArrowRight />
                </button>
                <button disabled={busy} onClick={() => open("create")}>
                  <Building2 />
                  <span>
                    <b>Create a workspace</b>
                    <small>For owners setting up their first hotel</small>
                  </span>
                  <ArrowRight />
                </button>
              </div>
            </>
          ) : err ? (
            <>
              <h1>Couldn’t connect</h1>
              <p className="arrival-description" role="alert">
                {err}
              </p>
              <button className="arrival-submit" onClick={() => connect()} disabled={busy}>
                Try again
              </button>
            </>
          ) : (
            <>
              <h1>Stayline</h1>
              <p role="status" className="arrival-description">
                Opening your hotel workspace…
              </p>
            </>
          )}
        </HotelScene>
        {pop && <Dialogs key={JSON.stringify(pop)} />}
      </Context.Provider>
    )
  return (
    <Context.Provider value={ctx}>
      <div className={"shell " + (nav ? "showNav " : "") + (slim ? "slim" : "")}>
        {nav && <button className="shade" aria-label="Close navigation" onClick={() => setNav(false)} />}
        <aside>
          <button className="brand" onClick={() => go("Overview")} aria-label="Stayline home">
            <Mark />
            <span>Stayline</span>
          </button>
          <nav>
            {groups.map(([label, pages, icons]) => {
              if (label === "Management" && !lead) return null
              return (
                <div key={label} className="navGroup">
                  <div className="navLabel">{label}</div>
                  {pages.map((p, i) => {
                    if ((!manage && ["Properties", "Reports"].includes(p)) || (!lead && p === "Team"))
                      return null
                    const Icon = icons[i],
                      n = p === "Inbox" ? m.open.length : p === "Approvals" ? reviews : 0
                    return (
                      <button
                        key={p}
                        title={p === "Ask Stayline" ? "Ask Pip" : p}
                        aria-label={p === "Ask Stayline" ? "Ask Pip" : p}
                        aria-current={p === page ? "page" : undefined}
                        onClick={() => go(p)}
                      >
                        {p === "Ask Stayline" ? <AssistantMark /> : <Icon size={19} />}
                        <span>{p === "Ask Stayline" ? "Ask Pip" : p}</span>
                        {!!n && <em>{n}</em>}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </nav>
          <div className="navBase">
            <button title="Rate the pilot" onClick={() => open("feedback")}>
              <ClipboardCheck size={19} />
              <span>Rate the pilot</span>
            </button>
            <button title="Settings" aria-label="Settings" onClick={() => open("settings")}>
              <Settings size={19} />
              <span>Settings</span>
            </button>
            <button
              className="profile"
              aria-label="Switch account or workspace"
              onClick={() => open("account")}
            >
              <Avatar p={u} size={37} />
              <span>
                <b>{u.name}</b>
                <small>
                  {u.access === "Owner"
                    ? "Portfolio owner"
                    : u.access === "Employee"
                      ? u.dept + " staff"
                      : u.access}
                </small>
              </span>
              <ChevronsUpDown size={16} />
            </button>
          </div>
        </aside>
        <div className="main">
          <header>
            <button className="icon togglenav" aria-label="Toggle navigation" onClick={toggleNav}>
              <PanelLeft size={21} className="desk" />
              <Menu size={23} className="mobile" />
            </button>
            <span className="divider" />
            <div className="picker">
              <button className="scope" aria-expanded={dropdown} onClick={() => setDrop(!dropdown)}>
                <Building2 size={19} />
                <b>{ctx.hotel(filter || u.hotel)}</b>
                <ChevronDown size={16} />
              </button>
              {dropdown && (
                <>
                  <button
                    className="dismiss"
                    aria-label="Close properties"
                    onClick={() => setDrop(false)}
                  />
                  <div className="dropdown">
                    {(u.access === "Owner"
                      ? [{ id: "", name: "All properties" }, ...all.hotels]
                      : all.hotels
                    ).map((h) => (
                      <button key={h.id} onClick={() => scope(h.id)}>
                        {h.id ? <Photo h={h} /> : <Hotel size={17} />}
                        {h.name}
                        {(filter || u.hotel) === h.id && <Check size={17} />}
                      </button>
                    ))}
                    {u.access === "Owner" && (
                      <button onClick={() => open("hotel")}>
                        <Plus size={17} />
                        Add property
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
            <div className="tools">
              <button className="search" aria-label="Search workspace" onClick={() => open("search")}>
                <Search size={17} />
                <span>Search workspace</span>
                <kbd>⌘ K</kbd>
              </button>
              {!isDemo && (
                <button
                  className="icon"
                  aria-label="Refresh workspace"
                  disabled={busy}
                  onClick={() => connect({ type: "read", refresh: true })}
                >
                  <RefreshCw size={18} />
                </button>
              )}
              <button
                className="icon bell"
                aria-label="Notifications"
                onClick={() => open("notifications")}
              >
                <Bell size={21} />
                {items.length > 0 && <i />}
              </button>
              <span className="divider" />
              <button
                className="mode"
                aria-label={isDemo ? "Demo mode" : "Hotel workspace"}
                onClick={() => open("account")}
              >
                {isDemo ? <i /> : <BriefcaseBusiness size={17} />}
                <span>{isDemo ? "Demo mode" : "Hotel workspace"}</span>
                <ChevronDown size={15} className="desk" />
                <span className="mobile">
                  <Avatar p={u} size={32} />
                </span>
              </button>
            </div>
          </header>
          <main
            className={page === "Overview" ? "overview-main" : undefined}
            key={page + filter + tab + u.id}
          >
            {page === "Overview" ? <Overview /> : <Pages />}
          </main>
        </div>
        {pop ? (
          <Dialogs key={JSON.stringify(pop)} />
        ) : (
          (notice || err) && (
            <div role="status" className={"toast " + (err ? "bad" : "")}>
              {err || notice}
              {err && (
                <button className="icon" aria-label="Dismiss" onClick={close}>
                  <X size={19} />
                </button>
              )}
            </div>
          )
        )}
      </div>
    </Context.Provider>
  )
}
