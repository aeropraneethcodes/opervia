import type { Action, Person, State } from "./model"
import type { Info } from "./actions"
export type PilotEvent = {
  id: string; portfolio: string; hotel: string; actor: string; role: string;
  department: string; kind: string; at: number; subject: string; value: number | null
}
const kinds: Record<string, string> = {
  join: "member_joined", invite: "invitation_created", reissue: "invitation_reissued",
  attempt: "training_attempt", workflow: "workflow_practice", observe: "coach_observation",
  assign: "training_assigned", start: "shift_started", end: "shift_ended",
  toggle: "checklist_updated", task: "checklist_task_added", note: "shift_note_updated",
  report: "issue_reported", claim: "issue_claimed", resolve: "issue_resolved",
  draft: "policy_drafted", approve: "policy_approved", retire: "policy_retired",
  ask: "knowledge_question", measure: "pilot_observation", feedback: "pilot_feedback",
}
export function pilotEvent(portfolio: string, s: State, u: Person, a: Action, info: Info): PilotEvent | null {
  const kind = kinds[a.type]
  const hotel = String(a.type === "join" ? u.hotel : a.hotel || u.hotel || "")
  if (!kind || !s.hotels.some(h => h.id === hotel)) return null
  const subject = String(info.id || a.id || "")
  const value = a.type === "feedback" ? Number(a.rating) : typeof info.score === "number" ? info.score : null
  return { id: crypto.randomUUID(), portfolio, hotel, actor: u.id, role: u.access,
    department: u.dept, kind, at: Date.now(), subject: /^[a-zA-Z0-9_-]{1,100}$/.test(subject) ? subject : "",
    value: Number.isFinite(value) ? value : null }
}
export const csvCell = (value: unknown) => '"' + String(value ?? "").replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""') + '"'
export function eventsCsv(events: PilotEvent[]) {
  return [
    ["timestamp_utc","property_id","participant_id","role","department","event","subject_id","value"],
    ...events.map(e => [new Date(e.at).toISOString(),e.hotel,e.actor,e.role,e.department,e.kind,e.subject,e.value]),
  ].map(row => row.map(csvCell).join(",")).join("\r\n")
}
export function summarize(events: PilotEvent[]) {
  const count = (kind: string) => events.filter(e => e.kind === kind).length
  const attempts = events.filter(e => e.kind === "training_attempt")
  const feedback = events.filter(e => e.kind === "pilot_feedback" && e.value !== null)
  return {
    events: events.length, activePeople: new Set(events.filter(e => !["invitation_created","invitation_reissued","member_joined"].includes(e.kind)).map(e => e.actor)).size,
    attempts: attempts.length, passes: attempts.filter(e => e.value === 100).length,
    shifts: count("shift_ended"), observations: count("coach_observation"),
    feedback: feedback.length, rating: feedback.length ? Math.round(feedback.reduce((n,e) => n + (e.value || 0),0) / feedback.length * 10) / 10 : null,
  }
}
