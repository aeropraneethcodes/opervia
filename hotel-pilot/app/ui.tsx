"use client"
import { createContext, useContext, useRef, useEffect, type ReactNode } from "react"
import {
  Building2,
  X,
  Check,
  Clock,
  FileText,
  GraduationCap,
  Wrench,
  MessageCircleQuestion,
  ClipboardCheck,
  CircleAlert,
  Inbox,
} from "lucide-react"
import {
  type Person,
  type State,
  type Hotel,
  type Action,
  type Ticket,
  type Assignment,
  stats,
  lessonFor,
  canLead,
  DAY,
} from "@/lib/model"
import type { Info } from "@/lib/actions"
export type Modal = { kind: string; id?: string; hotel?: string; text?: string; extra?: string }
export type Ctx = {
  s: State
  all: State
  u: Person
  manage: boolean
  lead: boolean
  filter: string
  home: string
  page: string
  tab: string
  now: number
  isDemo: boolean
  enhanced: boolean
  busy: boolean
  pop: Modal | null
  notice: string
  err: string
  open: (kind: string, id?: string, hotel?: string, text?: string, extra?: string) => void
  close: () => void
  go: (page: string, tab?: string) => void
  scope: (hotel: string) => void
  toast: (msg: string) => void
  fail: (msg: string) => void
  send: (a: Action, msg?: string, keep?: boolean) => Promise<Info | null>
  switchUser: (id: string, reset?: boolean) => void
  connect: (a?: Action) => Promise<void>
  hotel: (id: string) => string
  person: (id?: string) => Person | undefined
}
export const Context = createContext<Ctx>(null!)
export const useApp = () => useContext(Context)
export const today = (
  n: number,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) => new Date(n).toLocaleDateString("en-US", { timeZone: "America/New_York", ...options })
export const time = (n: number) =>
  new Date(n).toLocaleTimeString("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  })
export function relative(n: number, now: number) {
  const d = Math.floor((now - n) / 60000)
  return d < 1
    ? "Just now"
    : d < 60
      ? d + "m ago"
      : d < 1440
        ? Math.floor(d / 60) + "h ago"
        : d < 2880
          ? "Yesterday"
          : today(n)
}
export function Mark() {
  return (
    <svg aria-hidden viewBox="0 0 96 104" width="37" height="37" fill="currentColor">
      <path d="M8 100V45C8 21 26 4 48 4S88 21 88 45V100H68C80 90 83 77 75 66C69 56 55 49 43 42C33 36 32 28 40 22C50 14 68 20 74 38L77 38C73 17 61 11 47 12C29 13 18 26 20 42C22 56 36 63 50 71C61 78 65 84 61 91C56 100 39 97 30 88C25 83 22 77 20 70H17V100Z" />
    </svg>
  )
}
export function Sun({ size = 19 }: { size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M12 2v6.5" transform={"rotate(" + i * 30 + " 12 12)"} />
      ))}
    </svg>
  )
}
export function Avatar({ p, size = 38 }: { p?: Person; size?: number }) {
  return (
    <span
      className="avatar"
      aria-hidden
      style={{
        width: size,
        height: size,
        ...(p?.avatar != null
          ? {
              backgroundImage: "url(/team.webp)",
              backgroundPosition: (p.avatar % 3) * 50 + "% " + Math.floor(p.avatar / 3) * 50 + "%",
            }
          : {}),
      }}
    >
      {p?.avatar == null
        ? (p?.name || "Team member")
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")
        : ""}
    </span>
  )
}
export function Photo({ h }: { h: Hotel }) {
  const i = h.photo
  return (
    <span
      className="photo"
      style={
        i !== undefined
          ? {
              backgroundImage: "url(/hotels.webp)",
              backgroundPosition: (i % 2) * 100 + "% " + Math.floor(i / 2) * 100 + "%",
            }
          : {}
      }
    >
      {i === undefined && <Building2 />}
    </span>
  )
}
export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) {
  return <span className={"tag " + tone}>{children}</span>
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: string
  sub?: string
  children?: ReactNode
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  )
}
export function Panel({
  title,
  n,
  link,
  more,
  children,
  cls = "",
}: {
  title?: string
  n?: number
  link?: string
  more?: () => void
  children: ReactNode
  cls?: string
}) {
  return (
    <section className={"panel " + cls}>
      {title && (
        <div className="panelHead">
          <h2>
            {title}
            {n != null && <span className="count">{n}</span>}
          </h2>
          {more && (
            <button className="link" onClick={more}>
              {link || "View all"}
            </button>
          )}
        </div>
      )}
      {children}
    </section>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={28} />
      <div>{children}</div>
    </div>
  )
}
export function Tabs({
  list,
  active,
  set,
}: {
  list: string[]
  active: string
  set: (s: string) => void
}) {
  return (
    <div className="tabs">
      {list.map((t) => (
        <button key={t} aria-pressed={active === t} onClick={() => set(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
export function Field({
  label,
  name,
  value = "",
  max = 90,
  lines = 0,
  placeholder,
  optional = false,
  focus = false,
  type = "text",
  min,
  limit,
}: {
  label: string
  name: string
  value?: string | number
  max?: number
  lines?: number
  placeholder?: string
  optional?: boolean
  focus?: boolean
  type?: string
  min?: number
  limit?: number
}) {
  const props = {
    name,
    defaultValue: value,
    maxLength: max,
    required: !optional,
    placeholder,
    autoFocus: focus,
  }
  return (
    <label>
      {label}
      {lines ? (
        <textarea {...props} rows={lines} />
      ) : (
        <input {...props} type={type} min={min} max={limit} />
      )}
    </label>
  )
}
export function Select({
  label,
  name,
  list,
  value,
  change,
  required = true,
}: {
  label: string
  name: string
  list: (string | [string, string])[]
  value?: string
  change?: (v: string) => void
  required?: boolean
}) {
  return (
    <label>
      {label}
      <select
        name={name}
        defaultValue={value}
        required={required}
        onChange={(e) => change?.(e.target.value)}
      >
        {list.map((y) => {
          const [k, v] = typeof y === "string" ? [y, y] : y
          return (
            <option key={k} value={k}>
              {v}
            </option>
          )
        })}
      </select>
    </label>
  )
}
export function PropertyField({ h, change }: { h?: string; change?: (v: string) => void }) {
  const { all, home } = useApp()
  return (
    <Select
      name="hotel"
      label="Property"
      list={all.hotels.map((x) => [x.id, x.name])}
      value={h || home}
      change={change}
    />
  )
}
export function CheckField({
  name,
  children,
  required = false,
}: {
  name: string
  children: ReactNode
  required?: boolean
}) {
  return (
    <label className="check">
      <input type="checkbox" name={name} required={required} />
      <span>{children}</span>
    </label>
  )
}
export function Form({
  submit,
  children,
  onSave,
  disabled = false,
  danger = false,
}: {
  submit: string
  children: ReactNode
  onSave: (d: Record<string, string>) => unknown
  disabled?: boolean
  danger?: boolean
}) {
  const { busy } = useApp()
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>)
      }}
    >
      {children}
      <button
        className={"btn " + (danger ? "danger" : "primary")}
        type="submit"
        disabled={busy || disabled}
      >
        {busy ? "Saving…" : submit}
      </button>
    </form>
  )
}
export function ModalShell({ children, title }: { children: ReactNode; title: string }) {
  const { close, err, notice } = useApp(),
    r = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = r.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={r}
      aria-labelledby="modalTitle"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === r.current) close()
      }}
    >
      <div className="modalIn">
        <div className="modalHead">
          <h2 id="modalTitle">{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X size={21} />
          </button>
        </div>
        <div className="modalBody stack">{children}</div>
        {(err || notice) && (
          <div className={"msg " + (err ? "bad" : "")} role="status">
            {err || notice}
          </div>
        )}
      </div>
    </dialog>
  )
}
export type Item = {
  kind: string
  id: string
  hotel: string
  title: string
  sub: string
  tag: string
  tone: string
  at: number
  icon: typeof Clock
  order: number
}
export function ticketRow(s: State, t: Ticket): Item {
  const closed = !!t.resolved,
    asked = t.type === "Policy question"
  return {
    kind: "ticket",
    id: t.id,
    hotel: t.hotel,
    title: t.title,
    sub: s.people.find((p) => p.id === t.by)?.dept || t.type,
    tag: closed
      ? "Resolved"
      : t.owner
        ? "In progress"
        : t.urgent
          ? "Urgent"
          : asked
            ? "Question"
            : "Open",
    tone: closed ? "positive" : t.owner ? "amber" : t.urgent ? "rose" : "blue",
    at: t.resolved || t.at,
    icon: closed
      ? Check
      : t.type === "Maintenance"
        ? Wrench
        : asked
          ? MessageCircleQuestion
          : t.owner
            ? Clock
            : CircleAlert,
    order: t.urgent && !t.owner ? 0 : t.owner ? 3 : 1,
  }
}
export function attention(s: State, u: Person) {
  const m = stats(s),
    lead = canLead(u),
    items: Item[] = m.open.map((t) => ticketRow(s, t))
  for (const p of m.drafts)
    items.push({
      kind: "policy",
      id: p.id,
      hotel: p.hotel,
      title: p.title,
      sub: "Policy update",
      tag: "Approval",
      tone: "lilac",
      at: p.at,
      order: 2,
      icon: FileText,
    })
  for (const a of lead ? m.late : m.pending) {
    items.push({
      kind: "assignment",
      id: a.id,
      hotel: a.hotel,
      title: lessonFor(s, a.lesson).title,
      sub: s.people.find((p) => p.id === a.member)?.name || "Training",
      tag: a.due < Date.now() ? "Overdue" : "Practice",
      tone: "amber",
      at: a.assigned,
      order: 4,
      icon: GraduationCap,
    })
  }
  if (lead)
    for (const a of m.review.filter((a) => a.member !== u.id))
      items.push({
        kind: "assignment",
        id: a.id,
        hotel: a.hotel,
        title:
          (s.people.find((p) => p.id === a.member)?.name || "Team member") +
          " · " +
          lessonFor(s, a.lesson).title,
        sub: "Training",
        tag: a.signed ? "Follow-up" : "Sign-off",
        tone: "positive",
        icon: ClipboardCheck,
        order: 5,
        at: a.passed!,
      })
  return items.sort((a, b) => a.order - b.order || b.at - a.at)
}
export function ItemRows({
  items,
  empty = "You’re all caught up.",
}: {
  items: Item[]
  empty?: string
}) {
  const { hotel, open, now } = useApp()
  return !items.length ? (
    <Empty>{empty}</Empty>
  ) : (
    <div className="rows">
      {items.map((x) => (
        <button className="row issue" key={x.id} onClick={() => open(x.kind, x.id, x.hotel)}>
          <span className={"symbol " + x.tone}>
            <x.icon size={20} />
          </span>
          <span className="grow">
            <b>{x.title}</b>
            <small>
              {hotel(x.hotel)} · {x.sub}
            </small>
          </span>
          <Tag tone={x.tone}>{x.tag}</Tag>
          <small className="ago">{relative(x.at, now)}</small>
        </button>
      ))}
    </div>
  )
}
export function status(a: Assignment) {
  return a.reviewed
    ? "Reviewed"
    : a.signed
      ? a.signed + 7 * DAY <= Date.now()
        ? "Follow-up due"
        : "Signed off"
      : a.passed
        ? "Awaiting sign-off"
        : a.due < Date.now()
          ? "Overdue"
          : a.scores.length
            ? "Try again"
            : "Assigned"
}
