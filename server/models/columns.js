import { integer, timestamp } from "drizzle-orm/pg-core";

export const identity = () =>
  integer().generatedAlwaysAsIdentity().primaryKey();

export const createdAt = () =>
  timestamp({ withTimezone: true }).defaultNow().notNull();

export const updatedAt = () => createdAt().$onUpdate(() => new Date());
