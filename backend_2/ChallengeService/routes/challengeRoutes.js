import express from "express";
import { generateChallange } from "../controllers/challengeController.js";;
const router = express.Router();

router.route("/generate").get(generateChallange);

export default router;