"use client"
import { useState, useEffect } from "react"
import { Search, GraduationCap, Copy, FileUp, ShieldCheck } from "lucide-react"
import {
  stats,
  scopeState,
  type State,
  type Assignment,
  DAY,
  count,
  categories,
  lessonFor,
  handoverText,
} from "@/lib/model"
import { sections } from "@/lib/agent"
import { type Scenario, roles, cases } from "@/lib/cases"
import { Practice } from "./practice"
import {
  useApp,
  ModalShell,
  Form,
  Field,
  Select,
  CheckField,
  PropertyField,
  Panel,
  Empty,
  Tag,
  ItemRows,
  attention,
  Avatar,
  Photo,
  time,
  today,
  relative,
  status,
} from "./ui"
import { BriefList, AssignmentRows, Checklist, TeamRows } from "./pages"
import { isRemembered, signOut, memberFetch } from "./access"
import { googleToken } from "@/lib/firebase-client"
import { extract } from "@/lib/import"
function Account() {
  const { isDemo, u, switchUser, connect, all, hotel, open } = useApp()
  const [choices, set] = useState<State["people"]>([])
  useEffect(() => {
    if (isDemo)
      try {
        const d = JSON.parse(localStorage.getItem("opervia.v4")!) as State
        set(d.people.filter((x) => !x.archived && x.account))
      } catch {}
  }, [isDemo])
  return (
    <ModalShell title={isDemo ? "Demo mode" : "Hotel workspace"}>
      <div className="line">
        <Avatar p={u} size={46} />
        <div>
          <b>{u.name}</b>
          <small>
            {u.access} · {hotel(u.hotel)}
          </small>
        </div>
      </div>
      {isDemo ? (
        <>
          <p>
            Explore four sample hotels. Demo changes stay in this browser. Use fictional information
            only.
          </p>
          <Select
            name="user"
            label="View demo as"
            list={(choices.length ? choices : all.people).map((p) => [
              p.id,
              p.name + " · " + p.access + (p.access === "Owner" ? "" : " · " + p.dept),
            ])}
            value={u.id}
            change={(id) => switchUser(id)}
          />
          <div className="actions">
            {[
              ["o", "Owner"],
              ["m1", "Manager"],
              ["m2", "Supervisor"],
              ["m0", "Employee"],
            ]
              .filter(([id]) => choices.some((c) => c.id === id))
              .map(([id, x]) => (
                <button
                  className={"btn " + (u.id === id ? "active" : "")}
                  key={id}
                  onClick={() => switchUser(id)}
                >
                  {x}
                </button>
              ))}
          </div>
          <hr />
          <h3>Ready to use your own procedures?</h3>
          <p>Open a separate workspace with your signed-in account. Sample data stays here.</p>
          <a className="btn primary" href="/">
            <ShieldCheck size={18} />
            Open hotel workspace
          </a>
        </>
      ) : (
        <>
          <p>
            Changes in this workspace are saved for your team. Each person uses their own Stayline sign-in
            and a single-use team invitation.
          </p>
          <button className="btn" onClick={() => open("profile")}>Edit display name</button>
          <button className="btn" onClick={() => open("delete-account")}>Delete account</button>
          <button className="btn primary" onClick={() => connect({ type: "read", refresh: true })}>
            Refresh workspace
          </button>
          <button className="btn" onClick={() => void signOut()}>
            Sign out
          </button>
          <small>
            {isRemembered()
              ? "This browser remembers your sign-in for up to 30 days. Sign out to forget this device."
              : "This tab signs out after 45 minutes without a server request. Sign out before sharing this computer."}
          </small>
        </>
      )}
    </ModalShell>
  )
}
function DeleteAccount() {
  const { u, all, fail } = useApp()
  const [method, setMethod] = useState("password")
  const [working, setWorking] = useState(false)
  const managers = all.people.filter(p => p.id !== u.id && p.access === "Manager" && p.active && !p.archived)
  const owner = u.access === "Owner"
  async function submit(d: Record<string, string>) {
    if (working || d.confirm !== "DELETE") return fail("Type DELETE to confirm.")
    setWorking(true)
    try {
      const proof = method === "google" ? { token: await googleToken() } : { password: d.password }
      const response = await memberFetch("/api/account/delete", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...proof, confirm: d.confirm, successor: d.successor }),
      })
      const result = await response.json() as { ok?: boolean; error?: string }
      if (!response.ok || !result.ok) throw Error(result.error || "Couldn’t delete your account.")
      await signOut()
    } catch (e) { fail(e instanceof Error ? e.message : "Couldn’t delete your account.") }
    finally { setWorking(false) }
  }
  return (
    <ModalShell title="Delete your account">
      <p>This permanently removes your Stayline sign-in. Hotel records and historical activity remain with the workspace. You can register the same email again, but a manager must invite the new account to rejoin.</p>
      {owner && !managers.length ? (
        <p>As owner, you must first invite an active manager to take ownership. Return here after they have joined.</p>
      ) : (
        <Form submit="Delete account permanently" danger disabled={working} onSave={submit}>
          {owner && <Select name="successor" label="Transfer ownership to" list={managers.map(p => [p.id, p.name])} />}
          <Select name="method" label="Confirm your sign-in with" list={[["password", "Stayline password"], ["google", "Linked Google account"]]} value={method} change={setMethod} />
          {method === "password" && <Field name="password" label="Stayline password" type="password" max={256} />}
          <Field name="confirm" label="Type DELETE to confirm" max={6} />
          <small>End any active shifts before deleting your account.</small>
        </Form>
      )}
    </ModalShell>
  )
}
function Find() {
  const { s, u, go, open, manage, lead, hotel } = useApp(),
    [q, set] = useState("")
  const needle = q.trim().toLowerCase()
  const entries = [
    ...[
      "Overview",
      "Ask Stayline",
      "Inbox",
      "Shifts",
      "Training",
      "Knowledge base",
      ...(lead ? ["Team", "Approvals"] : []),
      ...(manage ? ["Reports", "Properties"] : []),
    ].map((title) => ({ title: title === "Ask Stayline" ? "Ask Pip" : title, sub: "Workspace", fn: () => go(title) })),
    ...s.hotels.map((h) => ({ title: h.name, sub: h.city, fn: () => open("property", h.id, h.id) })),
    ...s.people
      .filter((p) => p.hotel)
      .map((p) => ({
        title: p.name,
        sub: p.dept + " · " + hotel(p.hotel),
        fn: () => open("person", p.id, p.hotel),
      })),
    ...s.tickets.map((t) => ({
      title: t.title,
      sub: "Issue · " + hotel(t.hotel),
      fn: () => open("ticket", t.id, t.hotel),
      body: t.text,
    })),
    ...s.policies
      .filter((p) => p.status !== "Archived")
      .map((p) => ({
        title: p.title,
        sub: p.status + " · " + hotel(p.hotel),
        fn: () => open("policy", p.id, p.hotel),
        body: p.text,
      })),
    ...[...cases, ...s.lessons]
      .filter((x) => lead || x.role === u.dept)
      .map((l) => ({ title: l.title, sub: "Training · " + l.role, fn: () => open("lesson", l.id) })),
  ]
  const match = entries.filter((x) =>
    (x.title + " " + x.sub + " " + ("body" in x ? x.body : "")).toLowerCase().includes(needle),
  )
  return (
    <ModalShell title="Search workspace">
      <input
        autoFocus
        placeholder="Search properties, people, policies and issues"
        type="search"
        aria-label="Search"
        value={q}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") match[0]?.fn()
        }}
      />
      {match.length ? (
        <div className="rows">
          {match.slice(0, 24).map((x, i) => (
            <button key={i} className="row" onClick={x.fn}>
              <Search size={16} />
              <span>
                <b>{x.title}</b>
                <small>{x.sub}</small>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <Empty>No results in this view.</Empty>
      )}
    </ModalShell>
  )
}
function People() {
  const { pop, all, u, manage, lead, open, person, hotel, send, scope, go, home, isDemo, toast } =
    useApp()
  const { kind, id, text, extra } = pop!,
    h = pop!.hotel || home
  const prop = all.hotels.find((x) => x.id === h)!,
    p = person(id)
  if (kind === "hotel")
    return (
      <ModalShell title={id ? "Edit property" : "Add property"}>
        <Form
          submit={id ? "Save property" : "Add property"}
          onSave={(d) => send({ ...d, type: "hotel", id }, id ? "Property updated" : String(d.name).trim() + " added. Open Team to invite staff.")}
        >
          <Field name="name" label="Property name" max={60} value={id ? prop.name : ""} focus />
          <Field
            name="city"
            label="City and state"
            max={60}
            value={id ? prop.city : ""}
            placeholder="Durham, NC"
          />
        </Form>
      </ModalShell>
    )
  if (kind === "property") {
    const local = scopeState(all, h),
      m = stats(local)
    return (
      <ModalShell title={prop.name}>
        <div className="line">
          <Photo h={prop} />
          <div>
            <b>{prop.city}</b>
            <small>
              {m.on.length} on shift · {count(m.open.length, "open issue")} ·{" "}
              {m.rate == null ? "No training yet" : m.rate + "% trained"}
            </small>
          </div>
        </div>
        <div className="actions">
          <button
            className="btn primary"
            onClick={() => {
              scope(h)
              go("Overview")
            }}
          >
            View overview
          </button>
          <button className="btn" onClick={() => go("Ask Stayline", h)}>
            Ask Pip
          </button>
          {u.access === "Owner" && (
            <button className="btn" onClick={() => open("hotel", h, h)}>
              Edit property
            </button>
          )}
        </div>
        {lead && (
          <Panel title="Hotel team">
            <TeamRows people={local.people.filter((p) => p.hotel)} />
          </Panel>
        )}
        <button
          className="btn"
          onClick={() => {
            scope(h)
            go("Knowledge base")
          }}
        >
          See procedures
        </button>
      </ModalShell>
    )
  }
  if (kind === "invite")
    return (
      <ModalShell title="Add team member">
        <Form
          submit={isDemo ? "Add to demo" : "Create invitation"}
          onSave={(d) => send({ ...d, type: "invite" }, isDemo ? "Team member added" : "")}
        >
          <Field label="Full name" name="name" focus max={55} />
          <PropertyField h={h} />
          <div className="two">
            <Select
              label="Access"
              name="access"
              list={["Employee", "Supervisor", ...(u.access === "Owner" ? ["Manager"] : [])]}
            />
            <Select name="dept" label="Department" list={[...roles]} />
          </div>
          <Select
            label="First week training"
            name="path"
            list={[
              ["full", "New to the role · 4 exercises"],
              ["short", "Returning staff · 2 refreshers"],
            ]}
          />
          <small>
            Supervisors coach their department. Managers review procedures and staff across this hotel. A
            new team member gets seven days to complete the exercises.
          </small>
        </Form>
      </ModalShell>
    )
  if (kind === "code")
    return (
      <ModalShell title="Invitation ready">
        <p>
          Share this code privately with {extra}. It works once and expires in seven days. Their role and
          property are already assigned.
        </p>
        <label>
          Invitation code
          <input readOnly value={text} onFocus={(e) => e.target.select()} />
        </label>
        <button
          className="btn primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text!)
              toast("Code copied")
            } catch {
              toast("Select the invitation code and copy it manually.")
            }
          }}
        >
          <Copy size={17} />
          Copy code
        </button>
        <button
          className="btn"
          onClick={async () => {
            try {
              const url = window.location.origin + "/?signup=1"
              await navigator.clipboard.writeText(
                "You’re invited to Stayline. Create an account at " +
                  url +
                  " or sign in if you already have one. Save your recovery key, choose Join a team and enter this private code within seven days.\n\n" +
                  text,
              )
              toast("Invitation copied")
            } catch {
              toast("Copy the code above and share the Stayline link separately.")
            }
          }}
        >
          <Copy size={17} /> Copy invitation with link
        </button>
        <p>
          They can create an Stayline account with their email, save the recovery key and choose{" "}
          <b>Join a team</b>.
        </p>
      </ModalShell>
    )
  if (!p) return null
  if (kind === "archive")
    return (
      <ModalShell title="Remove access?">
        <p>
          {p.name} will lose workspace access and any outstanding training. Previous shift reports will
          be kept.
        </p>
        <button
          className="btn danger"
          onClick={() => send({ type: "archive", id, hotel: h }, "Access removed")}
        >
          Remove team member
        </button>
      </ModalShell>
    )
  return (
    <ModalShell title={p.name}>
      <div className="line">
        <Avatar p={p} size={52} />
        <div>
          <b>
            {p.dept} · {p.access}
          </b>
          <small>
            {hotel(h)} · {p.active ? "Active" : "Invited"}
          </small>
        </div>
      </div>
      {lead && (
        <div className="actions">
          <button className="btn primary" onClick={() => open("assign", undefined, h, undefined, p.id)}>
            Assign training
          </button>
          {manage && !p.active && (u.access === "Owner" || p.access !== "Manager") && (
            <button className="btn" onClick={() => send({ type: "reissue", id, hotel: h })}>
              Replace invite code
            </button>
          )}
        </div>
      )}
      <Panel title="Training record">
        <AssignmentRows list={all.assignments.filter((a) => a.member === p.id && !a.retired)} />
      </Panel>
      {manage && u.id !== p.id && (u.access === "Owner" || p.access !== "Manager") && (
        <button className="link red" onClick={() => open("archive", p.id, h)}>
          Remove access
        </button>
      )}
    </ModalShell>
  )
}
function Issue() {
  const { pop, all, u, lead, manage, home, person, hotel, open, send, now } = useApp()
  const { kind, id, text, extra } = pop!,
    h = pop!.hotel || home
  if (kind === "report")
    return (
      <ModalShell title="Report an issue">
        <Form
          submit="Send to inbox"
          onSave={(d) => send({ ...d, type: "report", urgent: !!d.urgent }, "Added to the hotel inbox")}
        >
          <PropertyField h={h} />
          <Select name="category" label="Category" list={categories} value={extra} />
          <Field name="title" label="Subject" focus value={text?.slice(0, 90)} />
          <Field
            name="text"
            label="What happened?"
            lines={4}
            value={text}
            max={1600}
            placeholder="Include what you’ve tried and what you need."
          />
          <CheckField name="urgent">Flag for immediate attention</CheckField>
          <small>
            Reports go to the hotel inbox. Use your hotel’s emergency process for an immediate threat.
            Leave out guest names and payment details.
          </small>
        </Form>
      </ModalShell>
    )
  const t = all.tickets.find((x) => x.id === id)!
  return (
    <ModalShell title={t.title}>
      <div className="line">
        <Avatar p={person(t.by)} />
        <div className="grow">
          <b>{person(t.by)?.name || "Team member"}</b>
          <small>
            {hotel(h)} · {relative(t.at, now)}
          </small>
        </div>
        <Tag tone={t.resolved ? "positive" : t.urgent ? "rose" : "blue"}>
          {t.resolved ? "Resolved" : t.urgent ? "Urgent" : t.type}
        </Tag>
      </div>
      <p className="pre note">{t.text}</p>
      {t.owner && !t.resolved && <small>In progress · {person(t.owner)?.name || "Shift lead"}</small>}
      {t.resolved ? (
        <>
          <div>
            <b>{person(t.responder)?.name || "Manager"} replied</b>
            <small>
              {today(t.resolved)} · {time(t.resolved)}
            </small>
          </div>
          <p className="pre">{t.reply}</p>
          {manage && (
            <button className="btn primary" onClick={() => open("exercise", t.id, h)}>
              <GraduationCap size={18} />
              Turn into exercise
            </button>
          )}
        </>
      ) : lead ? (
        <>
          {t.owner !== u.id && (
            <button
              className="btn"
              onClick={() => send({ type: "claim", id, hotel: h }, "Assigned to you", true)}
            >
              {t.owner ? "Take over" : "Assign to me"}
            </button>
          )}
          <Form
            submit="Reply and resolve"
            onSave={(d) => send({ ...d, type: "resolve", id, hotel: h }, "Reply saved to the issue")}
          >
            <Field
              name="reply"
              label="Reply to staff"
              max={1200}
              lines={4}
              placeholder="What should they do, and what did you confirm?"
            />
          </Form>
        </>
      ) : (
        <p>Your shift lead can reply here. Refresh the workspace to check for updates.</p>
      )}
    </ModalShell>
  )
}
function Draft() {
  const { pop, all, send } = useApp(),
    p = all.policies.find((x) => x.id === pop!.id)
  const [text, set] = useState(p?.text || ""),
    [name, fileName] = useState(p?.origin || ""),
    [working, loading] = useState(false),
    [error, fail] = useState("")
  async function upload(f: File) {
    loading(true)
    fail("")
    try {
      set(await extract(f))
      fileName(f.name.slice(0, 150))
    } catch (err) {
      fail(err instanceof Error ? err.message : "Unable to read the document. Paste the text instead.")
    } finally {
      loading(false)
    }
  }
  return (
    <ModalShell title={!p ? "Add procedure" : p.status === "Draft" ? "Edit draft" : "New version"}>
      <Form
        submit="Save for approval"
        disabled={working}
        onSave={(d) =>
          send(
            {
              ...d,
              type: "draft",
              id: p?.status === "Draft" ? p.id : undefined,
              hotel: p?.hotel || d.hotel,
              origin: name,
              text,
            },
            "Draft saved in Approvals",
          )
        }
      >
        {!p ? (
          <PropertyField h={pop!.hotel} />
        ) : (
          <small>
            {all.hotels.find((h) => h.id === p.hotel)?.name} · Editing a new draft preserves the current
            version until approval.
          </small>
        )}
        <Field
          name="title"
          label="Procedure title"
          max={100}
          value={p?.title}
          placeholder="Early check-in"
          focus
        />
        <Select
          name="audience"
          label="Available to"
          list={[["All", "All departments"], ...roles]}
          value={p?.audience}
        />
        <label className="upload">
          <FileUp size={18} />
          {working ? "Reading…" : name || "Import PDF, DOCX, TXT or Markdown"}
          <input
            type="file"
            disabled={working}
            accept=".pdf,.docx,.txt,.md"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void upload(f)
              e.target.value = ""
            }}
          />
        </label>
        {error && (
          <small role="alert" className="red">
            {error}
          </small>
        )}
        <label>
          Procedure text
          <textarea
            rows={7}
            required
            value={text}
            onChange={(e) => set(e.target.value)}
            maxLength={40000}
            placeholder="Paste the exact steps for this hotel or import a document above."
          />
        </label>
        <small>
          Only the extracted text and file name are saved. Check the wording before approval. Remove
          guest information and credentials.
        </small>
      </Form>
    </ModalShell>
  )
}
function PolicyDetail() {
  const { pop, all, hotel, person, send, open, manage } = useApp()
  const { id, kind, text } = pop!,
    p = all.policies.find((x) => x.id === id)!
  const h = p.hotel
  if (kind === "retire")
    return (
      <ModalShell title="Withdraw procedure?">
        <p>
          Staff won’t see “{p.title}” in the knowledge base or new answers. Managers can still review
          archived versions.
        </p>
        <button
          className="btn danger"
          onClick={() => send({ type: "retire", id, hotel: h }, "Procedure archived")}
        >
          Archive procedure
        </button>
      </ModalShell>
    )
  if (kind === "approve")
    return (
      <ModalShell title="Publish procedure?">
        <p>
          Version {p.version} of “{p.title}” will be available at {hotel(h)} to{" "}
          {p.audience === "All" ? "all departments" : p.audience}. Any approved version with the same
          name will be archived.
        </p>
        <Form
          submit="Approve and publish"
          onSave={() => send({ type: "approve", id, hotel: h }, "Procedure approved")}
        >
          <CheckField required name="confirm">
            I checked this wording against the hotel’s policy.
          </CheckField>
        </Form>
      </ModalShell>
    )
  const parts = sections(p),
    i = Number(text) - 1
  return (
    <ModalShell title={p.title}>
      <div className="spread">
        <small>
          {hotel(h)} · v{p.version} · {p.audience === "All" ? "All departments" : p.audience}
        </small>
        <Tag tone={p.status === "Approved" ? "positive" : "lilac"}>{p.status}</Tag>
      </div>
      {parts[i] && parts.length > 1 && (
        <div className="note">
          §{i + 1} · {parts[i]}
        </div>
      )}
      <div className="procedure">
        {parts.map((part, k) => (
          <p key={k} className={i === k ? "highlight" : ""}>
            <span>§{k + 1}</span> {part}
          </p>
        ))}
      </div>
      <small>
        {p.origin ? p.origin + " · " : ""}Saved {today(p.at)}
        {person(p.by) ? " by " + person(p.by)?.name : ""}
      </small>
      {manage && (
        <div className="actions">
          {p.status === "Draft" && (
            <button className="btn primary" onClick={() => open("approve", id, h)}>
              Approve
            </button>
          )}
          {p.status === "Approved" && (
            <button
              className="btn primary"
              onClick={() => open("exercise", id, h, parts[i] || parts[0])}
            >
              Create exercise
            </button>
          )}
          <button className="btn" onClick={() => open("draft", id, h)}>
            {p.status === "Draft" ? "Edit draft" : "New version"}
          </button>
          {p.status !== "Archived" && (
            <button className="btn" onClick={() => open("retire", id, h)}>
              Archive
            </button>
          )}
        </div>
      )}
    </ModalShell>
  )
}
function ShiftDialog() {
  const { pop, all, open, send, person, u, home, hotel } = useApp(),
    { kind, id, text } = pop!
  const h = pop!.hotel || home,
    shift = all.shifts.find((x) => x.id === id),
    active = all.shifts.filter((x) => !x.end && x.hotel === h)
  if (kind === "start")
    return (
      <ModalShell title="Start a shift">
        <Form submit="Start shift" onSave={(d) => send({ type: "start", ...d }, "Shift started")}>
          <PropertyField h={h} />
          <p>Your {u.dept.toLowerCase()} checklist will be ready when you start.</p>
        </Form>
      </ModalShell>
    )
  if (kind === "task")
    return (
      <ModalShell title="Add a task">
        {active.length ? (
          <Form
            submit="Add to checklist"
            onSave={(d) => send({ ...d, type: "task", hotel: h }, "Task added to shift")}
          >
            <Select
              name="id"
              label={"On shift · " + hotel(h)}
              list={active.map((x) => [x.id, person(x.member)?.name || "My shift"])}
              value={id}
            />
            <Field name="text" label="Task" value={text} max={145} focus />
          </Form>
        ) : (
          <>
            <p>No active shifts here yet.</p>
            <button className="btn" onClick={() => open("start", undefined, h)}>
              Start a shift
            </button>
          </>
        )}
      </ModalShell>
    )
  if (!shift) return null
  if (kind === "shift")
    return (
      <ModalShell title={shift.end ? "Shift handover" : "Shift checklist"}>
        <div className="line">
          <Avatar p={person(shift.member)} />
          <div>
            <b>{person(shift.member)?.name || "Previous shift"}</b>
            <small>
              {hotel(h)} · {today(shift.start)} · {time(shift.start)}
              {shift.end ? " to " + time(shift.end) : ""}
            </small>
          </div>
        </div>
        {shift.end ? (
          <>
            <p className="pre note">{shift.handover}</p>
            {shift.member === u.id && (
              <button className="btn" onClick={() => open("edit", id, h)}>
                Edit handover
              </button>
            )}
          </>
        ) : (
          <Checklist shift={shift} />
        )}
      </ModalShell>
    )
  const notes = kind === "note",
    edit = kind === "edit"
  return (
    <ModalShell title={notes ? "Shift notes" : edit ? "Edit handover" : "End shift"}>
      <Form
        submit={notes ? "Save notes" : edit ? "Save handover" : "Share handover and end shift"}
        onSave={(d) =>
          send({ ...d, type: kind, id, hotel: h }, notes ? "Notes saved" : "Handover shared")
        }
      >
        <Field
          label={notes ? "Notes for this shift" : "Handover for the next shift"}
          name="text"
          value={notes ? shift.notes : edit ? shift.handover : handoverText(all, shift)}
          lines={7}
          max={notes ? 1200 : 3500}
          optional={notes}
        />
        <small>
          {notes
            ? "Notes are included in your handover draft."
            : "Review this summary before sharing it with this department and management."}{" "}
          Leave out private guest details.
        </small>
      </Form>
    </ModalShell>
  )
}
function Exercise() {
  const { pop, all, send, person } = useApp()
  const source = all.policies.find((x) => x.id === pop!.id),
    issue = all.tickets.find((x) => x.id === pop!.id)
  const correct = issue?.reply || pop!.text || "",
    dept =
      person(issue?.by)?.dept || (source?.audience !== "All" ? source?.audience : roles[0]) || roles[0]
  const title = (issue?.title || source?.title || "").slice(0, 95)
  return (
    <ModalShell title="Create exercise">
      <Form
        submit="Publish exercise"
        onSave={(d) =>
          send(
            {
              ...d,
              type: "exercise",
              hotel: source?.hotel || issue?.hotel || d.hotel,
              assign: !!d.assign,
            },
            "Exercise published to Training",
          )
        }
      >
        {source || issue ? (
          <div className="note">
            Review the draft from {source ? "“" + source.title + "”" : "the manager’s reply"}. Remove
            guest details and make the other choices plausible.
          </div>
        ) : (
          <PropertyField h={pop!.hotel} />
        )}
        <Select label="Department" name="dept" list={[...roles]} value={dept} />
        <Field name="title" label="Title" value={title} max={95} />
        <Field
          name="intro"
          label="Scenario"
          value={
            issue?.text ||
            (title
              ? "A colleague asks about " +
                title.toLowerCase() +
                ". How would you explain the next step?"
              : "")
          }
          lines={3}
          max={1600}
        />
        <Field name="correct" label="Correct response" value={correct} lines={3} max={1500} />
        <Field
          name="other"
          max={320}
          label="Alternative response"
          value={title ? "Promise an exception now and confirm the details later." : ""}
        />
        <Field
          name="third"
          max={320}
          label="Another alternative"
          value={
            title ? "Use the same process as the last hotel without checking the local procedure." : ""
          }
        />
        <Field
          name="why"
          label="Coaching after the answer"
          lines={3}
          max={1500}
          value={correct ? "The team should follow this confirmed procedure. " + correct : ""}
        />
        <Field
          name="watch"
          label="What should the supervisor observe?"
          max={420}
          value={
            title
              ? "Explain the procedure in your own words and confirm the next step with the guest."
              : ""
          }
        />
        <CheckField name="assign">Assign to everyone in this department for next week</CheckField>
        <CheckField required name="publish">
          I’ve verified the scenario and all three choices.
        </CheckField>
      </Form>
    </ModalShell>
  )
}
function Assign() {
  const { pop, all, u, manage, home, send, person } = useApp(),
    p = person(pop!.extra)
  const [h, setH] = useState(pop!.hotel || home)
  const list = [...cases, ...all.lessons.filter((l) => l.hotel === h)].filter(
    (l) => (manage || l.role === u.dept) && (!p || l.role === p.dept),
  )
  const [id, set] = useState(pop!.id || list[0]?.id)
  const l = list.find((x) => x.id === id) || list[0]
  const people = all.people.filter((x) => x.hotel === h && x.dept === l?.role)
  return (
    <ModalShell title="Assign training">
      <Form
        submit="Assign exercise"
        disabled={!people.length}
        onSave={(d) => send({ ...d, type: "assign", hotel: h }, "Exercise assigned")}
      >
        {!p && <PropertyField h={h} change={setH} />}
        <Select
          label="Exercise"
          name="lesson"
          list={list.map((l) => [l.id, l.role + " · " + l.title])}
          value={l?.id}
          change={set}
          key={h}
        />
        <Select
          key={h + l?.id}
          label="Assign to"
          name="member"
          list={[
            ["all", "Everyone in " + l?.role + " (" + people.length + ")"],
            ...people.map((x) => [x.id, x.name] as [string, string]),
          ]}
          value={p?.id || "all"}
        />
        {!people.length && <small>Add a team member in this department first.</small>}
        <Field name="days" type="number" label="Due in days" min={1} limit={90} value={7} />
      </Form>
    </ModalShell>
  )
}
function Lesson() {
  const { pop, all, u, lead, person, hotel, open, send, now } = useApp(),
    { id, kind } = pop!
  const a = all.assignments.find((a) => a.id === id),
    l = lessonFor(all, a?.lesson || id!),
    h = a?.hotel || ("hotel" in l ? String(l.hotel) : pop!.hotel)
  if (kind === "practice") return <Practice a={a} l={l} />
  const mine = a?.member === u.id
  return (
    <ModalShell title={l.title}>
      {a ? (
        <>
          <div className="line">
            <Avatar p={person(a.member)} />
            <div className="grow">
              <b>{person(a.member)?.name || "Former staff"}</b>
              <small>
                {hotel(a.hotel)} · Due {today(a.due)}
              </small>
            </div>
            <Tag tone={a.passed ? "positive" : "amber"}>{status(a)}</Tag>
          </div>
          <small>
            {a.scores.length
              ? "Attempts · " + a.scores.map((x) => x + "%").join(", ")
              : "No attempts yet"}
          </small>
        </>
      ) : (
        <small>
          {l.role} · {count(l.steps.length, "step")}
        </small>
      )}
      <p>{l.intro}</p>
      {a?.draft?.length ? (
        <Tag tone="blue">
          In progress · {a.draft.length} of {l.steps.length} decisions saved
        </Tag>
      ) : null}
      {!!a?.workflows?.length && (
        <div className="note">
          <b>Workflow practice</b>
          <p>
            {a.workflows.length} {a.workflows.length === 1 ? "run" : "runs"} · Latest sequence score{" "}
            {a.workflows[a.workflows.length - 1].score}%
          </p>
        </div>
      )}
      {!!a?.missed?.length && (
        <div className="note">
          <b>Practice next</b>
          {a.missed.map((i) => (
            <p key={i}>{l.steps[i].tip}</p>
          ))}
        </div>
      )}
      <div className="note">
        <b>On shift</b>
        <br />
        {l.watch}
      </div>
      {a?.signed && (
        <>
          <p>{a.observation}</p>
          <small>
            Signed off by {person(a.coach)?.name || "a manager"} on {today(a.signed)} · Follow-up{" "}
            {today(a.signed + 7 * DAY)}
          </small>
        </>
      )}
      {a?.reviewed && <p>Follow-up · {a.followup}</p>}
      {a?.passed &&
        lead &&
        !mine &&
        !a.retired &&
        !a.reviewed &&
        (!a.signed || a.signed + 7 * DAY <= now) && (
          <Form
            submit={a.signed ? "Record follow-up" : "Sign off"}
            onSave={(d) => send({ ...d, id, hotel: h, type: "observe" }, "Observation saved")}
          >
            <Field lines={4} label="What did you observe?" name="text" max={800} />
            <CheckField required name="confirm">
              I observed this skill on shift.
            </CheckField>
          </Form>
        )}
      {(!a || (mine && !a.passed)) && (
        <button className="btn primary" onClick={() => open("practice", id, h)}>
          Start practice
        </button>
      )}
      {!a && lead && (
        <button className="btn" onClick={() => open("assign", l.id, h)}>
          Assign exercise
        </button>
      )}
    </ModalShell>
  )
}
export function Dialogs() {
  const { pop, open, go, s, u, manage, now, home, send, connect, isDemo, enhanced, switchUser, hotel } =
    useApp()
  const { kind } = pop!,
    h = pop!.hotel || home,
    m = stats(s)
  switch (kind) {
    case "account":
      return <Account />
    case "search":
      return <Find />
    case "brief":
      return (
        <ModalShell title="Daily briefing">
          <small>
            {today(now, { weekday: "long", month: "long", day: "numeric" })} ·{" "}
            {s.hotels.length === 1 ? s.hotels[0].name : "All properties"}
          </small>
          <p>
            {count(m.on.length, "person", "people")} on shift. {count(m.open.length, "issue")} open,{" "}
            {m.open.filter((x) => x.urgent).length} urgent. The team has passed {m.finished} of{" "}
            {s.assignments.length} exercises.
          </p>
          <Panel title="Next steps">
            <BriefList />
          </Panel>
          <Panel title="Coverage">
            {s.hotels.map((h) => (
              <div className="row" key={h.id}>
                <Photo h={h} />
                <div className="grow">
                  <b>{h.name}</b>
                  <small>
                    {m.on.filter((x) => x.hotel === h.id).length} on shift ·{" "}
                    {count(m.open.filter((x) => x.hotel === h.id).length, "open issue")}
                  </small>
                </div>
              </div>
            ))}
          </Panel>
          <button className="btn primary" onClick={() => go("Shifts", "Handovers")}>
            Read handovers
          </button>
        </ModalShell>
      )
    case "notifications":
      return (
        <ModalShell title="Needs attention">
          <ItemRows items={attention(s, u)} />
        </ModalShell>
      )
    case "settings":
      return (
        <ModalShell title="Settings">
          <div className="line">
            <Avatar p={u} />
            <div>
              <b>{u.name}</b>
              <small>
                {u.access} · {isDemo ? "Demo mode" : "Hotel workspace"}
              </small>
            </div>
          </div>
          <button className="btn" onClick={() => open("account")}>
            Account and workspace
          </button>
          <h3>How answers work</h3>
          <p>
            {enhanced
              ? "Claude can rank candidate excerpts using the question and matching text."
              : "Stayline searches approved procedures by phrase and topic."}{" "}
            Answers quote the selected hotel’s text. Only people with the right access can publish
            procedures, assign training or close reports.
          </p>
          <small>
            Times use Eastern Time.{" "}
            {isDemo
              ? "This demo is saved locally."
              : "Use Refresh workspace to see the latest staff updates."}
          </small>
          {manage && (
            <button className="btn" onClick={() => go("Properties")}>
              Manage properties
            </button>
          )}
          {isDemo && (
            <button className="link red" onClick={() => open("reset")}>
              Reset demo data
            </button>
          )}
        </ModalShell>
      )
    case "reset":
      return (
        <ModalShell title="Reset this demo?">
          <p>
            This replaces local demo activity with the four original sample hotels. Your signed-in
            workspace stays unchanged.
          </p>
          <button className="btn danger" onClick={() => switchUser("o", true)}>
            Reset demo
          </button>
        </ModalShell>
      )
    case "profile":
      return (
        <ModalShell title="Edit display name">
          <Form submit="Save name" onSave={(d) => send({ type: "profile", name: d.name }, "Display name updated")}>
            <Field name="name" label="Your display name" value={u.name} max={55} focus />
          </Form>
        </ModalShell>
      )
    case "delete-account":
      return <DeleteAccount />
    case "create":
      return (
        <ModalShell title="Set up your first hotel">
          <Form submit="Create workspace" onSave={(d) => connect({ ...d, type: "create" })}>
            <Field name="name" label="Your full name" max={55} focus />
            <Field name="property" label="Hotel name" max={60} />
            <Field name="city" label="City and state" max={60} />
            <small>
              You’ll be the portfolio owner. Approve your procedures before staff use them. Keep guest
              and payment data in your hotel’s existing system.
            </small>
          </Form>
        </ModalShell>
      )
    case "join":
      return (
        <ModalShell title="Join a team">
          <Form submit="Join workspace" onSave={(d) => connect({ ...d, type: "join" })}>
            <Field name="code" label="Invitation code" focus />
            <small>Use the single-use code your manager shared with you.</small>
          </Form>
        </ModalShell>
      )
    case "clear":
      return (
        <ModalShell title="Clear conversation?">
          <p>This removes your saved questions and answers for {hotel(h)}.</p>
          <button
            className="btn danger"
            onClick={() => send({ type: "clear", hotel: h }, "Conversation cleared")}
          >
            Clear conversation
          </button>
        </ModalShell>
      )
    case "feedback":
      return (
        <ModalShell title="Rate the pilot">
          <p>
            How useful has Stayline been for your work? Your rating is recorded with your workspace ID and
            role.
          </p>
          <Form
            submit="Save rating"
            onSave={(d) => send({ type: "feedback", rating: Number(d.rating) }, "Rating saved")}
          >
            <Select
              name="rating"
              label="Usefulness"
              list={[
                ["1", "1 · Not useful"],
                ["2", "2 · Slightly useful"],
                ["3", "3 · Somewhat useful"],
                ["4", "4 · Useful"],
                ["5", "5 · Very useful"],
              ]}
            />
            <PropertyField />
          </Form>
        </ModalShell>
      )
    case "measure":
      return (
        <ModalShell title="Log observation">
          <Form
            submit="Save observation"
            onSave={(d) => send({ ...d, type: "measure", correct: !!d.correct }, "Observation saved")}
          >
            <PropertyField />
            <Select name="group" label="Training method" list={[["Baseline", "Baseline"], ["Opervia", "Stayline"]]} />
            <Field
              name="minutes"
              type="number"
              min={1}
              limit={1440}
              label="Minutes to independent completion"
            />
            <Field name="assists" type="number" min={0} limit={999} label="Number of manager assists" />
            <CheckField name="correct">Responded correctly on the first independent attempt</CheckField>
            <small>Leave out staff and guest identities. Use the same task for both groups.</small>
          </Form>
        </ModalShell>
      )
    case "invite":
    case "person":
    case "code":
    case "archive":
    case "hotel":
    case "property":
      return <People />
    case "ticket":
    case "report":
      return <Issue />
    case "draft":
      return <Draft />
    case "approve":
    case "policy":
    case "retire":
      return <PolicyDetail />
    case "start":
    case "note":
    case "edit":
    case "shift":
    case "end":
    case "task":
      return <ShiftDialog />
    case "exercise":
      return <Exercise />
    case "assign":
      return <Assign />
    case "practice":
    case "lesson":
    case "assignment":
      return <Lesson />
    default:
      return null
  }
}
