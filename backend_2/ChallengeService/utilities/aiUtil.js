export async function generateChallengeWithAI(difficulty, modelName) {
  const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:4004';
  const url = `${AI_URL.replace(/\/$/, '')}/api/ai/generate`;
  console.log(url)
  try {
    console.log(difficulty)
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty, modelName }),
    });

    if (!res.ok) {
      console.error('AI service responded with status', res.status);
      console.log(res.body)
      return null;
    }

    const data = await res.json();
    // AIService may return the challenge directly or wrap it in { challenge }
    if (!data) return null;
    return data.challenge || data;
  } catch (err) {
    console.error('Error calling AI service:', err.message || err);
    return null;
  }
}
