import {
  pgTable,
  varchar,
  timestamp,
  boolean,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { identity, createdAt, updatedAt } from "./columns.js";

export const usersTable = pgTable(
  "users",
  {
    id: identity(),
    name: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }).notNull().unique(),
    gender: varchar({ length: 20 }),
    password: varchar({ length: 255 }),
    auth_provider: varchar({ length: 50 }).default("local").notNull(),
    provider_id: varchar({ length: 255 }),
    is_verified: boolean().default(false).notNull(),
    created_at: createdAt(),
    updated_at: updatedAt(),
    password_changed_at: timestamp({ withTimezone: true }),
  },
  (table) => [
    uniqueIndex("users_email_lower_unique").on(sql`lower(${table.email})`),

    uniqueIndex("users_provider_id_unique")
      .on(table.provider_id)
      .where(sql`${table.provider_id} IS NOT NULL`),
  ],
);
