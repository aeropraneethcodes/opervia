"use client"
import "./practice.css"
import { useState } from "react"
import {
  MessageCircle,
  ListOrdered,
  Mic,
  GripVertical,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Check,
} from "lucide-react"
import { type Scenario } from "@/lib/cases"
import { type Assignment } from "@/lib/model"
import { workflows, workflowScore } from "@/lib/workflows"
import { useApp, ModalShell, Tag } from "./ui"

type Mode = "Conversation" | "Workflow" | "Talk it through"
export function Practice({ l, a }: { l: Scenario; a?: Assignment }) {
  const [mode, setMode] = useState<Mode>("Conversation")
  const flow = l.custom ? undefined : workflows[l.id]
  return (
    <ModalShell title={l.title}>
      {!a?.passed && (
        <div className="practiceModes" aria-label="Practice format">
          {(
            [
              ["Conversation", MessageCircle],
              ["Workflow", ListOrdered],
              ["Talk it through", Mic],
            ] as const
          )
            .filter(([name]) => name !== "Workflow" || !!flow)
            .map(([name, Icon]) => (
              <button key={name} aria-pressed={mode === name} onClick={() => setMode(name)}>
                <Icon size={17} />
                {name}
              </button>
            ))}
        </div>
      )}
      {mode === "Conversation" && <Simulation l={l} a={a} />}
      {mode === "Workflow" && flow && <Workflow l={l} a={a} />}
      {mode === "Talk it through" && <Rehearsal l={l} />}
    </ModalShell>
  )
}

function Simulation({ l, a }: { l: Scenario; a?: Assignment }) {
  const { send, busy, go } = useApp()
  const [initial] = useState(() => a?.draft || [])
  const [answers, record] = useState<number[]>(initial)
  const [choice, pick] = useState(-1)
  const [firstChoice, setFirstChoice] = useState<number | null>(null)
  const [checked, check] = useState(false)
  const [hint, show] = useState(false)
  const [score, result] = useState<number | null>(null)
  const index = answers.length
  const step = l.steps[index]
  const flow = l.custom ? undefined : workflows[l.id]
  function reset() {
    result(null)
    record([])
    pick(-1)
    setFirstChoice(null)
    check(false)
    show(false)
  }
  async function next() {
    if (!checked) {
      if (firstChoice === null) setFirstChoice(choice)
      check(true)
      return
    }
    const list = [...answers, firstChoice ?? choice]
    if (list.length < l.steps.length) {
      if (
        a &&
        !(await send({ type: "practiceDraft", id: a.id, hotel: a.hotel, answers: list }, "", true))
      )
        return
      record(list)
      pick(-1)
      setFirstChoice(null)
      check(false)
      show(false)
    } else if (a) {
      const info = await send({ type: "attempt", id: a.id, hotel: a.hotel, answers: list }, "", true)
      if (info) result(info.score!)
    } else
      result(Math.round((100 * list.filter((v, i) => v === l.steps[i].answer).length) / list.length))
  }
  async function restart() {
    if (a && !(await send({ type: "practiceDraft", id: a.id, hotel: a.hotel, answers: [] }, "", true)))
      return
    reset()
  }
  if (score !== null)
    return (
      <div className="practiceBlock">
        <Tag tone={score === 100 ? "positive" : "amber"}>
          {score}% · {score === 100 ? "Passed" : "Try again"}
        </Tag>
        <h3>{score === 100 ? "Simulation complete" : "Review the decisions"}</h3>
        <p>
          {!a
            ? "This practice run does not affect your training record."
            : score === 100
              ? "Your supervisor can now observe this skill and sign off."
              : "Your attempt was saved. Try the conversation again to pass."}
        </p>
        <div className="note">{l.watch}</div>
        {score !== 100 && (
          <button className="btn" onClick={reset}>
            <RotateCcw size={16} />
            Try again
          </button>
        )}
        <button
          className="btn primary"
          onClick={() => go("Training", score === 100 && a ? "Completed" : "Assignments")}
        >
          Back to training
        </button>
      </div>
    )
  return (
    <div className="practiceBlock">
      <div className="spread">
        <small>
          {l.role} · Decision {index + 1} of {l.steps.length}
        </small>
        {index > 0 && (
          <button className="link" disabled={busy} onClick={restart}>
            Restart
          </button>
        )}
      </div>
      <div className="practiceMeter" aria-label={`Decision ${index + 1} of ${l.steps.length}`}>
        {l.steps.map((_, i) => (
          <i key={i} className={i <= index ? "filled" : ""} />
        ))}
      </div>
      <div className="sceneBubble">
        <small>{index ? "Previous decision" : flow?.speaker || "Scenario"}</small>
        <p>{index ? l.steps[index - 1].choices[answers[index - 1]] : l.intro}</p>
      </div>
      <h3>{step.q}</h3>
      <small>Choose your response</small>
      {step.choices.map((c, i) => (
        <button
          key={i}
          className={
            "choice " +
            (checked && i === choice
              ? i === step.answer
                ? "right"
                : "wrong"
              : i === choice
                ? "picked"
                : "")
          }
          aria-pressed={choice === i}
          onClick={() => {
            if (!checked) pick(i)
          }}
        >
          <span>{"ABC"[i]}</span>
          {c}
        </button>
      ))}
      {!checked && (
        <button className="link" onClick={() => show(!hint)}>
          {hint ? "Hide hint" : "Show a hint"}
        </button>
      )}
      {hint && !checked && <p className="note">{step.tip}</p>}
      {checked && (
        <div className="sceneFeedback" role="status">
          <b>{choice === step.answer ? "Good response" : "Consider the next consequence"}</b>
          {flow && index === 0 && (
            <p>
              {flow.speaker} · {choice === step.answer ? flow.good : flow.rethink}
            </p>
          )}
          <p>{step.why}</p>
          {choice !== step.answer && <>
            <small>Suggested response</small>
            <p>{step.choices[step.answer]}</p>
            <button className="btn" type="button" onClick={() => { pick(-1); check(false) }}>
              <RotateCcw size={16} /> Rehearse this decision
            </button>
            <small>Your first response counts toward the assignment score.</small>
          </>}
        </div>
      )}
      <button className="btn primary" disabled={choice < 0 || busy} onClick={next}>
        {busy
          ? "Saving…"
          : !checked
            ? "Check response"
            : index + 1 === l.steps.length
              ? "Finish simulation"
              : "Continue"}
      </button>
      <small>
        {a
          ? "Progress saves when you continue to the next decision."
          : "Library practice · no training record changes."}
      </small>
    </div>
  )
}

function Workflow({ l, a }: { l: Scenario; a?: Assignment }) {
  const { send, busy } = useApp()
  const flow = workflows[l.id]
  const [order, arrange] = useState([2, 0, 3, 1])
  const [score, result] = useState<number | null>(null)
  const [drag, dragging] = useState<number | null>(null)
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || from >= order.length || to >= order.length) return
    const copy = [...order],
      [item] = copy.splice(from, 1)
    copy.splice(to, 0, item)
    arrange(copy)
  }
  async function check() {
    const value = a
      ? await send({ type: "workflow", id: a.id, hotel: a.hotel, order }, "", true)
      : { score: workflowScore(l.id, order) }
    if (value) result(value.score!)
  }
  return (
    <div className="practiceBlock">
      <small>{l.role} · Arrange the steps</small>
      <div className="sceneBubble">
        <small>Scenario</small>
        <p>{l.intro}</p>
      </div>
      <h3>What happens first?</h3>
      <p>
        Put the actions in the order you would carry them out. Drag a step or use its up and down
        buttons.
      </p>
      <ol className="workflowList">
        {order.map((id, i) => (
          <li
            key={id}
            draggable={score === null}
            onDragStart={() => dragging(i)}
            onDragEnd={() => dragging(null)}
            onDragOver={(e) => {
              if (score === null) e.preventDefault()
            }}
            onDrop={(e) => {
              e.preventDefault()
              if (drag !== null && score === null) move(drag, i)
              dragging(null)
            }}
          >
            <GripVertical size={17} aria-hidden />
            <span className="stepNumber">{i + 1}</span>
            <span className="grow">{flow.steps[id]}</span>
            {score === null ? (
              <div className="moveButtons">
                <button
                  className="icon"
                  aria-label={`Move ${flow.steps[id]} up`}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                >
                  <ChevronUp size={17} />
                </button>
                <button
                  className="icon"
                  aria-label={`Move ${flow.steps[id]} down`}
                  disabled={i === order.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ChevronDown size={17} />
                </button>
              </div>
            ) : (
              id === i && <Check size={17} />
            )}
          </li>
        ))}
      </ol>
      {score === null ? (
        <button className="btn primary" disabled={busy} onClick={check}>
          Check sequence
        </button>
      ) : (
        <>
          <Tag tone={score === 100 ? "positive" : "amber"}>{score}% in order</Tag>
          <div className="sceneFeedback" role="status">
            <b>{score === 100 ? "Sequence complete" : "Review the sequence"}</b>
            <p>{flow.explanation}</p>
            {score !== 100 && (
              <>
                <b>Recommended order</b>
                <ol>
                  {flow.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </>
            )}
          </div>
          <button
            className="btn"
            onClick={() => {
              result(null)
              arrange([1, 3, 0, 2])
            }}
          >
            <RotateCcw size={16} />
            Try again
          </button>
          <small>
            Workflow practice is recorded separately. Complete the simulation for assignment sign-off.
          </small>
        </>
      )}
    </div>
  )
}

function Rehearsal({ l }: { l: Scenario }) {
  const [index, set] = useState(0),
    [response, type] = useState(""),
    [reveal, show] = useState(false)
  const step = l.steps[index]
  return (
    <div className="practiceBlock">
      <small>
        {l.role} · Rehearsal {index + 1} of {l.steps.length}
      </small>
      <div className="sceneBubble">
        <small>Scenario</small>
        <p>{l.intro}</p>
      </div>
      <h3>{step.q}</h3>
      <label>
        Your response
        <textarea
          rows={4}
          maxLength={1200}
          value={response}
          placeholder="Write what you would say or do…"
          onChange={(e) => type(e.target.value)}
        />
      </label>
      {!reveal ? (
        <button className="btn primary" disabled={!response.trim()} onClick={() => show(true)}>
          Compare with a model response
        </button>
      ) : (
        <>
          <div className="sceneFeedback">
            <b>Model response</b>
            <p>{step.choices[step.answer]}</p>
            <p>{step.why}</p>
          </div>
          <button className="btn" onClick={() => show(false)}>
            Revise my response
          </button>
          <button
            className="btn primary"
            onClick={() => {
              set((index + 1) % l.steps.length)
              type("")
              show(false)
            }}
          >
            {index + 1 === l.steps.length ? "Rehearse from the start" : "Next prompt"}
          </button>
        </>
      )}
      <small>For self-coaching. Your written response stays in this dialog and is not saved.</small>
    </div>
  )
}
