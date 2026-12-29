import { databaseUrl, redisOptions } from "../config/settings.js";
import { drizzle } from "drizzle-orm/node-postgres";
import { createClient } from "redis";

const db = drizzle(databaseUrl);

const redisClient = createClient(redisOptions);

export { redisClient };
export default db;
