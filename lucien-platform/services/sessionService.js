export const startBotSession = async (sessionId) => ({ started: true, session_id: sessionId });
export const stopBotSession = async (sessionId) => ({ stopped: true, session_id: sessionId });
export const restartBotSession = async (sessionId) => ({ restarted: true, session_id: sessionId });
