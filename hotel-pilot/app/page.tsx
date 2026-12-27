import Workspace from "./workspace"
import { PilotEntry } from "./pilot-entry"
import { getChatGPTUser, chatGPTSignInPath } from "./chatgpt-auth"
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
  const moving = params.move === "1"
  const earlier = moving ? await getChatGPTUser() : null
  return (
    <PilotEntry
      initial={initial}
      expired={params.expired === "1"}
      initialView={
        moving ? (earlier ? "migrate" : "help") : params.signup === "1" ? "register" : "login"
      }
      transfer={chatGPTSignInPath("/?move=1")}
    />
  )
}
