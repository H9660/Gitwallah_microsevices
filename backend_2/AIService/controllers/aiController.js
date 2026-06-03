import {
  getChallengePrompt,
  getJudgePrompt,
  generateContent,
  parseGeminiJSON,
} from "../utilities/aiUtil.js";
export const generateChallengeWithAI = async (req, res) => {
  const difficulty = req.body.difficulty;
  const modelName = req.body.modelName;
  const difficultyGuide = {
    Beginner:
      "Simple tasks: git init, add, commit, branch, checkout, status, diff, log. Single-step or two-step operations.",
    Intermediate:
      "Multi-step tasks: merge conflicts, cherry-pick, rebase, stash, amend, reset, tag, remote operations. Requires combining 2-4 commands.",
    Advanced:
      "Complex scenarios: interactive rebase, bisect, reflog recovery, subtree merge, filter-branch, worktrees, complex conflict resolution, patch creation. Requires deep Git knowledge.",
  };

  const level =
    difficulty ||
    ["Beginner", "Intermediate", "Advanced"][Math.floor(Math.random() * 3)];

  const prompt = getChallengePrompt(
    difficulty,
    difficultyGuide[difficulty],
    modelName,
  );

  try {
    let text;
    try {
      if (!modelName)
        throw new Error("API_KEY for openrouter is not set for fallback.");

      text = await generateContent(modelName, prompt);
      console.log(text);
    } catch (err) {
      res.status(500).json({
        success: false,
        error: err.message,
      });
      return;
    }

    const challenge = parseGeminiJSON(text);

    if (
      !challenge.title ||
      !challenge.description ||
      !challenge.setupCommands ||
      !challenge.validationContext
    ) {
      console.error("AI challenge missing required fields");
      return null;
    }

    return res.status(200).json({
      id: `ai-${Date.now()}`,
      title: challenge.title,
      difficulty: challenge.difficulty || level,
      description: challenge.description,
      hints: challenge.hints || [],
      setupCommands: challenge.setupCommands,
      validationContext: challenge.validationContext,
      isAIGenerated: true,
    });
  } catch (e) {
    console.error("AI challenge generation failed:", e.message);
    return null;
  }
};

export const judgeSolution = async (req, res) => {
  const { challenge, terminalHistory, modelName } = req.body;
  const prompt = getJudgePrompt(
    challenge,
    terminalHistory,
    modelName,
  );
  try {
    let text;
    try {
      if (!modelName)
        throw new Error("API_KEY for openrouter is not set for fallback.");

      text = await generateContent(modelName, prompt);
    } catch (err) {
      res.status(500).json({
        success: false,
        error: err.message,
      });
      return;
    }

    const parsedResult = parseGeminiJSON(text);
    return res.status(200).json(parsedResult);
  } catch (e) {
    return {
      passed: false,
      score: 0,
      feedback: e.message || "Error parsing",
      details: "Could not parse structured response",
    };
  }
};
