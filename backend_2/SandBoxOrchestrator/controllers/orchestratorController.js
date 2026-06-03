import factory from "../utilities/SandboxFactory.js";
import client from "../utilities/redisUtils.js";

export const createSandbox = async (req, res) => {
  const { userId, challenge } = req.body;
  if (!userId || !challenge) {
    res.status(400).json({
      success: false,
      message: "The userId or challenge is not defined",
    });
    return;
  }

  // ── Factory creates the sandbox ──
  let soloSandbox = null;
  try {
    soloSandbox = factory.createSoloSandbox(userId, challenge);
  } catch (e) {
    console.error("Sandbox setup failed:", e.message);
    return res.status(500).json({ error: "Sandbox setup failed" });
  }

  const sessionId = soloSandbox.sessionId;
  const redisKey = `sandbox:${sessionId}`;
  console.log(redisKey)
  // Store sandbox metadata in Redis with expiry
  try {
    await client.set(
      redisKey,
      JSON.stringify({
        sessionId,
        userId,
        containerId: soloSandbox.containerId,
        challenge: soloSandbox.challenge,
        createdAt: new Date().toISOString(),
        status: "active",
      }),
      {
        EX: 600, // 10 minutes
      },
    );
  } catch (err) {
    console.error("Failed to store sandbox in Redis:", err.message);
  }

  // Wire pty output to Redis and connected WebSocket clients
  if (soloSandbox && soloSandbox.ptyProcess) {
    soloSandbox.ptyProcess.onData(async (data) => {
      soloSandbox.terminalHistory += data;
      if (soloSandbox.terminalHistory.length > 50000) {
        soloSandbox.terminalHistory = soloSandbox.terminalHistory.slice(-40000);
      }

      // Store output in Redis with expiry
      try {
        console.log("hussain")
        await client.set(
          `${redisKey}:output`,
          JSON.stringify({
            data: soloSandbox.terminalHistory,
            timestamp: new Date().toISOString(),
          }),
          {
            EX: 600, // expire in 600 seconds
          },
        );
      } catch (err) {
        console.error("Failed to update Redis output:", err);
      }
      // Broadcast to any connected WebSocket clients for this session
      if (
        req.app.locals.sandboxConnections &&
        req.app.locals.sandboxConnections[sessionId]
      ) {
        req.app.locals.sandboxConnections[sessionId].forEach((ws) => {
          try {
            ws.send(JSON.stringify({ type: "output", data }));
          } catch (err) {
            console.error("Failed to send to WebSocket:", err.message);
          }
        });
      }
    });

    soloSandbox.ptyProcess.onExit(async () => {
      // Clean up Redis key
      console.log("deleted")
      try {
        await client.del(redisKey);
      } catch (err) {
        console.error("Failed to cleanup Redis:", err.message);
      }

      // Close all WebSocket connections for this session
      if (
        req.app.locals.sandboxConnections &&
        req.app.locals.sandboxConnections[sessionId]
      ) {
        req.app.locals.sandboxConnections[sessionId].forEach((ws) => {
          ws.close(1000, "Process terminated");
        });
        delete req.app.locals.sandboxConnections[sessionId];
      }

      // Destroy sandbox resources
      factory.destroySandbox(soloSandbox);
    });
  }

  // Store sandbox reference for later cleanup
  if (!req.app.locals.sandboxMap) {
    req.app.locals.sandboxMap = {};
  }
  req.app.locals.sandboxMap[sessionId] = soloSandbox;

  // Return the WebSocket URL for frontend to connect
  const ORCHESTRATOR_HOST = process.env.ORCHESTRATOR_HOST || "localhost";
  const ORCHESTRATOR_PORT = process.env.PORT || 4005;
  const wsUrl = `ws://${ORCHESTRATOR_HOST}:${ORCHESTRATOR_PORT}/orchestrator/ws/${sessionId}`;

  res.status(200).json({
    success: true,
    wsUrl,
    sessionId,
  });
};
