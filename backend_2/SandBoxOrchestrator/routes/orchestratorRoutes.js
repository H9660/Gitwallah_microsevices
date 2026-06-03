import { Router } from "express";
import { createSandbox } from "../controllers/orchestratorController.js";

const router = Router();

router.post("/create", createSandbox);

export default router;
