import { type State, type Person, type Ask, lessonFor } from "./model"

type GuideReply = Pick<Ask, "intent" | "answer">
// These routes only read the permission-filtered workspace. Changes require a review in the UI.
export function guidedReply(s: State, u: Person, hotel: string, question: string): GuideReply | null {
  const q = question.toLowerCase().trim().replace(/[’‘]/g, "'")
  const reply = (intent: string, answer: string) => ({ intent, answer })
  if (/\b(?:swap|trade|cover|exchange)\b.{0,35}\b(?:shift|friday|saturday|sunday|monday|tuesday|wednesday|thursday)\b|\bshift\s+(?:swap|trade|exchange)\b/.test(q))
    return reply("swapdraft", "I can help you send a shift-swap request to the hotel inbox. Open the draft, add the shift date and the coverage you need, then review it before sending. Your manager will need to confirm any change.")
  if (/\b(?:report|raise|log|flag|submit)\b.{0,30}\b(?:issue|problem|maintenance|concern|incident|leak|broken)\b|\b(?:room|sink|door|heater|air conditioning|ac|elevator)\b.{0,25}\b(?:broken|leaking|stuck|not working)\b/.test(q))
    return reply("reportdraft", "I can prepare a report for the hotel inbox. Review the subject, category and details before sending. For an immediate safety threat, follow your hotel's emergency procedure first.")
  if (/\b(?:my|mine)\b.{0,25}\b(?:shift|checklist|tasks|handover)\b|\b(?:shift|tasks|checklist)\b.{0,15}\b(?:for me|do i have)\b/.test(q)) {
    const shift = s.shifts.find(x => x.hotel === hotel && x.member === u.id && !x.end)
    if (!shift) return reply("myshift", "You don't have an active shift at this property. Open Shifts to start one when you're ready.")
    const remaining = shift.items.filter(x => !x.done)
    return reply("myshift", remaining.length
      ? "Your active shift has " + remaining.length + " checklist items left.\n" + remaining.map(x => "• " + x.task).join("\n")
      : "Your active shift checklist is complete. Open Shifts to add notes or prepare your handover.")
  }
  if (/\b(?:my|mine)\b.{0,30}\b(?:training|practice|lessons|assignments|progress)\b|\bwhat (?:training|practice|lessons) (?:do i|have i)\b/.test(q)) {
    const work = s.assignments.filter(x => x.hotel === hotel && x.member === u.id && !x.retired)
    const pending = work.filter(x => !x.passed)
    return reply("mytraining", pending.length
      ? "You have " + pending.length + " practice assignments left.\n" + pending.map(x => "• " + (lessonFor(s, x.lesson)?.title || "Assigned practice")).join("\n") + "\nOpen Training to continue."
      : work.length ? "You've passed all your assigned practice. Your lead can review on-shift observations in Training." : "You have no practice assignments at this property yet. Your lead can assign one from Training.")
  }
  if (/\b(?:my|mine)\b.{0,20}\b(?:reports|issues|tickets)\b/.test(q)) {
    const reports = s.tickets.filter(x => x.hotel === hotel && x.by === u.id)
    return reply("myreports", reports.length
      ? reports.slice(0, 8).map(x => x.title + " · " + (x.resolved ? "Resolved" : x.owner ? "In progress" : "Open")).join("\n")
      : "You haven't submitted any reports at this property yet.")
  }
  if (u.access !== "Employee" && /\b(?:who|which|list|show)\b.{0,30}\b(?:overdue|late)\b.{0,20}\b(?:training|practice|assignments|lessons)\b|\bwho(?:'s| is| has)?\s+(?:overdue|late)\b/.test(q)) {
    const overdue = s.assignments.filter(x => x.hotel === hotel && !x.passed && !x.retired && x.due < Date.now())
    return reply("mytraining", overdue.length
      ? overdue.slice(0, 10).map(x => (s.people.find(p => p.id === x.member)?.name || "Team member") + " · " + (lessonFor(s, x.lesson)?.title || "Practice")).join("\n")
      : "There are no overdue assignments in your view at this property.")
  }
  return null
}
