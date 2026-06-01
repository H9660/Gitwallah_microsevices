import express from "express";
import { judgeSolution } from "../controllers/judgeController.js";
const router = express.Router();

router.route("/").post(judgeSolution);

export default router;