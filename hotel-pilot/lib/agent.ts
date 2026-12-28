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
import { guidedReply } from "./guide-intents"
import { lookup, rankTitle, sections, type Choose } from "./retrieval"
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
  const clean = q.trim().replace(/[’‘]/g, "'")
  const greeting = /^(?:hi|hello|hey|howdy|good (?:morning|afternoon|evening))(?:\s+there)?[\s!.,?]*$/i
  const social = clean.replace(/^(?:hi|hello|hey|good (?:morning|afternoon|evening))[\s!,.]+/i, "").trim()
  if (greeting.test(clean))
    return reply("greeting", "Hello! What can I help you with today? I can find approved procedures, check handovers or help with training at " + hotelName + ".")
  if (/^(?:how are you|how's it going|how are things|how do you do)[\s!?.]*$/i.test(social))
    return reply("greeting", "I'm here and ready to help. What's happening on your shift?")
  if (/^(?:thanks|thank you|thanks a lot|thank you so much|cheers)(?: so much)?[\s!.,]*$/i.test(clean))
    return reply("courtesy", "You're welcome. Let me know if you need a hand with anything else.")
  if (/^(?:bye|goodbye|see you|see you later|good night)[\s!.,]*$/i.test(clean))
    return reply("courtesy", "Take care. You can come back here whenever you need help with a shift.")
  if (/^(?:help|what can you do|how can you help(?: me)?|what do you do|what can i ask(?: you)?)[\s!?.]*$/i.test(social || clean))
    return reply("help", "I can look up approved procedures, summarize handovers, and check training or shift information you have access to. Try “What is the early check-in procedure?” or “Show the last handover.”")
  const guided = guidedReply(view, u, hotel, clean)
  if (guided) return { ...item, ...guided }
  if (/^(?:why|tell me more|more detail|what next|what happens next|next step|previous step)[\s!?.]*$/i.test(clean)) {
    const previous = view.queries.filter(x => x.by === u.id).sort((a, b) => b.at - a.at)[0]
    const policy = previous?.source && policyState(view, u, hotel).find(p => p.id === previous.source)
    if (policy) {
      const parts = sections(policy)
      const index = Math.max(0, (previous?.section || 1) - 1)
      if (/next/i.test(clean) && !parts[index + 1]) return reply("complete", "That is the last section of “" + policy.title + "”. Open the procedure to review it in full.")
      const next = /previous/i.test(clean) ? Math.max(0, index - 1) : /next/i.test(clean) && parts[index + 1] ? index + 1 : index
      if (parts[next]) return { ...reply("policy", "The approved guidance in “" + policy.title + "” says:\n\n" + parts[next]), source: policy.id, section: next + 1 }
    }
    return reply("clarify", "Which part would you like to explore? Tell me the procedure, shift or training topic, and I can check it.")
  }
  if (/^how (?:do|can) i (?:invite|add) (?:a |an |my )?(?:staff|employee|team|person)/i.test(clean))
    return reply("help", canManage(u)
      ? "Open Team, choose Add team member, and create an invitation for the right property and role. Share the private invitation with the employee."
      : "Ask your property manager for a private invitation. They can add you from Team.")
  if (/^how (?:do|can) i (?:export|download|save).*(?:csv|report|data)/i.test(clean))
    return reply("help", canManage(u)
      ? "Open Reports and choose Export observations CSV. Check the selected property before downloading."
      : "A manager can export the property’s observations from Reports.")
  if (/^how (?:do|can) i (?:start|end|finish) (?:a |my |the )?shift/i.test(clean))
    return reply("help", "Open Shifts to start your shift or review the active one. Before ending it, add a handover for the next team.")
  if (/^how (?:do|can) i (?:start|open|practice|complete) (?:a |my |the )?(?:training|lesson|exercise|practice)/i.test(clean))
    return reply("help", "Open Training, select your assignment and choose Start practice. Work through the conversation, then review the feedback. A supervisor can observe the skill for sign-off.")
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
      ". Try naming the procedure or situation, such as “early check-in.” If the decision is urgent or needs approval, check with the duty manager.",
  )
}
