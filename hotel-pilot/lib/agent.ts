import {
  type Ask,
  type State,
  type Person,
  scopeState,
  stats,
  count,
  id,
  lessonFor,
  policyState,
  canManage,
  canLead,
  recommendations,
} from "./model"
import { cases } from "./cases"
import { lookup, rankTitle, type Choose } from "./retrieval"
export { lookup, sections, type Choose } from "./retrieval"
export async function answer(
  s: State,
  u: Person,
  hotel: string,
  q: string,
  choose?: Choose,
): Promise<Ask> {
  const view = scopeState(s, hotel),
    m = stats(view),
    what = q.toLowerCase()
  const hotelName = view.hotels[0].name
  const item: Ask = {
    id: id(),
    by: u.id,
    at: Date.now(),
    hotel,
    question: q,
    answer: "",
    intent: "unknown",
  }
  const reply = (intent: string, answer: string) => ({ ...item, intent, answer })
  if (/^(hi|hello|hey|howdy|good morning|good afternoon|good evening)( there)?[\s!.,?]*$/i.test(q.trim()))
    return reply("greeting", "Hi! I can look up " + hotelName + "’s approved procedures, shift handovers, and training records. What would you like to check?")
  if (
    /\b(briefing|overview|prioriti\w*|summary|attention|focus|first today|what should i do next|start my day|start my shift)\b/.test(
      what,
    )
  ) {
    const high = m.open.filter((x) => x.urgent),
      recs = recommendations(view)
    return reply(
      "brief",
      hotelName +
        " · " +
        m.on.length +
        " on shift, " +
        count(m.open.length, "open report") +
        " and " +
        count(m.pending.length, "training assignment") +
        " left.\n" +
        (high.length ? "Start with “" + high[0].title + "”.\n" : "") +
        (canManage(u)
          ? recs.map((x) => x.description).join("\n")
          : m.pending
              .filter((a) => a.member === u.id)
              .map((a) => "Practice “" + lessonFor(view, a.lesson).title + "”.")
              .join("\n")),
    )
  }
  if (/\b(handover|handoff|hand.over|previous shift|last shift)\b/.test(what)) {
    const last = view.shifts.filter((x) => x.end).sort((a, b) => b.end! - a.end!)
    return reply(
      "shift",
      last.length
        ? last
            .slice(0, 3)
            .map(
              (x) =>
                (view.people.find((p) => p.id === x.member)?.name || "Previous shift") +
                " · " +
                x.handover,
            )
            .join("\n\n")
        : "No handovers have been shared at " + hotelName + " yet.",
    )
  }
  if (canLead(u) && /\b(train|assign|coach|onboard|give|teach)\b/.test(what)) {
    const people = view.people.filter(
      (p) =>
        p.hotel === hotel &&
        p.id !== u.id &&
        p.name
          .toLowerCase()
          .split(" ")
          .some((w) => w.length > 1 && what.split(/[^a-z0-9]+/).includes(w)),
    )
    const matches = people.filter((p) => what.includes(p.name.toLowerCase()))
    const candidates = matches.length ? matches : people
    if (candidates.length > 1)
      return reply(
        "team",
        "I found more than one matching team member. Select the right person in Team before assigning training.",
      )
    if (candidates.length === 1) {
      const p = candidates[0],
        history = view.assignments.filter((a) => a.member === p.id)
      const choices = [...view.lessons, ...cases]
        .filter((l) => l.role === p.dept)
        .map((l) => ({
          l,
          n: rankTitle(what, l.title),
          a: history.find((a) => a.lesson === l.id && !a.passed),
        }))
        .sort((a, b) => b.n - a.n)
      const explicit = choices[0]?.n ? choices[0] : null
      const next =
        explicit ||
        choices.find((c) => c.a && c.a.scores.length) ||
        choices.find((c) => c.a) ||
        choices.find((c) => !history.some((a) => a.lesson === c.l.id)) ||
        choices[0]
      if (next) {
        const { l, a } = next
        if (a)
          return {
            ...reply(
              "existing",
              p.name +
                " already has “" +
                l.title +
                "” on their list. " +
                (a.missed?.length ? "Coach this decision next. " + l.steps[a.missed[0]].tip : l.watch),
            ),
            lesson: a.id,
            member: p.id,
          }
        return {
          ...reply(
            "assign",
            "I’d give " +
              p.name +
              " “" +
              l.title +
              "” for " +
              p.dept.toLowerCase() +
              " practice. " +
              l.watch +
              " Review the due date before assigning it.",
          ),
          lesson: l.id,
          member: p.id,
        }
      }
    }
  }
  if (
    /^(make|generate|create|write|draft|prepare|build|turn|teach).{0,45}(lesson|quiz|training|scenario|exercise)/.test(
      what,
    ) &&
    canManage(u)
  ) {
    const found = lookup(
      policyState(view, u, hotel),
      q.replace(
        /^(make|generate|create|write|draft|prepare|build|turn|teach).*?(lesson|quiz|training|scenario|exercise)( about| for| on)?/i,
        "",
      ),
    )[0]
    if (found)
      return {
        ...reply(
          "lesson",
          "Use this passage from “" +
            found.title +
            "” as the model answer. Review the question and the other choices before publishing.\n\n" +
            found.text,
        ),
        source: found.source,
        section: found.section,
      }
  }
  if (
    /^(please )?(add|create|make|assign|remind|schedule).*?(task|checklist|remind|to |for )/.test(what)
  )
    return reply("task", "Review the task and choose an active shift before adding it to a checklist.")
  if (
    /\b(open issues|open reports|escalations|urgent|unresolved|tickets|inbox|open concerns|waiting on)\b/.test(
      what,
    )
  )
    return reply(
      "inbox",
      m.open.length
        ? m.open
            .map(
              (x) =>
                (x.urgent ? "Urgent · " : "") +
                x.title +
                (x.owner ? " · In progress" : " · Unassigned"),
            )
            .join("\n")
        : "There are no open reports in your view at " + hotelName + ".",
    )
  if (/\b(on shift|working|on duty|coverage|staffing|on the clock)\b/.test(what))
    return reply(
      "shift",
      m.on.length
        ? m.on
            .map((x) => {
              const p = view.people.find((a) => a.id === x.member)
              return (
                p?.name +
                " · " +
                p?.dept +
                " · " +
                x.items.filter((t) => t.done).length +
                "/" +
                x.items.length +
                " tasks"
              )
            })
            .join("\n")
        : "No active shifts in your view at " + hotelName + ".",
    )
  if (/\b(training|overdue|lessons|practice|progress|coaching|onboarding)\b/.test(what))
    return reply(
      "training",
      m.finished +
        " of " +
        view.assignments.length +
        " exercises passed. " +
        m.late.length +
        " overdue.\n" +
        m.pending
          .slice(0, 7)
          .map(
            (a) =>
              view.people.find((p) => p.id === a.member)?.name + " · " + lessonFor(s, a.lesson)?.title,
          )
          .join("\n"),
    )
  if (canManage(u) && /\b(approvals|sign.off|pending reviews)\b/.test(what))
    return reply(
      "approval",
      count(m.review.length, "observation") +
        " and " +
        count(m.drafts.length, "policy draft") +
        " waiting at " +
        hotelName +
        ".",
    )
  if (
    /\b(report|broken|escalate|not cooling|leaking|urgent help|is stuck|is missing|not working)\b/.test(
      what,
    ) &&
    !/how|policy|procedure/.test(what)
  )
    return reply(
      "report",
      "I can pass this to the duty manager at " +
        hotelName +
        ". Review the details and urgency before sending.",
    )
  const searchQuestion = q.replace(/^(hi|hello|hey|howdy|good morning|good afternoon|good evening)[,!.\s]+/i, "").trim() || q
  const hits = lookup(policyState(view, u, hotel), searchQuestion)
  let pick = 0
  if (choose && hits.length) {
    try {
      const idx = await choose(searchQuestion, hits)
      if (idx !== null && Number.isInteger(idx) && idx >= -1 && idx < hits.length) {
        pick = idx
        item.provider = "Claude"
      }
    } catch {
      /* keyword ranking remains available offline */
    }
  }
  const match = hits[pick]
  if (match) return { ...reply("policy", match.text), source: match.source, section: match.section }
  return reply(
    "unknown",
    "I couldn’t verify that in the approved procedures for " +
      hotelName +
      ". Ask the duty manager before making a commitment.",
  )
}
