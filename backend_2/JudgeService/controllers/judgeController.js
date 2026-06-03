import User from "../models/User.js";
import ChallengeResult from "../models/ChallengeResult.js";
import { judgeChallenge } from "../utilities/aiUtil.js";

import client from "../utilities/redisUtils.js";

export const judgeSolution = async (req, res) => {
  // Access solo state from app.locals (set by server.js)
  const userId = req.userId;
  const modelName = req.body.model || "gemini-2.5-flash";
  const timeMs = req.body.elapsed || 0;
  const sessionId = req.body.sessionId;
  const sandboxKey = `sandbox:${sessionId}`;
  const historyKey = `${sandboxKey}:output`;
  console.log(sandboxKey);
  console.log(historyKey);

  const [sandboxRaw, historyRaw] = await Promise.all([
    client.get(sandboxKey),
    client.get(historyKey),
  ]);

  const sandbox = sandboxRaw ? JSON.parse(sandboxRaw) : null;
  const history = historyRaw ? JSON.parse(historyRaw) : null;

  console.log(sandbox);
  console.log(history);

  if (!sandbox || !sandbox.challenge || !history || !history.data) {
    res.status(500).json({
      success: false,
      error: "Error getting challenge details.",
    });
    return;
  }

  // const repoState = await getRepoState();
  try {
    const json = await judgeChallenge(
      sandbox.challenge,
      history.data,
      modelName,
    );
  
    // Save score if logged in
    const parsedChallenge = sandbox.challenge
    if (req.userId && json.passed !== undefined) {
      const user = await User.findById(req.userId);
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
