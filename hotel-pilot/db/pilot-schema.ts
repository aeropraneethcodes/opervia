import { sqliteTable, integer, text, index } from "drizzle-orm/sqlite-core"
export const pilotEvents = sqliteTable("pilot_events", {
  id: text("id").primaryKey(),
  portfolio: text("portfolio").notNull(),
  hotel: text("hotel").notNull(),
  actor: text("actor").notNull(),
  role: text("role").notNull(),
  department: text("department").notNull(),
  kind: text("kind").notNull(),
  at: integer("at").notNull(),
  subject: text("subject").notNull(),
  value: integer("value"),
}, t => [index("pilot_portfolio_hotel_at").on(t.portfolio, t.hotel, t.at)])
