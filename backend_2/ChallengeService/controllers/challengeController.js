import { getOrGenerateChallenge } from "../utilities/challengeUtils.js";

export const generateChallange = async (req, res) => {
  // Cleanup previous sandbox via app.locals state

  const userId = "hussain"
  if (!userId) {
    res.status(400).json({
      success: false,
      message: "The userId is not defined.",
    });
    return;
  }

  /*
{
  "title": "Challenge Title",
  "difficulty": "${level}",
  "description": "Clear description of what the user needs to do. Use backticks for git commands and filenames.",
  "hints": ["Hint 1", "Hint 2", "Hint 3"],
  "setupCommands": ["git init", "echo 'hello' > file.txt", "git add .", "git commit -m 'Initial commit'"],
  "validationContext": "Detailed criteria for the judge: what files should exist, what the git log should show, what branches should exist, etc."
}`
  */

  const difficulty = req.query.difficulty || "";
  const modelName = req.query.model || "gemini-2.5-flash";
 
  const result = await getOrGenerateChallenge(difficulty, modelName);
  if (!result)
    return res.status(404).json({ error: "No challenges available" });

  console.log(result)
  console.log(
    `  📝 Solo challenge (${result.source}): ${result.challenge.title} [${result.challenge.difficulty}]`,
  );

  res.status(200).json({
    id: result.challenge.id,
    title: result.challenge.title,
    difficulty: result.challenge.difficulty,
    description: result.challenge.description,
    setupCommands: result.challenge.setupCommands,
    hints: result.challenge.hints,
    isAIGenerated: result.challenge.isAIGenerated,

  });
};
