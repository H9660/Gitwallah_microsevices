import express from "express";
import { generateChallange } from "../controllers/challengeController.js";;
import { requireAuth } from "../middleware/auth.js";
const router = express.Router();

router.route("/generate").get(requireAuth, generateChallange);

export default router;