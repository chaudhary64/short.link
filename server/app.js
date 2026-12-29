import { allowedOrigins } from "./config/settings.js";
import handleError from "./middlewares/error.middleware.js";
import AppError from "./shared/AppError.js";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "./modules/auth/auth.routes.js";
import linkRouter from "./modules/links/links.routes.js";
import analyticsRouter from "./modules/analytics/analytics.routes.js";
import keysRouter from "./modules/apiKeys/keys.routes.js";
import mcpRouter from "./modules/mcp/mcp.routes.js";
import redirectController from "./modules/redirect/redirect.controller.js";

const app = express();

app.set("trust proxy", 1);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth", authRouter);

app.use("/api/links", linkRouter);

app.use("/api/analytics", analyticsRouter);

app.use("/api/keys", keysRouter);

app.use("/mcp", mcpRouter);

app.get("/health", (req, res) => {
  res.status(200).json({ message: "Server is healthy" });
});

app.get("/:short_code", redirectController);

app.use((req, res, next) => next(new AppError(404, "Route not found")));
app.use(handleError);

export default app;
