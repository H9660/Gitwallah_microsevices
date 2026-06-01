import express from "express";
import dotenv from "dotenv";
import orchestratorRoutes from "./routes/orchestratorRoutes.js";

dotenv.config();
const app = express();
app.use(express.json());

app.use("/orchestrator", orchestratorRoutes);
app.get("/health", (req, res) => res.json({ status: "ok", service: "SandBoxOrchestrator" }));

const PORT = process.env.PORT || 4005;
app.listen(PORT, () => console.log(`SandBoxOrchestrator listening on ${PORT}`));

export default app;
