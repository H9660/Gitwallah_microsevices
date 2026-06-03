export async function getWSData(userId, challenge) {
  const ORCHESTRATOR_URL = process.env.ORCHESTRATOR_URL_SERVICE_URL || 'http://localhost:4005';
  const url = `${ORCHESTRATOR_URL.replace(/\/$/, '')}/api/orchestrator/create`;

  try {

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, challenge }),
    });

    if (!res.ok) {
      console.error('Orchestrator service responded with status', res.status);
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
