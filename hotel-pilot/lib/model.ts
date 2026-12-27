import { cases, roles, type Role, type Scenario } from "./cases"
export type Access = "Owner" | "Manager" | "Supervisor" | "Employee"
export type Hotel = { id: string; name: string; city: string; photo?: number }
export type Person = {
  id: string
  name: string
  access: Access
  dept: Role
  hotel: string
  avatar?: number
  account?: string
  invite?: string
  expires?: number
  active?: boolean
  archived?: boolean
  joined?: number
}
export type Policy = {
  id: string
  hotel: string
  title: string
  text: string
  version: number
  by: string
  at: number
  status: "Draft" | "Approved" | "Archived"
  audience: Role | "All"
  origin?: string
}
export type Ticket = {
  id: string
  hotel: string
  title: string
  text: string
  by: string
  at: number
  type: string
  urgent: boolean
  owner?: string
  reply?: string
  resolved?: number
  responder?: string
}
export type Lesson = Scenario & { hotel: string }
export type Assignment = {
  id: string
  hotel: string
  member: string
  lesson: string
  due: number
  assigned: number
  scores: number[]
  passed?: number
  signed?: number
  coach?: string
  observation?: string
  reviewed?: number
  followup?: string
  retired?: boolean
  missed?: number[]
  draft?: number[]
  workflows?: { score: number; at: number }[]
}
export type Shift = {
  id: string
  hotel: string
  member: string
  start: number
  end?: number
  items: { task: string; done: boolean }[]
  notes: string
  handover?: string
}
export type Entry = { at: number; by: string; hotel: string; text: string }
export type Ask = {
  id: string
  at: number
  by: string
  hotel: string
  question: string
  answer: string
  source?: string
  section?: number
  intent: string
  rating?: string
  provider?: string
  lesson?: string
  member?: string
}
export type Measure = {
  hotel: string
  at: number
  group: string
  minutes: number
  assists: number
  correct: boolean
}
export type State = {
  hotels: Hotel[]
  people: Person[]
  policies: Policy[]
  tickets: Ticket[]
  lessons: Lesson[]
  assignments: Assignment[]
  shifts: Shift[]
  audit: Entry[]
  queries: Ask[]
  measures: Measure[]
  popular?: { hotel: string; source: string; count: number }[]
}
export type Action = { type: string; [key: string]: unknown }
export const DAY = 86400000
export const id = () => crypto.randomUUID()
export const categories = [
  "Guest concern",
  "Maintenance",
  "Policy question",
  "Shift support",
  "Safety concern",
  "Manager assistance",
]
export const canManage = (u: Person) => u.access === "Owner" || u.access === "Manager"
export const canLead = (u: Person) => u.access !== "Employee"
export const sameProperty = (u: Person, hotel: string) => u.access === "Owner" || u.hotel === hotel
export function clean(x: unknown, max = 100, optional = false) {
  if (typeof x !== "string" || (!optional && !x.trim()) || x.trim().length > max)
    throw Error("Check the required fields. Maximum length is " + max + " characters.")
  return x.trim()
}
export function start(owner: string, name: string, property: string, city: string): State {
  return {
    hotels: [{ id: id(), name: clean(property, 60), city: clean(city, 60) }],
    people: [
      {
        id: id(),
        name: clean(name, 55),
        access: "Owner",
        dept: "Management",
        hotel: "",
        account: owner,
        joined: Date.now(),
      },
    ],
    policies: [],
    tickets: [],
    lessons: [],
    assignments: [],
    shifts: [],
    audit: [],
    queries: [],
    measures: [],
  }
}
export const lessonFor = (s: State, key: string) => [...cases, ...s.lessons].find((x) => x.id === key)!
export function taskList(dept: Role) {
  const tasks =
    dept === roles[0]
      ? [
          "Read the previous shift handover",
          "Check the desk supplies and equipment",
          "Review arrival requests with the shift lead",
          "Follow up on open guest concerns",
        ]
      : dept === roles[1]
        ? [
            "Review the housekeeping handover",
            "Confirm floor assignments with the lead",
            "Check linen and supply levels",
            "Record any maintenance concerns",
          ]
        : [
            "Read incoming shift notes",
            "Confirm department coverage",
            "Review escalations with the team",
            "Follow up on outstanding training",
          ]
  return tasks.map((task) => ({ task, done: false }))
}
export function getUser(s: State, uid: string) {
  const u = s.people.find((x) => !x.archived && x.account === uid && uid)
  if (!u) throw Error("This account has no access to this workspace.")
  return u
}
export const seePolicy = (p: Policy, u: Person) =>
  sameProperty(u, p.hotel) &&
  (canManage(u) || (p.status === "Approved" && (p.audience === "All" || p.audience === u.dept)))
export function visible(s: State, u: Person): State {
  const local = (e: { hotel: string }) => sameProperty(u, e.hotel)
  const manages = canManage(u),
    lead = canLead(u)
  const dept = (member: string) => s.people.find((p) => p.id === member)?.dept === u.dept
  const mine = (e: { member: string; hotel: string }) =>
    local(e) && (manages || e.member === u.id || (lead && dept(e.member)))
  const people = s.people.filter(
    (p) => !p.archived && (p.id === u.id || (local(p) && (manages || (lead && p.dept === u.dept)))),
  )
  const totals = new Map<string, { hotel: string; source: string; count: number }>()
  if (manages)
    for (const q of s.queries) {
      if (
        local(q) &&
        q.source &&
        q.at >= Date.now() - 7 * DAY &&
        s.policies.some((p) => p.id === q.source && p.status === "Approved")
      ) {
        const m = totals.get(q.source) || { source: q.source, hotel: q.hotel, count: 0 }
        m.count++
        totals.set(q.source, m)
      }
    }
  return {
    popular: Array.from(totals.values()),
    hotels: s.hotels.filter((h) => sameProperty(u, h.id)),
    people: people.map(({ account, invite, expires, ...p }) => ({ ...p, active: !!account })),
    policies: s.policies.filter((p) => seePolicy(p, u)),
    tickets: s.tickets.filter((t) => local(t) && (manages || t.by === u.id || (lead && dept(t.by)))),
    lessons: s.lessons.filter((l) => local(l) && (manages || l.role === u.dept)),
    assignments: s.assignments.filter((a) => mine(a) && !a.retired),
    shifts: s.shifts
      .filter((sh) => mine(sh) || (local(sh) && sh.end && dept(sh.member)))
      .map((sh) => (mine(sh) ? sh : { ...sh, notes: "", items: [] })),
    audit: manages ? s.audit.filter(local) : [],
    queries: s.queries
      .filter((t) => local(t) && t.by === u.id)
      .map((t) =>
        t.source &&
        !s.policies.some((p) => p.id === t.source && p.status === "Approved" && seePolicy(p, u))
          ? { ...t, answer: "This version has been withdrawn. Ask again for the latest procedure." }
          : t,
      ),
    measures: manages ? s.measures.filter(local) : [],
  }
}
export function accept(s: State, token: string, uid: string) {
  const u = s.people.find((x) => x.invite === token && !x.account && !x.archived)
  if (
    !u ||
    !u.expires ||
    u.expires <= Date.now() ||
    !token ||
    s.people.some((x) => x.account === uid && !x.archived)
  )
    throw Error("This invitation is invalid, expired or already used.")
  u.account = uid
  delete u.expires
  delete u.invite
  u.joined = Date.now()
  s.audit.unshift({ text: "Accepted an invitation", hotel: u.hotel, by: u.id, at: Date.now() })
}
export const policyState = (s: State, u: Person, h: string) =>
  s.policies.filter((p) => p.hotel === h && seePolicy(p, u) && p.status === "Approved")
export const getOpen = (s: State, h: string) =>
  s.tickets.filter((t) => !t.resolved && (!h || h === t.hotel))
export function scopeState(s: State, h: string): State {
  if (!h) return s
  const scoped = (a: { hotel: string }) => a.hotel === h
  return {
    popular: s.popular?.filter(scoped),
    hotels: s.hotels.filter((x) => x.id === h),
    people: s.people.filter((x) => scoped(x) || x.access === "Owner"),
    policies: s.policies.filter(scoped),
    tickets: s.tickets.filter(scoped),
    lessons: s.lessons.filter(scoped),
    shifts: s.shifts.filter(scoped),
    assignments: s.assignments.filter(scoped),
    queries: s.queries.filter(scoped),
    measures: s.measures.filter(scoped),
    audit: s.audit.filter(scoped),
  }
}
export function stats(s: State) {
  const open = getOpen(s, ""),
    on = s.shifts.filter((x) => !x.end),
    pending = s.assignments.filter((x) => !x.passed),
    late = pending.filter((x) => x.due < Date.now()),
    drafts = s.policies.filter((x) => x.status === "Draft"),
    review = s.assignments.filter(
      (x) =>
        x.passed && !x.retired && (!x.signed || (!x.reviewed && x.signed + 7 * DAY <= Date.now())),
    ),
    finished = s.assignments.length - pending.length
  return {
    open,
    on,
    pending,
    late,
    drafts,
    review,
    finished,
    rate: s.assignments.length ? Math.round((100 * finished) / s.assignments.length) : null,
  }
}
export function handoverText(s: State, shift: Shift) {
  const undone = shift.items.filter((t) => !t.done).map((t) => t.task)
  const issues = getOpen(s, shift.hotel).filter((x) => x.by === shift.member)
  return [
    shift.notes,
    undone.length ? "Still to do · " + undone.join(" · ") : "All checklist tasks complete.",
    issues.length ? "Open reports · " + issues.map((x) => x.title).join(" · ") : "",
  ]
    .filter(Boolean)
    .join("\n")
}
export const count = (n: number, t: string, plural = t + "s") => n + " " + (n === 1 ? t : plural)
export function recommendations(s: State) {
  const m = stats(s),
    results: { title: string; description: string; page: string; hotel?: string; source?: string }[] =
      []
  const popular = [...(s.popular || [])].sort((a, b) => b.count - a.count)[0]
  const urgent = m.open.filter((x) => x.urgent).length
  if (urgent)
    results.push({
      title: "Follow up on urgent reports",
      description:
        count(urgent, "urgent report needs", "urgent reports need") +
        " a response. Confirm who will handle it.",
      page: "Inbox",
    })
  if (popular && popular.count >= 3)
    results.push({
      title: "Plan a refresher",
      description:
        "“" +
        s.policies.find((x) => x.id === popular.source)?.title +
        "” came up " +
        popular.count +
        " times in staff questions this week. Turn it into a practice exercise.",
      page: "Knowledge base",
      hotel: popular.hotel,
      source: popular.source,
    })
  if (m.late.length)
    results.push({
      title: "Check in with learners",
      description:
        count(m.late.length, "assignment is", "assignments are") +
        " overdue. Set aside time to practice on the next shift.",
      page: "Training",
    })
  const stalled = m.on.filter((x) => Date.now() - x.start > 12 * 3600000)
  if (stalled.length)
    results.push({
      title: "Check for a missing handover",
      description: count(stalled.length, "shift has", "shifts have") + " been open for over 12 hours.",
      page: "Shifts",
    })
  if (m.drafts.length)
    results.push({
      title: "Review unpublished procedures",
      description:
        count(m.drafts.length, "policy draft is", "policy drafts are") +
        " waiting for approval. Staff cannot see drafts.",
      page: "Approvals",
    })
  if (!s.policies.some((p) => p.status === "Approved"))
    results.push({
      title: "Add a property policy",
      description: "There are no approved procedures to search yet.",
      page: "Knowledge base",
    })
  return results
}
