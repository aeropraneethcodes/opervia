// Idempotent bootstrap for pilot databases deployed without the SQL migrations.
// Existing accounts and portfolio records are never deleted or replaced.
let initialized = false

const schema = [
  "CREATE TABLE IF NOT EXISTS opervia_google_identities (google_uid TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL UNIQUE REFERENCES opervia_accounts(user_id) ON DELETE CASCADE)",
  "CREATE TABLE IF NOT EXISTS portfolios (id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, state TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS limits (id TEXT PRIMARY KEY NOT NULL, since INTEGER NOT NULL, requests INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS pilot_events (id TEXT PRIMARY KEY NOT NULL, portfolio TEXT NOT NULL, hotel TEXT NOT NULL, actor TEXT NOT NULL, role TEXT NOT NULL, department TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL, subject TEXT NOT NULL, value INTEGER)",
  "CREATE INDEX IF NOT EXISTS pilot_portfolio_hotel_at ON pilot_events(portfolio, hotel, at)",
  "CREATE TABLE IF NOT EXISTS opervia_accounts (user_id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL, verifier TEXT NOT NULL, recovery TEXT NOT NULL, created INTEGER NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS opervia_accounts_email_unique ON opervia_accounts(email)",
  "CREATE TABLE IF NOT EXISTS opervia_attempts (scope TEXT PRIMARY KEY NOT NULL, since INTEGER NOT NULL, requests INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS opervia_password_resets (digest TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES opervia_accounts(user_id) ON DELETE CASCADE, expires INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS opervia_password_resets_expiry ON opervia_password_resets(expires)",
  "CREATE TABLE IF NOT EXISTS opervia_sessions (digest TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES opervia_accounts(user_id) ON DELETE CASCADE, issued INTEGER NOT NULL, active INTEGER NOT NULL, remembered INTEGER DEFAULT 0 NOT NULL)",
]

async function hasRemembered(db: D1Database) {
  const columns = await db.prepare("PRAGMA table_info(opervia_sessions)").all<{ name: string }>()
  return columns.results.some((column) => column.name === "remembered")
}

export async function ensureSchema(db: D1Database) {
  if (initialized) return
  await db.batch(schema.map((sql) => db.prepare(sql)))
  if (!(await hasRemembered(db))) {
    try {
      await db.prepare("ALTER TABLE opervia_sessions ADD COLUMN remembered INTEGER DEFAULT 0 NOT NULL").run()
    } catch (error) {
      // Another request may have applied the same change concurrently.
      if (!(await hasRemembered(db))) throw error
    }
  }
  initialized = true
}
