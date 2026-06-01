import { Router } from "express";
import { generateChallengeWithAI, judgeSolution } from "../controllers/aiController.js";

const router = Router();

router.post("/generate", generateChallengeWithAI);
router.post("/judge", judgeSolution);
export default router;
