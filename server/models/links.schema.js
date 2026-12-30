import {
  pgTable,
  integer,
  varchar,
  char,
  text,
  unique,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { identity, createdAt, updatedAt } from "./columns.js";
import { usersTable } from "./user.schema.js";

export const linksTable = pgTable(
  "links",
  {
    id: identity(),
    user_id: integer()
      .references(() => usersTable.id, { onDelete: "CASCADE" })
      .notNull(),
    original_url: text().notNull(),
    url_hash: char({ length: 32 })
      .generatedAlwaysAs(sql`md5(original_url)`)
      .notNull(),
    short_code: varchar({ length: 21 }).notNull().unique(),
    status: varchar({ length: 20 }).default("active").notNull(),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (table) => [
    unique("user_url_unique").on(table.user_id, table.url_hash),
    check("status_check", sql`${table.status} IN ('active', 'disabled')`),
  ],
);
