import type { State } from "./model"

// Preserve hotel records and transfer ownership before removing a sign-in.
export function removeMember(state: State, userId: string, successorId?: string) {
  const person = state.people.find(p => p.account === userId && !p.archived)
  if (!person) throw Error("This membership is unavailable.")
  if (state.shifts.some(s => s.member === person.id && !s.end))
    throw Error("End your active shifts before deleting your account.")
  if (person.access === "Owner") {
    const successor = state.people.find(p => p.id === successorId && p.id !== person.id &&
      p.access === "Manager" && !!p.account && !p.archived)
    if (!successor) throw Error("Choose an active manager to take ownership first.")
    successor.access = "Owner"
    successor.hotel = ""
  }
  person.archived = true
  delete person.account
  delete person.invite
  delete person.expires
  state.assignments.filter(a => a.member === person.id).forEach(a => { a.retired = true })
  state.tickets.filter(t => !t.resolved && t.owner === person.id).forEach(t => { delete t.owner })
}
