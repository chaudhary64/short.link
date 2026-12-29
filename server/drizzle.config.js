import { databaseUrl } from "./config/settings.js";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./drizzle",
  schema: "./models/schema.js",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
