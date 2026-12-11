import fs from 'node:fs';
import path from 'node:path';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';

const SECRET_DIR = path.resolve('.secrets');
const CONFIG_FILE = path.join(SECRET_DIR, 'telegram-preset.config.json');
const SESSION_FILE = path.join(SECRET_DIR, 'telegram-preset.session');
let clientPromise = null;

export function isMtprotoConfigured() {
  return fs.existsSync(CONFIG_FILE) && fs.existsSync(SESSION_FILE);
}

export async function getPresetTelegramClient() {
  if (clientPromise) return clientPromise;
  clientPromise = (async () => {
    if (!isMtprotoConfigured()) {
      throw new Error('MTProto belum disiapkan. Jalankan: node scripts/telegram-preset-login.js dari Console.');
    }
    const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    const session = fs.readFileSync(SESSION_FILE, 'utf8').trim();
    const apiId = Number(config.apiId);
    if (!Number.isSafeInteger(apiId) || apiId <= 0 || !config.apiHash || !session) {
      throw new Error('Konfigurasi atau sesi MTProto tidak valid. Jalankan ulang proses login.');
    }
    const telegram = new TelegramClient(new StringSession(session), apiId, config.apiHash, {
      connectionRetries: 5,
      requestRetries: 3,
      floodSleepThreshold: 60,
    });
    await telegram.connect();
    if (!(await telegram.checkAuthorization())) {
      await telegram.disconnect().catch(() => {});
      throw new Error('Sesi Telegram tidak terotorisasi. Jalankan ulang node scripts/telegram-preset-login.js.');
    }
    return { client: telegram, channel: config.channel || '@presetdizzy' };
  })().catch((error) => {
    clientPromise = null;
    throw error;
  });
  return clientPromise;
}

export async function disconnectPresetTelegram() {
  const current = clientPromise;
  clientPromise = null;
  if (!current) return;
  try {
    const { client } = await current;
    await client.disconnect();
  } catch {}
}
