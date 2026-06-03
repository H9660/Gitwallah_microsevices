import { getOrGenerateChallenge } from "../utilities/challengeUtils.js";
import { getWSData } from "../utilities/orchestrationUtil.js";
import client from "../utilities/redisUtils.js";
export const generateChallange = async (req, res) => {
  // Cleanup previous sandbox via app.locals state

  const userId = req.userId;
  const difficulty = req.query.difficulty || "";
  const modelName = req.query.model || "gemini-2.5-flash";
  const sessionId = req.query.sessionId || null;
  if (!userId) {
    res.status(400).json({
      success: false,
      message: "The userId is not defined.",
    });
    return;
  }

  console.log(sessionId);
  if (sessionId) {
    try {
      const redisKey = `sandbox:${sessionId}`;
      const sessionData = await client.get(redisKey);
      // console.log(sessionData);
      const parsedSessionData = JSON.parse(sessionData)
      if (
        parsedSessionData &&
        parsedSessionData.challenge &&
        parsedSessionData.challenge.difficulty == difficulty
      ) {
        console.log("here");
        const ORCHESTRATOR_HOST = process.env.ORCHESTRATOR_HOST || "localhost";
        const ORCHESTRATOR_PORT = process.env.ORCHESTRATOR_PORT || 4005;
        const wsUrl = `ws://${ORCHESTRATOR_HOST}:${ORCHESTRATOR_PORT}/orchestrator/ws/${sessionId}`;
        const challenge = parsedSessionData.challenge;
        res.status(200).json({
          success: true,
          wsUrl,
          challenge,
          sessionId,
        });
        return;
      }
    } catch (err) {
      console.error("Failed to store sandbox in Redis:", err.message);
    }
  }

  const result = await getOrGenerateChallenge(difficulty, modelName);
  if (!result) res.status(404).json({ error: "No challenges available" });

  let wsData = null;
  try {
    // call orchestrator to see if the
    wsData = await getWSData(userId, result.challenge, sessionId);
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
    return;
  }
  // get the wsurl and store wsurl and challenge into redis and set with an expiry
  if (wsData && wsData.wsUrl) {
    res.status(200).json({
      challenge: result.challenge,
      sessionId: wsData.sessionId,
      wsUrl: wsData.wsUrl,
    });
  } else {
    res.status(500).json({
      sucess: false,
      error: "Wsurl could not be generated.",
    });
  }
};
