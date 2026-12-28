"use client"
import { initializeApp, getApps, getApp } from "firebase/app"
import { getAuth, GoogleAuthProvider, inMemoryPersistence, setPersistence, signInWithPopup, signOut } from "firebase/auth"

const config = {
  apiKey: "AIzaSyBjV0zg8M4a97T0mZEnS9Dj6atS2zdYvwE",
  authDomain: "stayline-c4331.firebaseapp.com",
  projectId: "stayline-c4331",
  appId: "1:870004246552:web:78fbb708b22cf48e3b9b6d",
}
export async function googleToken() {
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
