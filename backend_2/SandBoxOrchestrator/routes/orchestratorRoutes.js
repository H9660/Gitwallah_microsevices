import { Router } from "express";
import { createSandbox, getSandbox } from "../controllers/orchestratorController.js";

const router = Router();

router.post("/create", createSandbox);
router.get("/:id", getSandbox);

export default router;
