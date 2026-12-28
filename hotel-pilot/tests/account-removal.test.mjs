import test from "node:test"
import assert from "node:assert/strict"
import { removeMember } from "../lib/account-removal.ts"
import { start, getUser, accept } from "../lib/model.ts"
import { roles } from "../lib/cases.ts"
import { apply } from "../lib/actions.ts"

test("Owner deletion requires an active successor and preserves the workspace", async () => {
  const s = start("owner", "Owner", "Hotel", "Durham")
  const owner = getUser(s, "owner"), hotel = s.hotels[0].id
  assert.throws(() => removeMember(s, "owner"), /active manager/)
  const invite = await apply(s, owner, { type: "invite", hotel, name: "Manager", access: "Manager", dept: roles[0] })
  accept(s, invite.invite, "manager")
  const manager = getUser(s, "manager")
  removeMember(s, "owner", manager.id)
  assert.equal(manager.access, "Owner")
  assert.equal(owner.archived, true)
  assert.equal(owner.account, undefined)
  assert.equal(getUser(s, "manager").id, manager.id)
  assert.equal(s.hotels.length, 1)
})
test("Member deletion requires ending active shifts", async () => {
  const s = start("owner", "Owner", "Hotel", "Durham")
  const owner = getUser(s, "owner"), hotel = s.hotels[0].id
  const invite = await apply(s, owner, { type: "invite", hotel, name: "Employee", access: "Employee", dept: roles[0] })
  accept(s, invite.invite, "employee")
  const employee = getUser(s, "employee")
  const shift = await apply(s, employee, { type: "start", hotel })
  assert.throws(() => removeMember(s, "employee"), /active shifts/)
  await apply(s, employee, { type: "end", hotel, id: shift.id, text: "Shift complete." })
  removeMember(s, "employee")
  assert.equal(employee.archived, true)
  assert.throws(() => getUser(s, "employee"))
})
test("Members can update their own display name", async () => {
  const s = start("owner", "Old name", "Hotel", "Durham")
  const owner = getUser(s, "owner")
  await apply(s, owner, { type: "profile", hotel: s.hotels[0].id, name: "New name" })
  assert.equal(owner.name, "New name")
})
