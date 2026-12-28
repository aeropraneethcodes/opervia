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
        <nav className={styles.nav} aria-label="About navigation"><a className={styles.link} href="#team">Meet the team</a><a className={styles.link} href="/">Sign in</a></nav>
      </header>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>For hotel teams</p>
        <h1>Keep every shift connected.</h1>
        <p className={styles.lead}>Stayline gives hotel teams one place to find procedures, practice skills and hand work over to the next shift.</p>
        <a className={styles.button} href="/">Open Stayline</a>
      </section>
      <section className={styles.team} id="team" aria-labelledby="developer-heading">
        <div className={styles.teamIntro}>
          <p className={styles.eyebrow}>Behind Stayline</p>
          <h2 id="developer-heading">Meet the team</h2>
        </div>
        <div className={styles.people}>
        <article className={styles.person}>
          <div className={styles.initials} aria-hidden="true">PA</div>
          <div>
            <h3>Praneeth Aravelli</h3>
            <p className={styles.role}>Developer</p>
            <p>Praneeth is a student developer with an interest in engineering and entrepreneurship. He is building Stayline to help hotel teams make staff training, procedures and shift handovers easier to manage.</p>
          </div>
        </article>
        <article className={styles.person}>
          <div className={styles.initials} aria-hidden="true">AD</div>
          <div>
            <h3>Anay Desai</h3>
            <p className={styles.role}>Stayline team</p>
            <p>Anay is interested in hospitality and entrepreneurship, particularly how hotel teams run their day-to-day operations and how new tools can support them.</p>
          </div>
        </article>
        </div>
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
