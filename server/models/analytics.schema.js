import { pgTable, bigint, integer, varchar, index } from "drizzle-orm/pg-core";
import { createdAt } from "./columns.js";
import { linksTable } from "./links.schema.js";

export const clicksTable = pgTable(
  "clicks",
  {
    id: bigint({ mode: "number" })
      .generatedAlwaysAsIdentity()
      .primaryKey(),
    link_id: integer()
      .references(() => linksTable.id, { onDelete: "CASCADE" })
      .notNull(),
    clicked_at: createdAt(),
    country: varchar({ length: 2 }),
    city: varchar({ length: 100 }),
    device_type: varchar({ length: 20 }),
    browser: varchar({ length: 50 }),
    os: varchar({ length: 50 }),
    visitor_hash: varchar({ length: 64 }),
  },
  (table) => [
    index("clicks_link_id_idx").on(table.link_id),
    index("clicks_clicked_at_idx").on(table.clicked_at),
  ],
);
