import express from "express";
import cors from "cors"
import path from "path";
import http from "http";
import dotenv from 'dotenv';
import judgeRoutes from "./routes/judgeRoutes.js";
import connectDB from "./utilities/dbUtil.js";
import { fileURLToPath } from "url";
// ES module replacement for __filename and __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const app = express();
const server = http.createServer(app);

// Allow cross-origin requests — needed when challenger joins from another machine
// and their browser calls http://<hostLanIp>:3000/api directly (not via Vite proxy)
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/judge", judgeRoutes);

const PORT = process.env.PORT || 3001;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
       console.log(`Judge service running at PORT: ${PORT}`)
    });
  })
  .catch((err) => {
    console.log(
      "The following error occurred while connecting with the database.",
      err.message,
    );
  });
