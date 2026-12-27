"use client"
import { useEffect, useState } from "react"
import { FileDown, MessageSquare } from "lucide-react"
import { memberFetch } from "./access"
import { Panel, useApp } from "./ui"
type Summary = {
  events: number
  activePeople: number
  attempts: number
  passes: number
  shifts: number
  observations: number
  feedback: number
  rating: number | null
}
export function PilotInsights() {
  const { isDemo, filter, open, toast } = useApp()
  const [data, setData] = useState<Summary | null>(null)
  const [error, setError] = useState("")
  const [refresh, setRefresh] = useState(0)
  const suffix = filter ? "&hotel=" + encodeURIComponent(filter) : ""
  useEffect(() => {
    if (isDemo) return
    let active = true
    setError("")
    memberFetch("/api/pilot-data?summary=1" + suffix, { cache: "no-store" })
      .then(async (r) => {
        const d = (await r.json()) as Summary & { error?: string }
        if (!r.ok) throw Error(d.error || "Could not load pilot data.")
        if (active) setData(d)
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [isDemo, suffix, refresh])
  async function download() {
    try {
      const r = await memberFetch("/api/pilot-data?format=csv" + suffix)
      if (!r.ok) throw Error("Could not export activity.")
      const url = URL.createObjectURL(await r.blob())
      const a = document.createElement("a")
      a.href = url
      a.download = "stayline-activity.csv"
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch (e) {
      toast(e instanceof Error ? e.message : "Export failed.")
    }
  }
  return (
    <Panel title="Pilot activity">
      <div className="pad stack">
        <p>
          {isDemo
            ? "Live activity appears after your team starts a signed-in workspace."
            : "Recorded automatically when staff update training, shifts and procedures. Counts include repeat actions."}
        </p>
        {!isDemo &&
          (error ? (
            <p role="alert">
              {error}{" "}
              <button className="btn" onClick={() => setRefresh((n) => n + 1)}>
                Retry
              </button>
            </p>
          ) : data ? (
            <div className="pilot-stats">
              {[
                ["Active staff", data.activePeople],
                ["Training attempts", data.attempts],
                ["Passed attempts", data.passes],
                ["Shifts ended", data.shifts],
                ["Coach reviews", data.observations],
                ["Feedback", data.rating === null ? "—" : data.rating + " / 5"],
              ].map(([label, value]) => (
                <div className="pilot-stat" key={label}>
                  <b>{value}</b>
                  <small>{label}</small>
                </div>
              ))}
            </div>
          ) : (
            <p>Loading activity…</p>
          ))}
        <div className="actions">
          <button className="btn" disabled={isDemo} onClick={download}>
            <FileDown size={17} /> Export activity CSV
          </button>
          {!isDemo && (
            <button className="btn" onClick={() => setRefresh((n) => n + 1)}>
              Refresh totals
            </button>
          )}
          <button className="btn" onClick={() => open("feedback")}>
            <MessageSquare size={17} /> Rate the pilot
          </button>
        </div>
        <small>
          Activity exports use workspace participant IDs and exclude guest details and free-text
          questions. Use the observation log below for timed comparisons.
        </small>
      </div>
    </Panel>
  )
}
