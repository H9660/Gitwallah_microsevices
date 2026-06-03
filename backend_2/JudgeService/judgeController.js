import User from "../models/User.js";
import ChallengeResult from "../models/ChallengeResult.js";
import { judgeRepo } from "../utilities/gitUtils.js";
import { getOrGenerateChallenge } from "../utilities/challengeUtils.js";
import client from "../utilities/redisUtils.js";
export const judgeSolution = async (req, res) => {
  // Access solo state from app.locals (set by server.js)

  const userId = req.userId;
  const modelName = req.body.model || "gemini-2.5-flash";
  const timeMs = req.body.elapsed || 0;
  const solokey = `${userId}::solo`;
  const soloSandbox = await client.get(solokey);
  const parsedSoloSandBox = JSON.parse(soloSandbox);
  console.log(parsedSoloSandBox);
  console.log(parsedSoloSandBox.challenge);
  console.log(parsedSoloSandBox.terminalHistory);
  if (!parsedSoloSandBox || !parsedSoloSandBox.challenge) {
    res.status(500).json({
      success: false,
      error: "Error getting challenge details.",
    });
    return;
  }

  const parsedTerminalHistory = parsedSoloSandBox.terminalHistory;
  const challengeDir = parsedSoloSandBox.challengeDir;

  try {
    const json = await judgeRepo(
      parsedSoloSandBox.challenge,
      challengeDir,
      parsedTerminalHistory,
      modelName,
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

    res.status(200).send(json);
  } catch (e) {
    console.error("LLM judge error:", e.message);
    res.status(500).json({ error: `LLM error: ${e.message}` });
  }
};

export const generateChallange = async (req, res) => {
  // Cleanup previous sandbox via app.locals state

  const userId = req.userId;
  if (!userId) {
    res.status(400).json({
      success: false,
      message: "The userId is not defined.",
    });
    return;
  }

  // store the pid of the pty process against the solokey. Then we send data to the process with this pid
  const solokey = `${userId}::solo`;
  let soloSandbox = await client.get(solokey);
  try {
    const parsedSoloSandBox = JSON.parse(soloSandbox);
    if (parsedSoloSandBox && parsedSoloSandBox.challenge) {
      const parsedChallenge = parsedSoloSandBox.challenge;
      res.status(200).json({
        id: parsedChallenge.id,
        title: parsedChallenge.title,
        difficulty: parsedChallenge.difficulty,
        description: parsedChallenge.description,
        hints: parsedChallenge.hints,
        isAIGenerated: parsedChallenge.isAIGenerated,
      });
      return;
    }
  } catch (err) {
    throw new Error(err.message);
  }

  // corrresponding to this userid we will see if we have a container present
  // key could be userid::solo -> containerid
  // and for duel it would be userid::duel -> containeri

  const difficulty = req.query.difficulty || "";
  const modelName = req.query.model || "gemini-2.0-flash";

  // const result = await getOrGenerateChallenge(difficulty, modelName);
  // if (!result)
  //   return res.status(404).json({ error: "No challenges available" });
  const result = {
    challenge: {
      id: "challenge-123",
      title: "Two Sum",
      difficulty: "Beginnerl",
      description:
        "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
      hints: ["Try using a hash map", "Check complement values"],
      isAIGenerated: false,
    },
  };
  // ── Factory creates the sandbox ──
  try {
    soloSandbox = factory.createSoloSandbox(userId, result.challenge);
    if (soloSandbox && soloSandbox?.ptyProcess)
      req.app.locals.ptyProcessMap.set(solokey, soloSandbox.ptyProcess);
  } catch (e) {
    console.error("Challenge setup failed:", e.message);
    return res.status(500).json({ error: "Challenge setup failed" });
  }

  // Wire pty output → all solo WS clients via app.locals broadcast helper
  const broadcastToSolo = req.app.locals.broadcastToSolo;
  if (soloSandbox && soloSandbox.ptyProcess) {
    // this is the output that the process will get when it runs, we save it to terminalHistory and also broadcast to any connected solo clients
    soloSandbox.ptyProcess.onData(async (data) => {
      soloSandbox.terminalHistory += data;
      if (soloSandbox.terminalHistory.length > 50000) {
        soloSandbox.terminalHistory = soloSandbox.terminalHistory.slice(-40000);
      }

      await client.set(
        solokey,
        JSON.stringify({
          containerId: soloSandbox.containerId,
          challenge: soloSandbox.challenge,
          terminalHistory: soloSandbox.terminalHistory,
        }),
        {
          EX: 300, // 5 mins
        },
      );

      broadcastToSolo(soloSandbox, { type: "output", data });
    });

    soloSandbox.ptyProcess.onExit(() => {
      req.app.locals.ptyProcessMap.delete(solokey);
    });
  }

  // console.log(
  //   `  📝 Solo challenge (${result.source}): ${result.challenge.title} [${result.challenge.difficulty}]`,
  // );

  //   const res = {
  //   status: jest.fn().mockReturnThis(),
  //   json: jest.fn()
  // };

  res.status(200).json({
    id: "challenge-123",
    title: "Two Sum",
    difficulty: "Beginner",
    description:
      "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
    hints: ["Try using a hash map", "Check complement values"],
    isAIGenerated: false,
  });

  // res.status(200).json({
  //   id: result.challenge.id,
  //   title: result.challenge.title,
  //   difficulty: result.challenge.difficulty,
  //   description: result.challenge.description,
  //   hints: result.challenge.hints,
  //   isAIGenerated: result.challenge.isAIGenerated,
  // });
};
