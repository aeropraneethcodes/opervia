import type { Metadata } from "next"
import "./globals.css"
import "./pilot.css"
export const metadata: Metadata = {
  title: "Stayline | Hotel operations",
  description: "Coach staff, check procedures and run the next shift.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.svg" },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
