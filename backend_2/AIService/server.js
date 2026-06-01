import express from "express";
import dotenv from "dotenv";
import aiRoutes from "./routes/aiRoutes.js";

dotenv.config();
const app = express();
app.use(express.json());

app.use("/api/ai", aiRoutes);
app.get("/health", (req, res) => res.json({ status: "ok", service: "AIService" }));

const PORT = process.env.PORT || 4004;
app.listen(PORT, () => console.log(`AI Service listening on ${PORT}`));

export default app;
