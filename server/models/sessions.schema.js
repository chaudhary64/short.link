import { pgTable, integer, varchar, timestamp } from "drizzle-orm/pg-core";
import { identity } from "./columns.js";
import { usersTable } from "./user.schema.js";

export const sessionsTable = pgTable("sessions", {
  session_id: identity(),
  user_id: integer()
    .references(() => usersTable.id, { onDelete: "CASCADE" })
    .notNull(),
  refresh_token: varchar({ length: 64 }).notNull().unique(),
  user_agent: varchar({ length: 255 }).notNull(),
  created_at: timestamp().defaultNow().notNull(),
  rotated_at: timestamp(),
  replaced_by: integer(),
  browser: varchar({ length: 64 }),
  os: varchar({ length: 64 }),
  device_type: varchar({ length: 16 }),
  country: varchar({ length: 2 }),
  city: varchar({ length: 128 }),
});
