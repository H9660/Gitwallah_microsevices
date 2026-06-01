import express from "express";
import cors from "cors";
import path from "path";
import http from "http";
import { fileURLToPath } from "url";

import challengeRoutes from "./routes/challengeRoutes.js";

// ES module replacement for __filename and __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/challenge", challengeRoutes);

const PORT = process.env.PORT || 4001;

server.listen(PORT, () => {
  console.log(`AI server running at PORT: ${PORT}`);
});
