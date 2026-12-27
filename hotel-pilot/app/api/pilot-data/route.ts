import { getAccount } from "@/lib/account"
import { getDb } from "@/db"
import { groups } from "@/db/schema"
import { sql } from "drizzle-orm"
import { canManage, getUser, type State } from "@/lib/model"
import { eventsCsv, type PilotEvent } from "@/lib/pilot-events"
export const dynamic = "force-dynamic"
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "private, no-store" } })
export async function GET(req: Request) {
  const auth = await getAccount(req)
  if (!auth) return reply({ error: "Sign in to continue." }, 401)
  try {
    const db = getDb()
    const row = await db.select().from(groups).where(sql`EXISTS (SELECT 1 FROM json_each(${groups.state},'$.people') s WHERE json_extract(s.value,'$.account')=${auth.userId})`).get()
    if (!row) return reply({ error: "Workspace not found." }, 404)
    const state: State = JSON.parse(row.state)
    let u
    try { u = getUser(state, auth.userId) } catch { return reply({ error: "Access denied." }, 403) }
    if (!canManage(u)) return reply({ error: "Manager access required." }, 403)
    const url = new URL(req.url), requested = url.searchParams.get("hotel") || ""
    const hotel = u.access === "Owner" ? requested : u.hotel
    if (requested && (!state.hotels.some(h => h.id === requested) || requested !== hotel))
      return reply({ error: "Property access denied." }, 403)
    const scope = sql`portfolio=${row.id} AND (${hotel}='' OR hotel=${hotel})`
    if (url.searchParams.get("format") === "csv") {
      const encoder = new TextEncoder()
      let at = 0, key = "", first = true
      const stream = new ReadableStream({
        async pull(controller) {
          try {
            const rows = await db.all<PilotEvent>(sql`SELECT * FROM pilot_events WHERE ${scope}
              AND (at>${at} OR (at=${at} AND id>${key})) ORDER BY at,id LIMIT 500`)
            let out = first ? eventsCsv([]) : ""
            first = false
            if (rows.length) {
              const csv = eventsCsv(rows)
              out += "\r\n" + csv.slice(csv.indexOf("\r\n") + 2)
              at = rows[rows.length-1].at; key = rows[rows.length-1].id
            }
            if (out) controller.enqueue(encoder.encode(out))
            if (rows.length < 500) controller.close()
          } catch (e) { controller.error(e) }
        }
      })
      return new Response(stream, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="stayline-activity.csv"', "cache-control": "private, no-store" } })
    }
    const counts = await db.all<{ kind: string; n: number; passes: number; total: number }>(sql`
      SELECT kind, count(*) n, sum(CASE WHEN value=100 THEN 1 ELSE 0 END) passes, coalesce(sum(value),0) total
      FROM pilot_events WHERE ${scope} GROUP BY kind`)
    const people = await db.all<{ n: number }>(sql`SELECT count(DISTINCT actor) n FROM pilot_events WHERE ${scope}
      AND kind NOT IN ('invitation_created','invitation_reissued','member_joined')`)
    const by = (kind: string) => counts.find(c => c.kind === kind)
    const feedback = by("pilot_feedback")
    return reply({ events: counts.reduce((n,c) => n+c.n,0), activePeople: people[0]?.n || 0,
      attempts: by("training_attempt")?.n || 0, passes: by("training_attempt")?.passes || 0,
      shifts: by("shift_ended")?.n || 0, observations: by("coach_observation")?.n || 0,
      feedback: feedback?.n || 0, rating: feedback?.n ? Math.round(feedback.total / feedback.n * 10) / 10 : null })
  } catch { return reply({ error: "Pilot data is temporarily unavailable." }, 503) }
}
