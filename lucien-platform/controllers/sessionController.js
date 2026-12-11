export const listSessions = async (req, res) => res.json({ sessions: [] });
export const connectSession = async (req, res) => res.json({ connected: true });
export const disconnectSession = async (req, res) => res.json({ disconnected: true });
export const restartSession = async (req, res) => res.json({ restarted: true });
