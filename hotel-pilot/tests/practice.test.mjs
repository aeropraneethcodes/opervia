import test from "node:test"
import assert from "node:assert/strict"
import { cases } from "../lib/cases.ts"
import { workflows, workflowScore } from "../lib/workflows.ts"
import { demo } from "../lib/demo.ts"
import { getUser } from "../lib/model.ts"
import { apply } from "../lib/actions.ts"

test("Every built-in scenario has a complete, valid workflow", () => {
  for (const lesson of cases) {
    assert.equal(workflows[lesson.id].steps.length, 4)
    assert.equal(workflowScore(lesson.id, [0, 1, 2, 3]), 100)
    assert.equal(workflowScore(lesson.id, [2, 0, 3, 1]), 0)
    assert.throws(() => workflowScore(lesson.id, [0, 1, 1, 3]))
  }
})
test("Assigned simulations resume and only the learner can save progress", async () => {
  const s = demo(Date.now()),
    learner = getUser(s, "m0"),
    manager = getUser(s, "m1")
  const a = s.assignments.find((x) => x.member === learner.id && x.lesson === "early")
  const base = { id: a.id, hotel: a.hotel }
  await apply(s, learner, { ...base, type: "practiceDraft", answers: [1, 0] })
  assert.deepEqual(a.draft, [1, 0])
  await assert.rejects(apply(s, manager, { ...base, type: "practiceDraft", answers: [1] }))
  await assert.rejects(apply(s, learner, { ...base, type: "practiceDraft", answers: [999] }))
  await assert.rejects(apply(s, learner, { ...base, type: "practiceDraft", answers: [1, 0, 2] }))
  const flow = await apply(s, learner, { ...base, type: "workflow", order: [0, 1, 2, 3] })
  assert.equal(flow.score, 100)
  assert.equal(a.workflows[0].score, 100)
  assert.equal(a.passed, undefined)
  await assert.rejects(apply(s, manager, { ...base, type: "workflow", order: [0, 1, 2, 3] }))
  await apply(s, learner, { ...base, type: "attempt", answers: [1, 0, 2] })
  assert.ok(a.passed)
  assert.equal(a.draft, undefined)
})
