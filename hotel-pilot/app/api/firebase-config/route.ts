import { env } from "cloudflare:workers"

export const dynamic = "force-dynamic"

// Firebase web keys are public identifiers. Return only the explicitly
// allowlisted web configuration, never the Worker environment.
export async function GET() {
  const apiKey = env.FIREBASE_WEB_API_KEY
  if (typeof apiKey !== "string" || !/^AIza[A-Za-z0-9_-]{35}$/.test(apiKey)) {
    return Response.json({ error: "Google sign-in is not configured." }, {
      status: 503, headers: { "cache-control": "no-store" },
    })
  }
  return Response.json({
    apiKey,
    authDomain: "stayline-c4331.firebaseapp.com",
    projectId: "stayline-c4331",
    appId: "1:870004246552:web:78fbb708b22cf48e3b9b6d",
  }, { headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } })
}
