import { getServerUrl } from "../../config/settings.js";
import { rateLimits } from "../../config/rateLimits.js";
import express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import authenticateMiddleware from "../../middlewares/authenticate.middleware.js";
import rateLimit from "../../middlewares/rateLimit.middleware.js";
import { createMcpServer } from "./server.js";
import { getSelfHostnames } from "../../utils/url.js";

const mcpRouter = express.Router();

const publicBaseUrl = (req) =>
  (getServerUrl() || `${req.protocol}://${req.get("host")}`).replace(
    /\/$/,
    "",
  );

mcpRouter.use(authenticateMiddleware);

// /mcp is for machines. A browser session has no scopes, so it is refused
// rather than silently granted full access.
mcpRouter.use((req, res, next) => {
  if (!req.apiKey) {
    return res
      .status(401)
      .json({ message: "Unauthorized: /mcp requires an API key" });
  }
  next();
});

mcpRouter.use(rateLimit(rateLimits.mcp));

mcpRouter.post("/", async (req, res) => {
  const baseUrl = publicBaseUrl(req);
  const server = createMcpServer({
    userId: req.user.id,
    scopes: req.apiKey.scopes,
    baseUrl,
    selfHostnames: getSelfHostnames({ req, baseUrl }),
  });

  // Stateless: one server and transport per request, no session to leak.
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on("close", () => {
    transport.close().catch(() => {});
    server.close().catch(() => {});
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("[mcp] request failed:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

const methodNotAllowed = (req, res) =>
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "This stateless MCP endpoint only accepts POST",
    },
    id: null,
  });

mcpRouter.get("/", methodNotAllowed);
mcpRouter.delete("/", methodNotAllowed);

export default mcpRouter;
