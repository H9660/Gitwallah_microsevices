const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const morgan = require("morgan");
const cors = require("cors");

const app = express();
require("dotenv").config();

app.use(cors());
// app.use(morgan("dev"));


app.use((req, res, next) => {
  console.log(
    `${req.method} ${req.protocol}://${req.get("host")}${req.originalUrl}`,
  );
  next();
});

// Service registry (override with env vars like CHALLENGE_SERVICE_URL)
const services = {
  challenge: process.env.CHALLENGE_SERVICE_URL || "http://localhost:4001",
  judge: process.env.JUDGE_SERVICE_URL || "http://localhost:4002",
  auth: process.env.USER_SERVICE_URL || "http://localhost:4003",
  ai: process.env.AI_SERVICE_URL || "http://localhost:4004",
  orchestrator: process.env.SANDBOX_SERVICE_URL || "http://localhost:4005",
};

// Health and info
app.get("/health", (req, res) => {
  res.json({ status: "ok", services: Object.keys(services) });
});

app.get("/", (req, res) => {
  res.json({
    message: "API Gateway",
    routes: Object.keys(services).map((k) => `/api/${k}`),
  });
});

// Create proxy routes for each service under /api/:service
Object.entries(services).forEach(([name, target]) => {
  const mountPath = `/api/${name}`;
  app.use(
    mountPath,
    createProxyMiddleware({
      target,
      changeOrigin: true,
      // Strip the /api/:service prefix and forward only the remaining path.
      // For example: /api/auth/register → /register
      pathRewrite: (path) => `${mountPath}${path}`,
      // Timeouts: fail fast during diagnosis
      proxyTimeout: 20000,
      timeout: 20000,
      onProxyReq: (proxyReq, req) => {
        // Log and forward incoming Authorization header
        console.log(
          `request forwarded: ${req.method} ${req.originalUrl} -> ${target}`,
        );
        if (req.headers.authorization) {
          proxyReq.setHeader("authorization", req.headers.authorization);
        }
        if (req.headers["x-user-id"]) {
          proxyReq.setHeader("x-user-id", req.headers["x-user-id"]);
        }

        // If the body was parsed by express.json(), the raw body stream is gone
        // so we need to write the JSON body into the proxied request.
        // If the body was parsed by express.json(), write it into the proxied request
        // and end the request so the target doesn't wait for more data.
      },
      onProxyRes: (proxyRes, req, res) => {
        console.log(
          `proxy response from ${name} ${proxyRes.statusCode} for ${req.method} ${req.originalUrl}`,
        );
      },
      logLevel: "debug", // Helpful for tracing where the request stalls
      onError: (err, req, res) => {
        console.error(
          `Proxy error for ${name} -> ${target}:`,
          err && err.message,
        );
        res
          .status(502)
          .json({ error: "Bad gateway", details: err && err.message });
      },
    }),
  );
});
// app.use(express.json());
const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`API Gateway listening on port ${port}`);
  console.log("Service targets:");
  Object.entries(services).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
});
