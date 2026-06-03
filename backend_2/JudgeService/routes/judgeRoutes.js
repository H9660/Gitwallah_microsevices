import express from "express";
import { judgeSolution } from "../controllers/judgeController.js";
import { requireAuth } from "../middleware/auth.js";
const router = express.Router();

router.route("/").post(requireAuth, judgeSolution);

export default router;