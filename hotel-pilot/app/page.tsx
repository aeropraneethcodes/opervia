import Workspace from "./workspace"
import { PilotEntry } from "./pilot-entry"
export const dynamic = "force-dynamic"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const initial = Date.now()
  if (params.demo === "1") return <Workspace initial={initial} />
  if (params.workspace === "1") return <Workspace initial={initial} liveEntry />
  return (
    <PilotEntry
      initial={initial}
      expired={params.expired === "1"}
      initialView={params.signup === "1" ? "register" : "login"}
    />
  )
}
