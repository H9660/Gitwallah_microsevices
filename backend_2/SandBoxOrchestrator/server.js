import express from "express";
import dotenv from "dotenv";
import { WebSocketServer } from "ws";
import { createServer } from "http";
import orchestratorRoutes from "./routes/orchestratorRoutes.js";
import { handleSandboxConnection, cleanupAllSandboxes } from "./utilities/wsHandler.js";

dotenv.config();
const app = express();
app.use(express.json());

// Initialize app.locals for storing sandbox and connection state
app.locals.sandboxMap = {};
app.locals.sandboxConnections = {};

app.use("/api/orchestrator", orchestratorRoutes);
app.get("/health", (req, res) =>
  res.json({ status: "ok", service: "SandBoxOrchestrator" })
);

// Create HTTP server (needed for WebSocket upgrade)
const httpServer = createServer(app);

// Create WebSocket server
const wss = new WebSocketServer({ server: httpServer });

// Handle WebSocket connections at /orchestrator/ws/:sessionId
wss.on("connection", (ws, req) => {
  // Extract sessionId from URL path
  const url = new URL(req.url, `http://${req.headers.host}`);
  const sessionId = url.pathname.split("/").pop();

  if (!sessionId) {
    ws.close(1008, "Session ID required");
    return;
  }

  console.log(`  🔗 WebSocket upgrade request: sessionId=${sessionId.slice(0, 8)}`);
  handleSandboxConnection(ws, sessionId, app);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, cleaning up...");
  await cleanupAllSandboxes(app);
  httpServer.close(() => process.exit(0));
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, cleaning up...");
  await cleanupAllSandboxes(app);
  httpServer.close(() => process.exit(0));
});

const PORT = process.env.PORT || 4005;
httpServer.listen(PORT, () =>
  console.log(`SandBoxOrchestrator listening on ${PORT}`)
);

export default app;
