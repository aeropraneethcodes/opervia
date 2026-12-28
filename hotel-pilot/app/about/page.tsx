import type { Metadata } from "next"
import styles from "./about.module.css"

const origin = "https://opervia.aravellisimha.workers.dev"
export const metadata: Metadata = {
  title: "Stayline for hotel teams | Training and shift handovers",
  description: "Stayline helps hotel owners and managers coordinate staff training, approved procedures and shift handovers across properties.",
  alternates: { canonical: origin + "/about" },
  openGraph: {
    title: "Stayline for hotel teams",
    description: "A shared workspace for hotel training, procedures and shift handovers.",
    url: origin + "/about",
    siteName: "Stayline",
    type: "website",
  },
}

export default function AboutStayline() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <a className={styles.brand} href="/about"><img src="/favicon.svg" alt="" width="38" height="38" /> Stayline</a>
        <a className={styles.link} href="/">Sign in</a>
      </header>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>For hotel teams</p>
        <h1>Keep every shift connected.</h1>
        <p className={styles.lead}>Stayline gives hotel teams one place to find procedures, practice skills and hand work over to the next shift.</p>
        <a className={styles.button} href="/">Open Stayline</a>
      </section>
      <section className={styles.features} aria-label="Stayline features">
        <article><h2>Staff training</h2><p>Assign practice and review progress so managers can see where employees need coaching.</p></article>
        <article><h2>Hotel procedures</h2><p>Keep approved guidance close at hand for front desk, housekeeping and shift leads.</p></article>
        <article><h2>Shift handovers</h2><p>Give incoming teams a clear record of updates and work that needs attention.</p></article>
      </section>
      <footer className={styles.footer}>Stayline · Hotel operations workspace</footer>
    </main>
  )
}
