import { generateChallengeWithAI } from "./aiUtil.js";
import staticChallenges from './challenges.js'
// ── Module-level state ──────────────────────────────────
let usedStaticIds = [];
let previousTopics = [];
const AI_URL = process.env.AI_SERVICE_URL;
/**
 * Pick a random static challenge, avoiding recently used ones.
 */

export function pickStaticChallenge(difficulty) {
  console.log("here");
  let available = staticChallenges.filter(c => !usedStaticIds.includes(c.id));
  if (difficulty) available = available.filter(c => c.difficulty === difficulty);
  if (available.length === 0) {
    usedStaticIds = [];
    available = difficulty ? staticChallenges.filter(c => c.difficulty === difficulty) : staticChallenges;
  }
  if (available.length === 0) return null;
  const challenge = available[Math.floor(Math.random() * available.length)];
  usedStaticIds.push(challenge.id);
  return challenge;
}

/**
 * Try AI generation first, fall back to static challenge.
 */

// here we are using the strategy patterns
export const getOrGenerateChallenge = async (difficulty, modelName) => {
  // send an api call to AI service at AI_URL. The logic resides in the AIService
  let challenge = await generateChallengeWithAI(difficulty || undefined, modelName);
  if (challenge) return { challenge, source: 'ai' };
  console.warn("AI is not working so we are using static challenges");
  const staticChallenge = pickStaticChallenge(difficulty || undefined);
  if (!staticChallenge) return null;
  return {
    challenge: {
      id: staticChallenge.id,
      title: staticChallenge.title,
      difficulty: staticChallenge.difficulty,
      description: staticChallenge.description,
      hints: staticChallenge.hints,
      setupCommands: null,
      setup: staticChallenge.setup,
      validationContext: staticChallenge.validationContext,
      isAIGenerated: false,
    },
    source: 'static',
  };
}

/**
 * Run setup commands or setup function in a challenge directory.
 */

// lazy init here and also reusing the object

