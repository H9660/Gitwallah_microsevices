export async function judgeChallenge(
  challenge,
  challengeDir,
  parsedTerminalHistory,
  modelName,
  repostate
) {
  const AI_URL = process.env.AI_SERVICE_URL || "http://localhost:4004";
  const url = `${AI_URL.replace(/\/$/, "")}/api/ai/judge`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challenge, parsedTerminalHistory, modelName, repostate}),
    });

    if (!res.ok) {
      console.error("AI service responded with status", res.status);
      return null;
    }

    const data = await res.json();
    // AIService may return the challenge directly or wrap it in { challenge }
    if (!data) return null;
    return data.challenge || data;
  } catch (err) {
    console.error("Error calling AI service:", err.message || err);
    return null;
  }
}
