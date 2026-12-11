import { initDB, getDB } from '../database/init.js';

export async function createSession(userId, phoneNumber, sessionPath, pairingCode = '') {
  const db = await getDB();
  const result = await db.run(
    'INSERT INTO whatsapp_sessions (user_id, phone_number, session_path, pairing_code, status) VALUES (?, ?, ?, ?, ?)',
    [userId, phoneNumber, sessionPath, pairingCode, 'disconnected']
  );
  return { session_id: result.lastID, user_id: userId, phone_number: phoneNumber, status: 'disconnected' };
}

export async function getUserSessions(userId) {
  const db = await getDB();
  const rows = await db.all('SELECT * FROM whatsapp_sessions WHERE user_id = ?', [userId]);
  return rows;
}

export async function getFreeLimit() {
  return parseInt(process.env.MAX_FREE_NUMBERS || '1', 10);
}

export async function getPremiumLimit() {
  return parseInt(process.env.MAX_PREMIUM_NUMBERS || '10', 10);
}

export async function countUserSessions(userId) {
  const db = await getDB();
  const row = await db.get('SELECT COUNT(*) as count FROM whatsapp_sessions WHERE user_id = ?', [userId]);
  return row.count;
}
