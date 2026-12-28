import test from "node:test"
import assert from "node:assert/strict"
import { demo } from "../lib/demo.ts"
import { apply } from "../lib/actions.ts"
import { answer } from "../lib/agent.ts"
import { getUser, visible, stats, DAY } from "../lib/model.ts"
const now = Date.now()
const data = demo(now)
const owner = getUser(data, "o")
const view = visible(data, owner)
const ask = (question, hotel = "h0", choose) => answer(view, owner, hotel, question, choose)
test("The totals use the same records as hotel and staff views", () => {
  const m = stats(view)
  assert.deepEqual(
    [m.on.length, m.open.length, m.rate, m.review.length, m.drafts.length, m.late.length],
    [14, 3, 83, 1, 1, 1],
  )
  assert.equal(visible(data, getUser(data, "m0")).hotels.length, 1)
})
test("Different checkout times, parking charges and no draft access", async () => {
  assert.match((await ask("What is checkout time?")).answer, /11 AM/)
  assert.match((await ask("What is checkout time?", "h1")).answer, /noon/)
  assert.match((await ask("Is there parking?", "h1")).answer, /15 per vehicle/)
  assert.match((await ask("When is breakfast on weekends?", "h2")).answer, /6:30/)
  assert.equal((await ask("Can I store my luggage after check out?")).source, "h0p3")
})
test("Unrelated subjects never inherit a generic check-in response", async () => {
  for (const q of [
    "Do you allow pets at check in?",
    "Is there a taxi at checkout?",
    "What is the Wi-Fi password?",
    "What time does the pool close?",
    "What is the weather at check-in?",
    "Are there vegan options for breakfast?",
    "What is the cancellation policy?",
  ])
    assert.equal((await ask(q)).intent, "unknown", q)
})
test("Lost room keys route to key replacement, not lost property", async () => {
  assert.equal((await ask("A guest lost his room key")).source, "h0p5")
  assert.equal((await ask("What if somebody left behind a bag?")).source, "h0p7")
})
test("Model selection is bounded by the approved excerpts and failure falls back to ranked text", async () => {
  const q = "Can a guest check in early?"
  for (const picker of [
    async () => {
      throw Error("Offline")
    },
    async () => 947,
    async () => 0,
  ])
    assert.equal((await ask(q, "h0", picker)).source, "h0p0")
  assert.equal((await ask(q, "h0", async () => -1)).intent, "unknown")
})
test("A manager can bring a staff member into the appropriate training path", async () => {
  const q = await ask("What should I teach Alex Rivera?")
  assert.equal(q.member, "m0")
  assert.equal(q.intent, "existing")
  const recommended = await ask("Assign Alex Rivera a replacement key exercise")
  assert.equal(recommended.intent, "assign")
  assert.equal(recommended.lesson, "key")
  assert.equal((await ask("Create a lesson about early check-in")).intent, "lesson")
})
test("A manager reply can become a real exercise and incorrect responses create coaching", async () => {
  const s = demo(now),
    p = getUser(s, "m0"),
    manager = getUser(s, "m1")
  const hotel = "h0",
    t = s.tickets.find((t) => t.id === "r4")
  const info = await apply(s, manager, {
    type: "exercise",
    hotel,
    title: t.title,
    intro: t.text,
    correct: t.reply,
    other: "Skip inspection",
    third: "Do nothing",
    watch: "Explain to guest",
    why: "Get approval",
    dept: "Front desk",
    assign: true,
  })
  assert.equal(info.count, 2)
  const a = s.assignments.find((a) => a.lesson === info.id && a.member === p.id),
    correct = s.lessons[0].steps[0].answer
  const attempt = { type: "attempt", hotel, id: a.id }
  await apply(s, p, { ...attempt, answers: [(correct + 1) % 3] })
  assert.deepEqual(a.missed, [0])
  await apply(s, p, { ...attempt, answers: [correct] })
  assert.ok(a.passed)
  const observation = { type: "observe", id: a.id, hotel, text: "Observed skill." }
  await apply(s, manager, observation)
  await assert.rejects(apply(s, manager, observation))
  a.signed = now - 8 * DAY
  await apply(s, manager, observation)
  assert.ok(a.reviewed)
})
test("Staff see same-department handovers only and no private shift notes", () => {
  const x = visible(data, getUser(data, "m0"))
  assert.ok(x.shifts.some((sh) => sh.end))
  assert.ok(
    x.shifts.every(
      (sh) =>
        sh.member === "m0" ||
        (sh.end && sh.notes === "" && getUser(data, sh.member).dept === "Front desk"),
    ),
  )
})

test("Greetings respond locally without a provider and do not swallow questions", async () => {
  for (const greeting of ["hi", "Hello!", "Good morning", "good evening"]) {
    const result = await ask(greeting)
    assert.equal(result.intent, "greeting")
    assert.match(result.answer, /approved procedures/)
    assert.equal(result.provider, undefined)
  }
  assert.equal((await ask("Hi, what is checkout time?")).intent, "policy")
})

test("Guide handles everyday conversation and app help without a provider", async () => {
  for (const q of ["hello", "Hi there!", "Good morning", "good afternoon!"]) {
    const result = await ask(q)
    assert.equal(result.intent, "greeting")
    assert.equal(result.provider, undefined)
  }
  assert.equal((await ask("Hello, how are you?")).intent, "greeting")
  assert.equal((await ask("Thank you")).intent, "courtesy")
  assert.equal((await ask("What can you do?")).intent, "help")
  assert.match((await ask("How do I export CSV?")).answer, /Reports/)
})

test("Guided actions open review flows and keep personal records scoped", async () => {
  assert.equal((await ask("Can I swap my Friday shift?")).intent, "swapdraft")
  assert.equal((await ask("Report a maintenance issue")).intent, "reportdraft")
  assert.equal((await ask("The sink is leaking")).intent, "reportdraft")
  const staff = getUser(data, "m0"), scoped = visible(data, staff)
  const result = await answer(scoped, staff, "h0", "Show my training progress")
  assert.equal(result.intent, "mytraining")
  assert.equal((await answer(scoped, staff, "h0", "Show my shift checklist")).intent, "myshift")
  assert.equal(scoped.queries.length, visible(data, staff).queries.length)
})
