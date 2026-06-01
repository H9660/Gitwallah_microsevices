import express from "express";
import dotenv from "dotenv";
import http from "http";
import userRoutes from "./routes/userRoutes.js";
import connectDB from "./utilities/dbUtil.js";
import cors from "cors";
dotenv.config();

const app = express();
const server = http.createServer(app);
app.use(cors());
app.use(express.json())
app.use("/api/auth", userRoutes);

app.get("/health", (req, res) =>
  res.json({ status: "ok", service: "UserService" }),
);

const PORT = process.env.PORT || 4003;
connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`User service running at PORT: ${PORT}`);
    });
  })
  .catch((err) => {
    console.log(
      "The following error occurred while connecting with the database.",
      err.message,
    );
  });

export default app;
