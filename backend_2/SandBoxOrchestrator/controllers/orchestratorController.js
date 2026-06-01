export const createSandbox = async (req, res) => {
  const { userId, challenge } = req.body;
  if (!userId || !challenge) return res.status(400).json({ error: "Missing fields" });
  // TODO: create container, start pty, register in Redis
  return res.status(201).json({ id: "sandbox-123", containerId: "container-abc" });
};

export const getSandbox = async (req, res) => {
  const { id } = req.params;
  // TODO: fetch sandbox state
  return res.status(200).json({ id, status: "running" });
};
