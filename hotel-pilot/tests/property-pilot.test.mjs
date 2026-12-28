import test from "node:test"
import assert from "node:assert/strict"
import { start, getUser, accept, visible, DAY, lessonFor } from "../lib/model.ts"
import { roles } from "../lib/cases.ts"
import { apply } from "../lib/actions.ts"
import { propertyMark } from "../lib/property-mark.ts"

test("Property marks are stable and use a property's number where available", () => {
  assert.equal(propertyMark("Motel 8").text, "8")
  assert.equal(propertyMark("Airport Lodge").text, "AL")
  assert.deepEqual(propertyMark("Motel 8"), propertyMark("Motel 8"))
  assert.ok(propertyMark("").text)
})

test("Simulated hotel pilot: invitations, training, handover and property isolation", async () => {
  const s = start("owner-account", "Pilot Owner", "Motel 8", "Durham, NC")
  const owner = getUser(s, "owner-account"), first = s.hotels[0].id
  const second = (await apply(s, owner, { type: "hotel", name: "Airport Lodge", city: "Raleigh, NC" })).id
  assert.ok(second)
  const invite = async (name, access, hotel, uid) => {
    const result = await apply(s, owner, { type: "invite", hotel, name, access, dept: roles[0], path: "short" })
    assert.ok(result.invite)
    accept(s, result.invite, uid)
    return getUser(s, uid)
  }
  const manager = await invite("Pilot Manager", "Manager", first, "manager-account")
  const staff = await invite("Pilot Employee", "Employee", first, "staff-account")
  const other = await invite("Other Employee", "Employee", second, "other-account")
  assert.equal(visible(s, staff).hotels.length, 1)
  await assert.rejects(apply(s, staff, { type: "hotel", name: "Bad", city: "NC" }))
  await assert.rejects(apply(s, staff, { type: "report", hotel: second, title: "Test", text: "Test", category: "Maintenance" }))
  const draft = await apply(s, manager, { type: "draft", hotel: first, title: "Front desk handover", text: "Review open requests with the incoming lead.", audience: "All" })
  assert.equal(visible(s, staff).policies.length, 0)
  await apply(s, manager, { type: "approve", hotel: first, id: draft.id })
  assert.equal(visible(s, staff).policies.length, 1)
  assert.equal(visible(s, other).policies.length, 0)
  const shift = await apply(s, staff, { type: "start", hotel: first })
  await assert.rejects(apply(s, staff, { type: "start", hotel: first }))
  await apply(s, staff, { type: "end", hotel: first, id: shift.id, text: "Open maintenance request handed to lead." })
  const report = await apply(s, staff, { type: "report", hotel: first, title: "Desk printer", text: "Printer needs attention.", category: "Maintenance" })
  await assert.rejects(apply(s, staff, { type: "resolve", hotel: first, id: report.id, reply: "Done" }))
  await apply(s, manager, { type: "claim", hotel: first, id: report.id })
  await apply(s, manager, { type: "resolve", hotel: first, id: report.id, reply: "Replaced printer paper." })
  const assignment = visible(s, staff).assignments[0]
  assert.ok(assignment && assignment.due > Date.now() - DAY)
  assert.equal(visible(s, other).tickets.length, 0)
  assert.ok(visible(s, manager).tickets[0].resolved)
})

test("A learner can retry a missed decision without granting manager privileges", async () => {
  const s = start("owner", "Owner", "North Lodge", "Durham, NC")
  const owner = getUser(s, "owner"), hotel = s.hotels[0].id
  const invitation = await apply(s, owner, { type: "invite", hotel, name: "New hire", access: "Employee", dept: roles[0], path: "short" })
  accept(s, invitation.invite, "learner")
  const learner = getUser(s, "learner")
  const assignment = visible(s, learner).assignments[0]
  const lesson = lessonFor(s, assignment.lesson)
  const correct = lesson.steps.map(step => step.answer)
  const missed = [...correct]
  missed[0] = (missed[0] + 1) % lesson.steps[0].choices.length
  await apply(s, learner, { type: "attempt", hotel, id: assignment.id, answers: missed })
  assert.equal(assignment.passed, undefined)
  assert.deepEqual(assignment.missed, [0])
  await apply(s, learner, { type: "attempt", hotel, id: assignment.id, answers: correct })
  assert.ok(assignment.passed)
  await assert.rejects(apply(s, learner, { type: "approve", hotel, id: "not-a-policy" }))
})

test("Publishing a revised procedure retires the previous version", async () => {
  const s = start("owner", "Owner", "North Lodge", "Durham, NC")
  const owner = getUser(s, "owner"), hotel = s.hotels[0].id
  const draft = (text) => apply(s, owner, { type: "draft", hotel, title: "Arrival procedure", text, audience: "All" })
  const first = await draft("Check with the shift lead.")
  await apply(s, owner, { type: "approve", hotel, id: first.id })
  const second = await draft("Check with the duty manager.")
  await apply(s, owner, { type: "approve", hotel, id: second.id })
  assert.equal(s.policies.find(p => p.id === first.id).status, "Archived")
  assert.equal(s.policies.find(p => p.id === second.id).version, 2)
  await assert.rejects(apply(s, owner, { type: "approve", hotel, id: first.id }))
})
