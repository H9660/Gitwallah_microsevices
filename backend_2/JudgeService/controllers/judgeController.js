import User from "../models/User.js";
import ChallengeResult from "../models/ChallengeResult.js";
import { judgeChallenge } from "../utilities/aiUtil.js";

import client from "../utilities/redisUtils.js";

export const judgeSolution = async (req, res) => {
  // Access solo state from app.locals (set by server.js)
  const userId = "hussain"
  const modelName = req.body.model || "gemini-2.5-flash";
  const timeMs = req.body.elapsed || 0;
  const solokey = `${userId}::solo`;
  const soloSandbox = await client.get(solokey);
  const parsedSoloSandBox = JSON.parse(soloSandbox);

  if (!parsedSoloSandBox || !parsedSoloSandBox.challenge) {
    res.status(500).json({
      success: false,
      error: "Error getting challenge details.",
    });
    return;
  }

  const parsedTerminalHistory = parsedSoloSandBox.terminalHistory;
  const challengeDir = parsedSoloSandBox.challengeDir;

  const repoState = `
GIT LOG:
* a1b2c3d Add websocket terminal support
* e4f5g6h Fix Redis sandbox persistence
* i7j8k9l Add challenge execution service
* m0n1o2p Initial commit

GIT STATUS:
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  modified: server.js
  modified: routes/challengeRoutes.js

Untracked files:
  services/sandboxService.js

no changes added to commit

BRANCHES:
* main
  feature/websocket-terminal
  feature/redis-persistence
  remotes/origin/main

TAGS:
v1.0.0
v1.1.0

STASH:
stash@{0}: WIP on feature/websocket-terminal

FILES:
./server.js
./routes/challengeRoutes.js
./services/gitService.js
./services/sandboxService.js
./config/db.js
./package.json

FILE CONTENTS:

--- server.js ---
import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.listen(3001);

--- routes/challengeRoutes.js ---
import express from "express";
const router = express.Router();

router.post("/run", async (req, res) => {
  res.json({ success: true });
});

export default router;

--- services/gitService.js ---
export const getRepoState = async () => {
  return "Mock repo state";
};

--- package.json ---
{
  "name": "ai-service",
  "type": "module",
  "scripts": {
    "start": "node server.js"
  }
}
`;
  // const repoState = await getRepoState();
  try {
    const json = await judgeChallenge(
      parsedSoloSandBox.challenge,
      parsedTerminalHistory,
      modelName,
      repostate,
    );

    const parsedChallenge = parsedSoloSandBox.challenge;
    // Save score if logged in
    if (req.userId && json.passed !== undefined) {
      const user = await User.findById(req.userId);
      console.log(user);
      if (user) {
        const passed = json.passed && json.score >= 70;
        await ChallengeResult.create({
          userId: user._id,
          challengeId: parsedChallenge.id || "unknown",
          title: parsedChallenge.title || "Unknown Challenge",
          difficulty: parsedChallenge.difficulty || "Beginner",
          score: json.score || 0,
          passed,
          timeMs,
          mode: "solo",
          isAIGenerated: parsedChallenge.isAIGenerated || false,
        });

        if (passed) {
          user.stats.solved += 1;
          user.stats.lastSolvedDate = new Date();
          const newAvg =
            (user.stats.avgScore * (user.stats.contestsPlayed || 0) +
              json.score) /
            ((user.stats.contestsPlayed || 0) + 1);
          user.stats.avgScore = newAvg;
          user.stats.contestsPlayed = (user.stats.contestsPlayed || 0) + 1;
          user.stats.fastestSolveMs = Math.min(
            user.stats.fastestSolveMs,
            timeMs,
          );
          await user.save();
        }
      }
    }

    res.json(json);
  } catch (e) {
    console.error("LLM judge error:", e.message);
    res.status(500).json({ error: `LLM error: ${e.message}` });
  }
};
