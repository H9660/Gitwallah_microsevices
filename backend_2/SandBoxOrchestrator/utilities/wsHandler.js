/**
 * WebSocket Handler for sandbox PTY communication
 * 
 * Handles:
 * - Accepting WebSocket connections from frontend
 * - Forwarding user input to PTY process
 * - Broadcasting PTY output to connected clients
 * - Connection cleanup on disconnect
 */

import client from "./redisUtils.js";

/**
 * Handle new WebSocket connection for a sandbox session
 * @param {WebSocket} ws - The WebSocket connection
 * @param {string} sessionId - The sandbox session ID
 * @param {object} app - Express app object containing sandboxMap
 */
export const handleSandboxConnection = async (ws, sessionId, app) => {
  const sandbox = app.locals.sandboxMap?.[sessionId];
  
  if (!sandbox) {
    ws.close(1008, "Sandbox not found");
    console.warn(`WebSocket: Sandbox ${sessionId} not found`);
    return;
  }

  // Initialize connections map for this session if needed
  if (!app.locals.sandboxConnections) {
    app.locals.sandboxConnections = {};
  }
  if (!app.locals.sandboxConnections[sessionId]) {
    app.locals.sandboxConnections[sessionId] = [];
  }

  // Add this connection to the list
  app.locals.sandboxConnections[sessionId].push(ws);
  console.log(
    `  🔌 WebSocket connected: session=${sessionId.slice(0, 8)}, clients=${app.locals.sandboxConnections[sessionId].length}`
  );

  // Send initial terminal history to the client
  try {
    if (sandbox.terminalHistory) {
      ws.send(
        JSON.stringify({
          type: "history",
          data: sandbox.terminalHistory,
        })
      );
    }
  } catch (err) {
    console.error("Failed to send initial history:", err.message);
  }

  // Handle incoming messages from frontend (user input/commands)
  ws.on("message", (message) => {
    try {
      const parsed = JSON.parse(message);

      if (parsed.type === "input" && parsed.data) {
        // Forward input to PTY process
        if (sandbox.ptyProcess) {
          sandbox.ptyProcess.write(parsed.data);
          sandbox.terminalHistory += parsed.data;
        }
      } else if (parsed.type === "resize" && parsed.cols && parsed.rows) {
        // Handle terminal resize
        if (sandbox.ptyProcess) {
          sandbox.ptyProcess.resize(parsed.cols, parsed.rows);
        }
      } else if (parsed.type === "ping") {
        // Keep-alive ping/pong
        ws.send(JSON.stringify({ type: "pong" }));
      }
    } catch (err) {
      console.error("Failed to process WebSocket message:", err.message);
    }
  });

  // Handle client disconnect
  ws.on("close", async () => {
    const connections = app.locals.sandboxConnections[sessionId];
    if (connections) {
      const index = connections.indexOf(ws);
      if (index > -1) {
        connections.splice(index, 1);
      }
      
      console.log(
        `  ❌ WebSocket disconnected: session=${sessionId.slice(0, 8)}, remaining=${connections.length}`
      );

      // If no more clients connected, optionally clean up sandbox
      // Uncomment to auto-destroy when all clients disconnect:
      // if (connections.length === 0) {
      //   console.log(`  🗑️ No clients for session ${sessionId}, cleaning up...`);
      //   factory.destroySandbox(sandbox);
      //   delete app.locals.sandboxMap[sessionId];
      //   delete app.locals.sandboxConnections[sessionId];
      // }
    }
  });

  // Handle errors
  ws.on("error", (err) => {
    console.error("WebSocket error:", err.message);
  });
};

/**
 * Cleanup all WebSocket connections and sandboxes on server shutdown
 * @param {object} app - Express app object
 */
export const cleanupAllSandboxes = async (app) => {
  if (!app.locals.sandboxMap) return;

  for (const [sessionId, sandbox] of Object.entries(app.locals.sandboxMap)) {
    // Close all WebSocket connections
    if (app.locals.sandboxConnections?.[sessionId]) {
      app.locals.sandboxConnections[sessionId].forEach((ws) => {
        ws.close(1000, "Server shutting down");
      });
    }

    // Destroy sandbox
    try {
      if (sandbox.ptyProcess) {
        sandbox.ptyProcess.kill();
      }
      console.log(`  🧹 Cleaned up sandbox ${sessionId.slice(0, 8)}`);
    } catch (err) {
      console.error(`Error cleaning up sandbox ${sessionId}:`, err.message);
    }
  }
};
