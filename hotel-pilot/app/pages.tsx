"use client"
import { PilotInsights } from "./pilot-insights"
import { AssistantMark } from "./assistant-mark"
import { TrainingArtwork } from "./training-artwork"
import { easternHour, Lighting, useLight } from "./scene"
import { useState, useRef, useEffect } from "react"
import {
  ArrowUpRight,
  ListChecks,
  FileText,
  Users,
  CircleAlert,
  GraduationCap,
  ClipboardCheck,
  Plus,
  BookOpen,
  UserPlus,
  Send,
  ThumbsUp,
  ThumbsDown,
  FileDown,
  Check,
  Lightbulb,
  PenLine,
  Trash2,
} from "lucide-react"
import { cases, roles } from "@/lib/cases"
import {
  type Shift,
  type Assignment,
  type Policy,
  type Person,
  type Ask,
  stats,
  scopeState,
  lessonFor,
  count,
  recommendations,
  canManage,
} from "@/lib/model"
import {
  useApp,
  Sun,
  Photo,
  Avatar,
  Heading,
  Empty,
  Panel,
  Tag,
  ItemRows,
  attention,
  ticketRow,
  time,
  today,
  relative,
  Tabs,
  status,
} from "./ui"
export function Overview() {
  const { s, u, now, go, open, lead, manage, all, home, hotel, send } = useApp(),
    m = stats(s),
    items = attention(s, u)
  const hour = easternHour(now)
  const theme = useLight(now)
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"
  const approval = items.filter((x) => x.order === 2 || x.order === 5).length
  const shift = m.on.find((x) => x.member === u.id),
    incoming = m.pending.filter((x) => x.member === u.id).sort((a, b) => a.due - b.due)
  const tasks = shift?.items.filter((t) => !t.done).length || 0
  const cards = lead
    ? ([
        ["On shift", m.on.length, Users, "Shifts"],
        ["Open issues", m.open.length, CircleAlert, "Inbox"],
        ["Training", m.rate == null ? "–" : m.rate + "%", GraduationCap, "Training"],
        ["Approvals", approval, ClipboardCheck, "Approvals"],
      ] as const)
    : ([
        ["My shift", shift ? "On" : "Off", ListChecks, "Shifts"],
        ["Open issues", m.open.length, CircleAlert, "Inbox"],
        ["Training", m.rate == null ? "–" : m.rate + "%", GraduationCap, "Training"],
      ] as const)
  const total = lead ? items.length : shift ? tasks : incoming.length
  const noun = lead
    ? ["item to review", "items to review"]
    : shift
      ? ["shift task left", "shift tasks left"]
      : ["exercise left", "exercises left"]
  return (
    <div className="stack home">
      <section className="shift-view" data-light={theme.light}>
        <div className="view-top">
          <div className="view-dateline">
            {today(now, { weekday: "long", month: "long", day: "numeric" })}
            <span>·</span>
            {time(now)}
          </div>
          <Lighting {...theme} />
        </div>
        <div className="view-copy">
          <h1>
            Good {greeting}, {u.name.split(" ")[0]}.
          </h1>
          <button
            className="primary-count"
            onClick={() => (lead ? open("notifications") : go(shift ? "Shifts" : "Training"))}
          >
            <strong>{total}</strong>
            <span>
              {noun[total === 1 ? 0 : 1]} <ArrowUpRight size={18} />
            </span>
          </button>
          <div className="view-property">
            {lead && s.hotels.length > 1
              ? "Across " + s.hotels.length + " properties"
              : hotel(home) + (lead ? "" : " · " + u.dept)}
          </div>
          <div className="quick-links">
            {lead ? (
              <button onClick={() => open("brief")}>
                <FileText size={16} /> Daily briefing
              </button>
            ) : (
              <button onClick={() => open("report")}>
                <CircleAlert size={16} /> Report issue
              </button>
            )}
            <button onClick={() => go("Ask Stayline")}>
              <Sun size={16} /> Ask the guide
            </button>
          </div>
        </div>
        <div className={"quick-stats" + (lead ? "" : " staff-stats")}>
          {cards.map(([label, value, Icon, destination]) => (
            <button key={label} onClick={() => go(destination)}>
              <span>
                <Icon size={17} />
                {label}
              </span>
              <b>{value}</b>
            </button>
          ))}
        </div>
      </section>
      {lead ? (
        <>
          <div className="grid2">
            <Panel
              title="Needs attention"
              n={items.length}
              more={() => open("notifications")}
              cls="attention"
            >
              <ItemRows items={items.slice(0, 4)} />
            </Panel>
            {manage ? (
              <Panel title="Properties" more={() => go("Properties")}>
                <PropertyRows />
              </Panel>
            ) : (
              <Panel title="Your team" more={() => go("Team")}>
                <TeamRows people={s.people} />
              </Panel>
            )}
          </div>
          {!all.policies.length && manage && (
            <Panel title="Set up your hotel">
              <div className="pad stack">
                <p>
                  Add a procedure from your hotel handbook and approve it before staff use it. Invite a
                  colleague to try the first training path.
                </p>
                <div className="actions">
                  <button className="btn primary" onClick={() => open("draft")}>
                    Add procedure
                  </button>
                  <button className="btn" onClick={() => open("invite")}>
                    Invite staff
                  </button>
                </div>
              </div>
            </Panel>
          )}
        </>
      ) : (
        <div className="grid2">
          <Panel title="Your training" more={() => go("Training")}>
            <Featured a={incoming[0]} />
          </Panel>
          <Panel title="My shift" link="Shifts" more={() => go("Shifts")}>
            {shift ? (
              <Checklist shift={shift} />
            ) : (
              <div className="pad stack">
                <p>Review the previous handover, then start your shift to open your checklist.</p>
                <button className="btn primary" onClick={() => send({ type: "start" }, "Shift started")}>
                  Start shift
                </button>
              </div>
            )}
          </Panel>
        </div>
      )}
      <Panel title="Recent handovers" more={() => go("Shifts", "Handovers")}>
        <Handovers short />
      </Panel>
    </div>
  )
}
export function PropertyRows({ detail = false }: { detail?: boolean }) {
  const { s, open } = useApp()
  return (
    <div className="rows">
      {s.hotels.map((h) => {
        const x = stats(scopeState(s, h.id))
        return (
          <button key={h.id} className="row property" onClick={() => open("property", h.id, h.id)}>
            <Photo h={h} />
            <span className="grow">
              <b>{h.name}</b>
              <small>{h.city}</small>
            </span>
            {detail && (
              <small className="desk">
                {count(x.open.length, "issue")} ·{" "}
                {x.rate == null ? "No training yet" : x.rate + "% trained"}
              </small>
            )}
            <span className="shiftCount">
              <i />
              {x.on.length} on shift
            </span>
          </button>
        )
      })}
    </div>
  )
}
function Handovers({ short = false }: { short?: boolean }) {
  const { s, person, hotel, now, open } = useApp()
  const list = s.shifts
    .filter((x) => x.end)
    .sort((a, b) => b.end! - a.end!)
    .slice(0, short ? 3 : undefined)
  return list.length ? (
    <div className="rows">
      {list.map((sh) => (
        <button className="row handover" key={sh.id} onClick={() => open("shift", sh.id, sh.hotel)}>
          <Avatar p={person(sh.member)} />
          <span className="grow">
            <b>
              {person(sh.member)?.name || "Previous shift"} <small>{hotel(sh.hotel)}</small>
            </b>
            <small className={short ? "truncate" : ""}>{sh.handover}</small>
          </span>
          <small>{relative(sh.end!, now)}</small>
        </button>
      ))}
    </div>
  ) : (
    <Empty>No handovers yet. They’ll appear here when someone ends a shift.</Empty>
  )
}
export function TeamRows({ people }: { people: Person[] }) {
  const { s, hotel, open } = useApp()
  return people.length ? (
    <div className="rows">
      {people.map((p) => (
        <button key={p.id} className="row" onClick={() => open("person", p.id, p.hotel)}>
          <Avatar p={p} />
          <span className="grow">
            <b>{p.name}</b>
            <small>
              {p.dept} · {hotel(p.hotel)}
            </small>
          </span>
          <small className="desk">{p.access}</small>
          {!p.active ? (
            <Tag tone="amber">Invited</Tag>
          ) : s.shifts.some((x) => x.member === p.id && !x.end) ? (
            <Tag tone="positive">On shift</Tag>
          ) : (
            <Tag>Off shift</Tag>
          )}
        </button>
      ))}
    </div>
  ) : (
    <Empty>No team members here yet.</Empty>
  )
}
export function Checklist({ shift: x }: { shift: Shift }) {
  const { send, open, u, busy } = useApp(),
    mine = x.member === u.id
  return (
    <div className="pad stack">
      <div className="spread">
        <b>
          {x.items.filter((t) => t.done).length} of {x.items.length} done
        </b>
        <small>Started {time(x.start)}</small>
      </div>
      <div>
        {x.items.map((t, i) => (
          <label className={"check task " + (t.done ? "done" : "")} key={i}>
            <input
              disabled={!mine || busy}
              type="checkbox"
              checked={t.done}
              onChange={() => send({ type: "toggle", id: x.id, hotel: x.hotel, index: i }, "", true)}
            />
            {t.task}
          </label>
        ))}
      </div>
      {x.notes && <p className="note">{x.notes}</p>}
      <div className="actions">
        <button className="btn" onClick={() => open("task", x.id, x.hotel)}>
          <Plus size={16} />
          Add task
        </button>
        {mine && (
          <button className="btn" onClick={() => open("note", x.id, x.hotel)}>
            <PenLine size={16} />
            {x.notes ? "Edit notes" : "Add notes"}
          </button>
        )}
        <button className="btn primary" onClick={() => open("end", x.id, x.hotel)}>
          End shift
        </button>
      </div>
    </div>
  )
}
function Shifts() {
  const { s, u, all, open, person, hotel, tab, go } = useApp()
  const mine = all.shifts.find((x) => x.member === u.id && !x.end)
  const on = stats(s).on.filter((x) => x.member !== u.id)
  return (
    <div className="stack">
      <Heading title="Shifts" sub="See who’s on duty and what’s left for the next shift.">
        <button className="btn" onClick={() => open("report")}>
          Report issue
        </button>
        {!mine && (
          <button className="btn primary" onClick={() => open("start")}>
            <Plus size={17} />
            Start shift
          </button>
        )}
      </Heading>
      <Tabs list={["On shift", "Handovers"]} active={tab || "On shift"} set={(t) => go("Shifts", t)} />
      {tab === "Handovers" ? (
        <Panel title="Handovers">
          <Handovers />
        </Panel>
      ) : (
        <>
          {mine && (
            <Panel title={"My shift · " + hotel(mine.hotel)}>
              <Checklist shift={mine} />
            </Panel>
          )}
          <Panel title="Team on shift" n={on.length}>
            {on.length ? (
              <div className="rows">
                {on.map((x) => (
                  <button className="row" key={x.id} onClick={() => open("shift", x.id, x.hotel)}>
                    <Avatar p={person(x.member)} />
                    <span className="grow">
                      <b>{person(x.member)?.name}</b>
                      <small>
                        {hotel(x.hotel)} · {person(x.member)?.dept}
                      </small>
                    </span>
                    <span className="desk">
                      <small>Since {time(x.start)}</small>
                    </span>
                    <Tag tone="positive">
                      {x.items.filter((t) => t.done).length}/{x.items.length} tasks
                    </Tag>
                  </button>
                ))}
              </div>
            ) : (
              <Empty>
                {mine ? "No other shifts in this view." : "Start a shift to open your checklist."}
              </Empty>
            )}
          </Panel>
        </>
      )}
    </div>
  )
}
export function AssignmentRows({ list }: { list: Assignment[] }) {
  const { s, person, open, u } = useApp()
  return list.length ? (
    <div className="rows">
      {list.map((a) => {
        const l = lessonFor(s, a.lesson)
        return (
          <button className="row" key={a.id} onClick={() => open("assignment", a.id, a.hotel)}>
            <span className={"symbol " + (a.passed ? "positive" : "blue")}>
              {a.passed ? <Check size={19} /> : <GraduationCap size={20} />}
            </span>
            <span className="grow">
              <b>{l?.title}</b>
              <small>
                {a.member === u.id ? "You" : person(a.member)?.name || "Former staff"} ·{" "}
                {a.passed ? "Passed " + today(a.passed) : "Due " + today(a.due)}
              </small>
            </span>
            <Tag tone={a.signed ? "positive" : a.passed ? "lilac" : a.due < Date.now() ? "rose" : "blue"}>
              {status(a)}
            </Tag>
          </button>
        )
      })}
    </div>
  ) : (
    <Empty>There are no assignments in this view.</Empty>
  )
}
function Featured({ a }: { a?: Assignment }) {
  const { s, open, go } = useApp()
  if (!a)
    return (
      <div className="stack pad">
        <p>You’ve finished the assigned exercises. Keep practicing with a scenario from the library.</p>
        <button className="btn" onClick={() => go("Training", "Library")}>
          Browse exercises
        </button>
      </div>
    )
  const l = lessonFor(s, a.lesson)
  return (
    <div className="featured">
      <TrainingArtwork role={l.role} />
      <div className="pad stack">
        <small>
          {l.role} · Due {today(a.due)}
        </small>
        <h2>{l.title}</h2>
        <p>{l.intro}</p>
        <button className="btn primary" onClick={() => open("practice", a.id, a.hotel)}>
          Start practice
        </button>
      </div>
    </div>
  )
}
function Training() {
  const { s, lead, manage, tab, go, u, open } = useApp(),
    m = stats(s)
  const [dept, set] = useState<string>(lead ? "All departments" : u.dept),
    list = [...s.lessons, ...cases].filter((l) => l.role === dept || dept === "All departments")
  const group = tab || "Assignments",
    assignments = s.assignments.filter(
      (a) => !a.retired && (dept === "All departments" || lessonFor(s, a.lesson).role === dept),
    )
  return (
    <div className="stack">
      <Heading
        title="Training"
        sub={
          m.finished +
          " of " +
          s.assignments.length +
          " assignments passed · " +
          m.late.length +
          " overdue"
        }
      >
        {manage && (
          <button className="btn" onClick={() => open("exercise")}>
            Create exercise
          </button>
        )}
        {lead && (
          <button className="btn primary" onClick={() => open("assign")}>
            <Plus size={17} />
            Assign training
          </button>
        )}
      </Heading>
      <div className="spread wrap">
        <Tabs
          list={["Assignments", "Library", "Completed"]}
          active={group}
          set={(t) => go("Training", t)}
        />
        {lead && (
          <select
            aria-label="Department"
            className="compact"
            value={dept}
            onChange={(e) => set(e.target.value)}
          >
            {["All departments", ...roles].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        )}
      </div>
      {group === "Library" ? (
        <div className="cards">
          {list.map((l) => (
            <button
              className="panel lesson"
              key={l.id}
              onClick={() => open("lesson", l.id, "hotel" in l ? String(l.hotel) : undefined)}
            >
              <TrainingArtwork role={l.role} />
              <div className="pad">
                <small>
                  {l.role} · {count(l.steps.length, "step")}
                  {l.custom ? " · Property exercise" : ""}
                </small>
                <h2>{l.title}</h2>
                <p>{l.intro}</p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <Panel title={group === "Completed" ? "Passed exercises" : "Up next"}>
          <AssignmentRows
            list={assignments
              .filter((a) => (group === "Completed" ? !!a.passed : !a.passed))
              .sort((a, b) => a.due - b.due)}
          />
        </Panel>
      )}
    </div>
  )
}
export function PolicyRows({ list }: { list: Policy[] }) {
  const { hotel, open } = useApp()
  return list.length ? (
    <div className="rows">
      {list.map((p) => (
        <button className="row" key={p.id} onClick={() => open("policy", p.id, p.hotel)}>
          <span className="symbol positive">
            <BookOpen size={19} />
          </span>
          <span className="grow">
            <b>{p.title}</b>
            <small>
              {hotel(p.hotel)} · v{p.version} · {p.audience === "All" ? "All departments" : p.audience}
            </small>
          </span>
          <Tag tone={p.status === "Draft" ? "lilac" : p.status === "Approved" ? "positive" : ""}>
            {p.status}
          </Tag>
        </button>
      ))}
    </div>
  ) : (
    <Empty>No matching procedures.</Empty>
  )
}
function Knowledge() {
  const { s, manage, tab, go, open } = useApp(),
    [query, set] = useState("")
  const list = s.policies.filter(
    (p) =>
      p.status === (tab || "Approved") &&
      (p.title + " " + p.text).toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <div className="stack">
      <Heading title="Knowledge base" sub="Property procedures staff can use during a shift.">
        {manage && (
          <button className="btn primary" onClick={() => open("draft")}>
            <Plus size={17} />
            Add procedure
          </button>
        )}
      </Heading>
      <div className="spread wrap">
        {manage && (
          <Tabs
            list={["Approved", "Draft", "Archived"]}
            active={tab || "Approved"}
            set={(t) => go("Knowledge base", t)}
          />
        )}
        <input
          className="compact"
          type="search"
          aria-label="Search procedures"
          placeholder="Search procedures"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <Panel title={tab || "Approved"} n={list.length}>
        <PolicyRows list={list} />
      </Panel>
    </div>
  )
}
function Query({ q, onAsk, busy, latest }: { q: Ask; onAsk: (question: string) => void; busy: boolean; latest: boolean }) {
  const { s, open, go, send, manage, scope } = useApp()
  const doc = s.policies.find((x) => x.id === q.source && x.status === "Approved")
  const next: Record<string, string> = {
    brief: "Overview",
    shift: "Shifts",
    training: "Training",
    inbox: "Inbox",
    approval: "Approvals",
    team: "Team",
    myshift: "Shifts",
    mytraining: "Training",
    myreports: "Inbox",
  }
  return (
    <div className="chatPair">
      <div className="question">{q.question}</div>
      <div className="reply">
        <AssistantMark />
        <div className="grow stack">
          <div className="guide-speaker"><b>Stayline Guide</b><span>{q.source ? "Approved procedure" : ["reportdraft", "swapdraft"].includes(q.intent) ? "Review before sending" : "Workspace guidance"}</span></div>
          <p className="pre">{q.answer}</p>
          {doc && (
            <button
              className="source"
              onClick={() => open("policy", doc.id, doc.hotel, String(q.section))}
            >
              <BookOpen size={17} />
              {doc.title} · v{doc.version} · §{q.section}
            </button>
          )}
          <div className="actions">
            {["reportdraft", "swapdraft"].includes(q.intent) && (
              <button className="btn primary" onClick={() => open("report", undefined, q.hotel, undefined, q.intent === "swapdraft" ? "Shift support" : /broken|leak|maintenance|stuck|not working/i.test(q.question) ? "Maintenance" : "Manager assistance")}>
                {q.intent === "swapdraft" ? "Draft shift request" : "Review report form"}
              </button>
            )}
            {next[q.intent] && (
              <button
                className="btn"
                onClick={() => {
                  scope(q.hotel)
                  go(next[q.intent])
                }}
              >
                Open {next[q.intent].toLowerCase()}
              </button>
            )}
            {q.intent === "assign" && s.people.some((p) => p.id === q.member) && (
              <button
                className="btn"
                onClick={() => open("assign", q.lesson, q.hotel, undefined, q.member)}
              >
                Review assignment
              </button>
            )}
            {q.intent === "existing" && s.assignments.some((a) => a.id === q.lesson) && (
              <button className="btn" onClick={() => open("assignment", q.lesson, q.hotel)}>
                View assignment
              </button>
            )}
            {q.intent === "task" && (
              <button
                className="btn"
                onClick={() =>
                  open(
                    "task",
                    undefined,
                    q.hotel,
                    q.question
                      .replace(
                        /^(please )?(create|make|add|assign) (a )?(new )?(task )?(to |for |on |the |my |checklist[ :]+)*/i,
                        "",
                      )
                      .slice(0, 145),
                  )
                }
              >
                Review task
              </button>
            )}
            {doc && q.section && latest && (
              <button className="btn" disabled={busy} onClick={() => onAsk("Next step")}>Next step</button>
            )}
            {doc && manage && (
              <button className="btn" onClick={() => open("exercise", doc.id, doc.hotel, q.answer)}>
                Create exercise
              </button>
            )}
            {(["unknown", "policy", "report"].includes(q.intent) || q.rating === "Missed") && (
              <button
                className="btn"
                onClick={() =>
                  open(
                    "report",
                    undefined,
                    q.hotel,
                    q.question,
                    q.intent === "report" ? "Manager assistance" : "Policy question",
                  )
                }
              >
                Send to manager
              </button>
            )}
            <button
              className="icon"
              title="Helpful"
              aria-label="Helpful"
              aria-pressed={q.rating === "Helpful"}
              onClick={() =>
                send({ type: "rate", id: q.id, hotel: q.hotel, rating: "Helpful" }, "Feedback saved")
              }
            >
              <ThumbsUp size={16} />
            </button>
            <button
              className="icon"
              aria-label="Missed my question"
              title="Missed my question"
              aria-pressed={q.rating === "Missed"}
              onClick={() =>
                send({ type: "rate", id: q.id, hotel: q.hotel, rating: "Missed" }, "Feedback saved")
              }
            >
              <ThumbsDown size={16} />
            </button>
          </div>
          {latest && ["greeting", "help", "myshift", "mytraining", "myreports"].includes(q.intent) && (
            <div className="guide-followups" aria-label="Suggested follow-up questions">
              {["Show my shift checklist", "Show my training progress", "Show my reports"].map(question => (
                <button key={question} disabled={busy} onClick={() => onAsk(question)}>{question}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
function Assistant() {
  const { s, u, home, open, send, busy, enhanced, tab } = useApp()
  const [h, set] = useState(s.hotels.find((a) => a.id === tab)?.id || home),
    [q, text] = useState("")
  const [searching, setSearching] = useState(false)
  const history = s.queries
    .filter((x) => x.hotel === h)
    .slice(0, 20)
    .reverse()
  const tail = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = tail.current?.parentElement
    if (box && history.length) box.scrollTop = box.scrollHeight
  }, [history.at(-1)?.id, h, searching])
  const ask = async (question: string) => {
    if (!question.trim() || busy) return
    setSearching(true)
    try {
      const result = await send({ type: "ask", hotel: h, question })
      if (result) text((current) => current === question ? "" : current)
    } finally {
      setSearching(false)
    }
  }
  const trainee = s.people.find((p) => p.hotel === h && p.access === "Employee")
  const suggestions = [
    "Can a guest check in early?",
    "What needs attention today?",
    "Show my shift checklist",
    canManage(u)
      ? trainee
        ? "What should I teach " + trainee.name + "?"
        : "Who is overdue for training?"
      : "What practice do I have left?",
  ]
  return (
    <div className="stack chat">
      <Heading
        title="Stayline Guide"
        sub="Find approved answers, review a handover or plan the next training step."
      >
        {history.length > 0 && (
          <button
            aria-label="Clear conversation"
            title="Clear conversation"
            className="icon"
            onClick={() => open("clear", undefined, h)}
          >
            <Trash2 size={19} />
          </button>
        )}
        <select
          className="compact"
          value={h}
          aria-label="Ask about property"
          onChange={(e) => set(e.target.value)}
        >
          {s.hotels.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Heading>
      <section className="panel chatbox">
        <div className="messages">
          {!history.length && !searching ? (
            <div className="chatEmpty">
              <AssistantMark />
              <h2>What can I help with?</h2>
              <p className="guide-intro">Ask about a hotel procedure, a shift handover or a training assignment. I’ll check the records you can access.</p>
              <div className="suggestions">
                {suggestions.map((v) => (
                  <button key={v} className="btn" disabled={busy} onClick={() => ask(v)}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            history.map((a) => <Query key={a.id} q={a} onAsk={(question) => void ask(question)} busy={busy} latest={history.at(-1)?.id === a.id} />)
          )}
          {searching && (
            <div className="assistant-pending" role="status">
              <AssistantMark active />
              <span>Checking your property’s records<span className="search-dots" aria-hidden="true">…</span></span>
            </div>
          )}
          <div ref={tail} />
        </div>
        <div className="composer">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void ask(q)
            }}
          >
            <textarea
              aria-label="Your question"
              value={q}
              onChange={(e) => text(e.target.value)}
              maxLength={640}
              rows={2}
              placeholder="Ask about a policy, shift or training…"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  void ask(q)
                }
              }}
            />
            <button className="btn primary" aria-label="Send question" disabled={busy || !q.trim()}>
              <Send size={19} />
            </button>
          </form>
          <small>
            {enhanced ? "Approved procedure search is active. " : "Searches approved procedures and workspace records. "}
            Leave out guest names, payment details and contact information.
          </small>
        </div>
      </section>
    </div>
  )
}
function Reports() {
  const { s, open, hotel, isDemo, person } = useApp()
  const m = stats(s)
  function download() {
    const quote = (x: unknown) =>
      '"' +
      String(x)
        .replace(/^([=+@\-\t\r])/, "'$1")
        .replaceAll('"', '""') +
      '"'
    const rows = [
      [
        "Property",
        "Recorded",
        "Group",
        "Minutes to independence",
        "Manager assists",
        "Correct response",
      ],
      ...s.measures.map((x) => [
        hotel(x.hotel),
        new Date(x.at).toISOString(),
        x.group,
        x.minutes,
        x.assists,
        x.correct ? "Yes" : "No",
      ]),
    ]
    const a = document.createElement("a")
    a.href = URL.createObjectURL(
      new Blob([rows.map((row) => row.map(quote).join(",")).join("\r\n")], { type: "text/csv" }),
    )
    a.download = isDemo ? "stayline-sample.csv" : "stayline-pilot.csv"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  return (
    <div className="stack">
      <Heading
        title="Reports"
        sub={
          isDemo
            ? "Sample numbers for exploring the pilot. These aren’t measured outcomes."
            : "Compare staff learning and handover records across your properties."
        }
      >
        <button className="btn" disabled={!s.measures.length} onClick={download}>
          <FileDown size={17} />
          Export observations CSV
        </button>
        <button className="btn primary" onClick={() => open("measure")}>
          <Plus size={17} />
          Log observation
        </button>
      </Heading>
      <PilotInsights />
      <Panel title="Pilot comparison">
        <div className="pad">
          <p>
            Log one observation per trainee. Use the same scenario and success criteria in both groups.
          </p>
        </div>
        <div className="reportGrid">
          {["Baseline", "Opervia"].map((group) => {
            const list = s.measures.filter((x) => x.group === group),
              n = list.length
            const mean = (k: "minutes" | "assists" | "correct") =>
              n
                ? Math.round(
                    (list.reduce((sum, x) => sum + Number(x[k]), 0) * (k === "correct" ? 1000 : 10)) / n,
                  ) / 10
                : "–"
            return (
              <div key={group}>
                <h3>
                  {group === "Opervia" ? "Stayline" : group} <small>{count(n, "record")}</small>
                </h3>
                <div className="spread">
                  Average time to independence<b>{mean("minutes")} min</b>
                </div>
                <div className="spread">
                  Average manager assists<b>{mean("assists")}</b>
                </div>
                <div className="spread">
                  Correct responses<b>{mean("correct")}%</b>
                </div>
              </div>
            )
          })}
        </div>
      </Panel>
      <div className="grid2">
        <Panel title="What to work on">
          <BriefList />
        </Panel>
        <Panel title="Team progress">
          <div className="pad stack">
            <div className="spread">
              Exercises passed
              <b>
                {m.finished} / {s.assignments.length}
              </b>
            </div>
            <div className="spread">
              First attempt passes
              <b>
                {s.assignments.filter((a) => a.scores[0] === 100).length} /{" "}
                {s.assignments.filter((a) => a.scores.length).length}
              </b>
            </div>
            <div className="spread">
              Observed on shift
              <b>
                {s.assignments.filter((a) => a.signed).length} / {m.finished}
              </b>
            </div>
            <div className="spread">
              Issues resolved
              <b>
                {s.tickets.length - m.open.length} / {s.tickets.length}
              </b>
            </div>
          </div>
        </Panel>
      </div>
      <Panel title="Activity log">
        {s.audit.length ? (
          <div className="rows">
            {s.audit.slice(0, 60).map((a, i) => (
              <div className="row" key={i}>
                <Avatar p={person(a.by)} />
                <span className="grow">
                  <b>{a.text}</b>
                  <small>
                    {person(a.by)?.name || "Former team member"} · {hotel(a.hotel)}
                  </small>
                </span>
                <small>
                  {today(a.at)} · {time(a.at)}
                </small>
              </div>
            ))}
          </div>
        ) : (
          <Empty>Changes to this workspace will appear here.</Empty>
        )}
      </Panel>
    </div>
  )
}
export function BriefList() {
  const { s, open, go, manage } = useApp()
  const list = recommendations(s).filter((x) => manage || x.page !== "Knowledge base")
  return list.length ? (
    <div className="rows">
      {list.map((x) => (
        <button
          className="row"
          key={x.title}
          onClick={() => (x.source ? open("policy", x.source, x.hotel) : go(x.page))}
        >
          <span className="symbol positive">
            <Lightbulb size={19} />
          </span>
          <span className="grow">
            <b>{x.title}</b>
            <small>{x.description}</small>
          </span>
        </button>
      ))}
    </div>
  ) : (
    <Empty>No further recommendations right now.</Empty>
  )
}
export function Pages() {
  const { s, page, u, go, tab, open, manage } = useApp(),
    m = stats(s),
    [q, set] = useState("")
  switch (page) {
    case "Inbox": {
      const tickets = s.tickets.filter((x) =>
        tab === "Resolved" ? x.resolved : tab === "In progress" ? x.owner && !x.resolved : !x.resolved,
      )
      return (
        <div className="stack">
          <Heading title="Inbox" sub="Follow an issue from the first report to the manager’s reply.">
            <button className="btn primary" onClick={() => open("report")}>
              <Plus size={17} />
              Report issue
            </button>
          </Heading>
          <Tabs
            list={["Open", "In progress", "Resolved"]}
            active={tab || "Open"}
            set={(t) => go(page, t)}
          />
          <Panel>
            <ItemRows
              items={tickets.map((x) => ticketRow(s, x))}
              empty="There are no issues in this view."
            />
          </Panel>
        </div>
      )
    }
    case "Ask Stayline":
      return <Assistant />
    case "Shifts":
      return <Shifts />
    case "Team":
      return (
        <div className="stack">
          <Heading title="Team" sub="Check training, coverage and access by department.">
            {manage && (
              <button className="btn primary" onClick={() => open("invite")}>
                <UserPlus size={17} />
                Add team member
              </button>
            )}
          </Heading>
          <input
            type="search"
            placeholder="Search by name or department"
            aria-label="Find a team member"
            className="compact"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <Panel title="Staff" n={s.people.filter((p) => p.hotel).length}>
            <TeamRows
              people={s.people.filter(
                (p) => p.hotel && (p.name + " " + p.dept).toLowerCase().includes(q.toLowerCase()),
              )}
            />
          </Panel>
        </div>
      )
    case "Properties":
      return (
        <div className="stack">
          <Heading title="Properties" sub="Open a hotel to review its staff, procedures and training.">
            {u.access === "Owner" && (
              <button className="btn primary" onClick={() => open("hotel")}>
                <Plus size={17} />
                Add property
              </button>
            )}
          </Heading>
          <Panel>
            <PropertyRows detail />
          </Panel>
        </div>
      )
    case "Training":
      return <Training />
    case "Knowledge base":
      return <Knowledge />
    case "Approvals":
      return (
        <div className="stack">
          <Heading title="Approvals" sub="Verify a procedure or record what you observed on shift." />
          {manage && (
            <Panel title="Policy drafts" n={m.drafts.length}>
              <PolicyRows list={m.drafts} />
            </Panel>
          )}
          <Panel title="Training sign-offs">
            <AssignmentRows list={m.review.filter((a) => a.member !== u.id)} />
          </Panel>
        </div>
      )
    case "Reports":
      return <Reports />
    default:
      return <Overview />
  }
}
