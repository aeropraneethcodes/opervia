import { cases, roles, type Scenario } from "./cases"
import {
  type Action,
  type State,
  type Person,
  type Assignment,
  type Policy,
  type Access,
  canLead,
  canManage,
  visible,
  clean,
  accept,
  taskList,
  id,
  DAY,
  lessonFor,
  categories,
} from "./model"
import { answer, type Choose } from "./agent"
import { workflowScore } from "./workflows"
export type Info = { invite?: string; name?: string; id?: string; score?: number; count?: number }
function ensure(ok: unknown, msg = "You don’t have access to that action."): asserts ok {
  if (!ok) throw Error(msg)
}
function one<T extends string>(value: unknown, list: readonly T[]): T {
  ensure(list.includes(value as T), "Select an available option.")
  return value as T
}
export async function apply(s: State, u: Person, a: Action, choose?: Choose): Promise<Info> {
  const now = Date.now(),
    manage = canManage(u),
    lead = canLead(u),
    owner = u.access === "Owner",
    info: Info = {}
  const h = String(a.hotel || u.hotel || "")
  const read = (k: string, n = 100, optional = false) => clean(a[k] ?? "", n, optional)
  const v = visible(s, u)
  function log(text: string, hotel = h) {
    s.audit.unshift({ text, hotel, by: u.id, at: now })
    s.audit.length = Math.min(s.audit.length, 400)
  }
  function need<T extends { id: string; hotel: string }>(xs: T[], key: unknown = a.id) {
    const x = xs.find((x) => x.id === key && x.hotel === h)
    ensure(x, "That entry is unavailable. Refresh and try again.")
    return x
  }
  function assign(member: Person, l: Scenario, days: number) {
    ensure(member.dept === l.role && member.hotel === h && !member.archived)
    if (
      s.assignments.some((x) => !x.retired && x.member === member.id && x.lesson === l.id && !x.passed)
    )
      return 0
    const record: Assignment = {
      id: id(),
      hotel: h,
      member: member.id,
      lesson: l.id,
      assigned: now,
      due: now + days * DAY,
      scores: [],
    }
    s.assignments.unshift(record)
    return 1
  }
  if (a.type === "hotel") {
    ensure(owner)
    const name = read("name", 60),
      city = read("city", 60)
    if (a.id) {
      const hotel = s.hotels.find((x) => x.id === a.id)
      ensure(hotel)
      Object.assign(hotel, { name, city })
      log("Updated " + name, hotel.id)
    } else {
      const hotel = { id: id(), name, city }
      s.hotels.push(hotel)
      info.id = hotel.id
      log("Added " + name, hotel.id)
    }
    return info
  }
  ensure(
    v.hotels.some((x) => x.id === h),
    "Choose a property you can access.",
  )
  switch (a.type) {
    case "invite":
    case "reissue": {
      ensure(manage)
      const token = id().replaceAll("-", "")
      let p: Person
      if (a.type === "invite") {
        const access: Access = one(
          a.access,
          owner
            ? (["Employee", "Supervisor", "Manager"] as const)
            : (["Employee", "Supervisor"] as const),
        )
        p = { id: id(), hotel: h, name: read("name", 55), access, dept: one(a.dept, roles) }
        s.people.push(p)
        const path = cases.filter((l) => l.role === p.dept).slice(0, a.path === "short" ? 2 : 4)
        for (const l of path) assign(p, l, 7)
      } else {
        p = need(s.people)
        ensure(!p.archived && !p.account && p.access !== "Owner" && (owner || p.access !== "Manager"))
      }
      p.invite = token
      p.expires = now + 7 * DAY
      if (a.simulate === true && u.account === u.id) {
        accept(s, token, p.id)
      } else {
        info.invite = token
      }
      info.name = p.name
      info.id = p.id
      log("Invited " + p.name)
      break
    }
    case "archive": {
      const p = need(s.people)
      ensure(
        manage &&
          !p.archived &&
          p.id !== u.id &&
          p.access !== "Owner" &&
          (owner || p.access !== "Manager"),
      )
      ensure(!s.shifts.some((x) => !x.end && x.member === p.id), "End this person’s open shift first.")
      p.archived = true
      delete p.account
      delete p.invite
      s.assignments.filter((x) => x.member === p.id).forEach((x) => (x.retired = true))
      s.tickets.filter((x) => !x.resolved && x.owner === p.id).forEach((x) => delete x.owner)
      log("Removed " + p.name + " from the team")
      break
    }
    case "profile": {
      u.name = read("name", 55)
      log("Updated their display name")
      break
    }
    case "report": {
      const t = {
        id: id(),
        hotel: h,
        title: read("title", 90),
        type: one(a.category, categories),
        text: read("text", 1600),
        by: u.id,
        at: now,
        urgent: a.urgent === true,
      }
      s.tickets.unshift(t)
      info.id = t.id
      log("Reported " + t.title)
      break
    }
    case "claim":
    case "resolve": {
      ensure(lead)
      need(v.tickets)
      const t = need(s.tickets)
      ensure(!t.resolved, "This issue has already been resolved.")
      if (a.type === "claim") {
        t.owner = u.id
        log("Took responsibility for " + t.title)
      } else {
        t.reply = read("reply", 1200)
        t.responder = u.id
        t.resolved = now
        log("Resolved " + t.title)
      }
      break
    }
    case "draft": {
      ensure(manage)
      const title = read("title", 100),
        text = read("text", 40000),
        audience = one(a.audience, ["All", ...roles] as const)
      const versions = s.policies.filter(
        (x) => x.hotel === h && x.title.toLowerCase() === title.toLowerCase(),
      )
      const target = a.id ? need(s.policies) : undefined
      ensure(!target || target.status === "Draft", "Start a new version to update this procedure.")
      ensure(
        !versions.some((p) => p.status === "Draft" && p.id !== a.id),
        "A draft with this name already exists. Edit it in Approvals.",
      )
      const p: Policy = {
        id: target?.id || id(),
        hotel: h,
        title,
        text,
        audience,
        version: 1 + Math.max(0, ...versions.filter((p) => p.id !== a.id).map((p) => p.version)),
        by: u.id,
        at: now,
        status: "Draft",
        origin: read("origin", 150, true),
      }
      if (target) Object.assign(target, p)
      else s.policies.unshift(p)
      info.id = p.id
      log("Drafted " + title)
      break
    }
    case "approve":
    case "retire": {
      ensure(manage)
      const p = need(s.policies)
      if (a.type === "approve") {
        ensure(p.status === "Draft", "Only drafts can be published.")
        s.policies
          .filter(
            (x) =>
              x.hotel === h &&
              x.title.toLowerCase() === p.title.toLowerCase() &&
              x.status === "Approved",
          )
          .forEach((x) => (x.status = "Archived"))
        p.status = "Approved"
        log("Approved " + p.title + " v" + p.version)
      } else {
        p.status = "Archived"
        log("Withdrew " + p.title)
      }
      break
    }
    case "exercise": {
      ensure(manage)
      const role = one(a.dept, roles)
      const choices = [read("correct", 1500), read("other", 320), read("third", 320)]
      ensure(new Set(choices.map((x) => x.toLowerCase())).size === 3, "Use three different answers.")
      const at = crypto.getRandomValues(new Uint8Array(1))[0] % 3
      choices.splice(at, 0, choices.shift()!)
      const l = {
        id: id(),
        hotel: h,
        role,
        title: read("title", 95),
        intro: read("intro", 1600),
        watch: read("watch", 420),
        custom: true,
        steps: [
          {
            q: "What would you do next?",
            answer: at,
            choices,
            why: read("why", 1500),
            tip: "Think about which details to verify and who can approve the next step.",
          },
        ],
      }
      s.lessons.unshift(l)
      info.id = l.id
      log("Published exercise " + l.title)
      if (a.assign === true) {
        info.count = 0
        for (const p of v.people.filter((p) => p.dept === role && p.hotel === h))
          info.count += assign(p, l, 7)
      }
      break
    }
    case "assign": {
      ensure(lead)
      const l = lessonFor(v, read("lesson"))
      ensure(l && (!("hotel" in l) || l.hotel === h))
      const days = Number(a.days)
      ensure(
        Number.isInteger(days) && days > 0 && days <= 90,
        "Choose a due date between 1 and 90 days away.",
      )
      const team = v.people.filter(
        (p) => p.hotel === h && p.dept === l.role && (p.id === a.member || a.member === "all"),
      )
      ensure(team.length, "Add someone from this department first.")
      info.count = 0
      for (const person of team) info.count += assign(person, l, days)
      ensure(info.count, "This exercise is already assigned.")
      log("Assigned " + l.title + " to " + info.count)
      break
    }
    case "practiceDraft":
    case "workflow": {
      const t = need(s.assignments)
      ensure(!t.retired && !t.passed && t.member === u.id)
      const l = lessonFor(s, t.lesson)
      if (a.type === "practiceDraft") {
        const answers = a.answers
        ensure(
          Array.isArray(answers) &&
            answers.length < l.steps.length &&
            answers.every((v, i) => Number.isInteger(v) && v >= 0 && v < l.steps[i].choices.length),
          "Check the saved responses.",
        )
        t.draft = answers as number[]
      } else {
        ensure(!l.custom, "This exercise has no workflow practice.")
        info.score = workflowScore(l.id, a.order)
        t.workflows = [...(t.workflows || []), { score: info.score, at: now }].slice(-20)
      }
      break
    }
    case "attempt": {
      const t = need(s.assignments)
      ensure(!t.retired && !t.passed && t.member === u.id)
      const l = lessonFor(s, t.lesson),
        results = a.answers
      ensure(
        Array.isArray(results) &&
          l.steps.length === results.length &&
          results.every((v, i) => Number.isInteger(v) && v >= 0 && v < l.steps[i].choices.length),
        "Finish all the questions.",
      )
      info.score = Math.round(
        (100 * l.steps.filter((step, i) => step.answer === results[i]).length) / l.steps.length,
      )
      t.missed = l.steps.flatMap((step, i) => (step.answer === results[i] ? [] : [i]))
      delete t.draft
      t.scores.push(info.score)
      if (info.score === 100) t.passed = now
      log("Practiced " + l.title + " · " + info.score + "%")
      break
    }
    case "observe": {
      ensure(lead)
      need(v.assignments)
      const t = need(s.assignments)
      ensure(
        t.passed && !t.retired && t.member !== u.id && !t.reviewed,
        "A different lead must review a completed exercise.",
      )
      if (!t.signed) {
        t.signed = now
        t.coach = u.id
        t.observation = read("text", 800)
      } else {
        ensure(now >= t.signed + 7 * DAY, "This check-in is not due yet.")
        t.reviewed = now
        t.followup = read("text", 800)
      }
      log("Recorded observation for " + lessonFor(s, t.lesson).title)
      break
    }
    case "start": {
      ensure(!s.shifts.some((x) => x.member === u.id && !x.end), "You have an open shift already.")
      const sh = { id: id(), member: u.id, hotel: h, items: taskList(u.dept), notes: "", start: now }
      s.shifts.unshift(sh)
      info.id = sh.id
      log("Started a shift")
      break
    }
    case "toggle":
    case "task":
    case "note":
    case "end":
    case "edit": {
      need(v.shifts)
      const sh = need(s.shifts)
      ensure(u.id === sh.member || (lead && ["end", "task"].includes(a.type)))
      if (a.type === "edit") {
        ensure(sh.end)
        sh.handover = read("text", 3500)
        log("Edited a handover")
        break
      }
      ensure(!sh.end, "This shift already ended.")
      if (a.type === "task") {
        ensure(sh.items.length < 24, "Finish this checklist before adding more.")
        sh.items.push({ task: read("text", 145), done: false })
        log("Added a shift task")
      }
      if (a.type === "toggle") {
        const i = Number(a.index)
        ensure(Number.isInteger(i) && sh.items[i])
        sh.items[i].done = !sh.items[i].done
      }
      if (a.type === "note") sh.notes = read("text", 1200, true)
      if (a.type === "end") {
        sh.handover = read("text", 3500)
        sh.end = now
        log("Shared a handover")
      }
      break
    }
    case "ask": {
      const result = await answer(v, u, h, read("question", 640), choose)
      s.queries.unshift(result)
      s.queries = s.queries.slice(0, 400)
      info.id = result.id
      break
    }
    case "clear": {
      s.queries = s.queries.filter((x) => x.by !== u.id || x.hotel !== h)
      break
    }
    case "rate": {
      const t = need(s.queries)
      ensure(t.by === u.id)
      t.rating = one(a.rating, ["Helpful", "Missed"])
      break
    }
    case "feedback": {
      const rating = Number(a.rating)
      ensure(Number.isInteger(rating) && rating >= 1 && rating <= 5, "Choose a rating from 1 to 5.")
      info.score = rating
      break
    }
    case "measure": {
      ensure(manage)
      const minutes = Number(a.minutes),
        assists = Number(a.assists)
      ensure(
        Number.isInteger(minutes) &&
          minutes > 0 &&
          minutes <= 1440 &&
          Number.isInteger(assists) &&
          assists >= 0 &&
          assists < 1000,
        "Check the time and number of interventions.",
      )
      s.measures.unshift({
        hotel: h,
        at: now,
        group: one(a.group, ["Baseline", "Opervia"]),
        minutes,
        assists,
        correct: a.correct === true,
      })
      log("Logged a pilot observation")
      break
    }
    default:
      throw Error("Unknown action.")
  }
  return info
}
