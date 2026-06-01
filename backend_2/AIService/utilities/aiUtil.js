import { OpenRouter } from "@openrouter/sdk";
import dotenv from "dotenv";
dotenv.config();

let apiKey = process.env.OPENROUTER_API_KEY;
let aiClient = null;
// here we are using the singleton pattern for the model
export const getAIClient = () => {
  if (aiClient) return aiClient;
  if (!apiKey) {
    return null;
  } else {
    aiClient = new OpenRouter({
      apiKey: apiKey,
    });
    return aiClient;
  }
};

export const generateContent = async (modelName, prompt) => {
  aiClient = getAIClient();
  const response = await aiClient.chat.send({
    chatRequest: {
      model: modelName,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    },
  });
  return response.choices[0].message.content;
};

export const getChallengePrompt = (level, guide) => {
  const prompt = `You are a Git challenge designer for an interactive Git training app. Generate a UNIQUE and CREATIVE git challenge.

DIFFICULTY: ${level}
GUIDE: ${guide}

Generate a challenge with:
1. A catchy title
2. A clear description of the task the user must complete
3. 2-4 helpful hints
4. Shell commands to set up the initial git repository state (these will run in an empty temp directory)
5. Validation criteria for the AI judge to check the solution

CRITICAL RULES FOR SETUP COMMANDS:
- The commands run in a fresh empty directory on Linux with git installed
- Always start with "git init" if you need a git repo
- Use only basic shell commands: git, echo, cat, mkdir, touch, cp, mv, sed
- Each command must be a single line (no multi-line heredocs)
- To write file content, use: echo "content" > file.txt  or  echo "line" >> file.txt
- Do NOT use interactive commands (no vim, no editors, no git rebase -i)
- Do NOT use "cat << EOF" or heredoc syntax
- Make sure all git commands will succeed (add before commit, create branch before checkout, etc.)
- For branch operations, use "git checkout -b branchname" to c  reate and switch in one go if the branch doesn't exist yet.
- Keep setup to 30 commands or fewer
- VERY VERY IMPORTANT: MAKE SURE THAT THE ORDER OF SETUP COMMANDS ARE VALID AND WILL NOT CAUSE ANY ERRORS
- Make the scenario realistic and practical

Respond in this EXACT JSON format (no markdown, no code blocks, just raw JSON):
{
  "title": "Challenge Title",
  "difficulty": "${level}",
  "description": "Clear description of what the user needs to do. Use backticks for git commands and filenames.",
  "hints": ["Hint 1", "Hint 2", "Hint 3"],
  "setupCommands": ["git init", "echo 'hello' > file.txt", "git add .", "git commit -m 'Initial commit'"],
  "validationContext": "Detailed criteria for the judge: what files should exist, what the git log should show, what branches should exist, etc."
}`;
  return prompt;
};

export const getJudgePrompt = (
  challenge,
  history,
  repostate,
) => {
  const prompt = `You are a Git challenge judge. Evaluate whether the user successfully completed the challenge.

  CHALLENGE: ${challenge.title}
  DESCRIPTION: ${challenge.description}
  VALIDATION CRITERIA: ${challenge.validationContext}

  CURRENT REPOSITORY STATE:
  ${repoState}

  TERMINAL HISTORY (user's commands):
  ${(history || "").slice(-10000)}

  Based on the validation criteria, evaluate:
  1. Did the user complete the challenge correctly?
  2. Score from 0-100
  3. Brief feedback (what they did well, what could improve)

  Respond in this EXACT JSON format (no markdown, no code blocks):
  {
  "passed": true/false,
  "score": <0-100>,
  "feedback": "<one paragraph of feedback>",
  "details": "<specific details about what was checked>"
  }`;
  return prompt;
};
export function parseGeminiJSON(text) {
  const cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();
  return JSON.parse(cleaned);
}
