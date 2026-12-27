import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core"
// A bounded versioned record gives each small pilot portfolio atomic updates.
export const groups = sqliteTable("portfolios", {
  id: text("id").primaryKey(),
  revision: integer("revision").notNull(),
  state: text("state").notNull(),
})
export const limits = sqliteTable("limits", {
  id: text("id").primaryKey(),
  since: integer("since").notNull(),
  requests: integer("requests").notNull(),
})

export { pilotEvents } from "./pilot-schema"

export const accounts = sqliteTable("opervia_accounts", {
  userId: text("user_id").primaryKey(),
  email: text("email").notNull().unique(),
  verifier: text("verifier").notNull(),
  recovery: text("recovery").notNull(),
  created: integer("created").notNull(),
})

export const sessions = sqliteTable("opervia_sessions", {
  digest: text("digest").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => accounts.userId, { onDelete: "cascade" }),
  issued: integer("issued").notNull(),
  active: integer("active").notNull(),
  remembered: integer("remembered").notNull().default(0),
})

export const attempts = sqliteTable("opervia_attempts", {
  scope: text("scope").primaryKey(),
  since: integer("since").notNull(),
  requests: integer("requests").notNull(),
})
