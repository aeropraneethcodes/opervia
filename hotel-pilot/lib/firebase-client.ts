"use client"
import { initializeApp, getApps, getApp } from "firebase/app"
import { getAuth, GoogleAuthProvider, inMemoryPersistence, setPersistence, signInWithPopup, signOut } from "firebase/auth"

type WebConfig = { apiKey: string; authDomain: string; projectId: string; appId: string }
let configRequest: Promise<WebConfig> | undefined
export function prepareGoogleSignIn() {
  if (!configRequest) {
    configRequest = fetch("/api/firebase-config", { cache: "no-store", credentials: "same-origin" })
      .then(async response => {
        if (!response.ok) throw Error("Google sign-in is not configured yet. Contact your workspace administrator.")
        return await response.json() as WebConfig
      }).catch(error => { configRequest = undefined; throw error })
  }
  return configRequest
}
export async function googleToken() {
  const config = await prepareGoogleSignIn()
  const app = getApps().length ? getApp() : initializeApp(config)
  const auth = getAuth(app)
  await setPersistence(auth, inMemoryPersistence)
  try {
    const result = await signInWithPopup(auth, new GoogleAuthProvider())
    return await result.user.getIdToken()
  } finally {
    await signOut(auth).catch(() => {})
  }
}
