/** One-time interactive MTProto login for Lucien Preset Sync. */
import fs from 'node:fs';
import path from 'node:path';
import input from 'input';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';

const secretDir = path.resolve('.secrets');
const configPath = path.join(secretDir, 'telegram-preset.config.json');
const sessionPath = path.join(secretDir, 'telegram-preset.session');
fs.mkdirSync(secretDir, { recursive: true, mode: 0o700 });

let config;
if (fs.existsSync(configPath)) {
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
} else {
  const apiId = Number(await input.text('Masukkan Telegram API ID: '));
  const apiHash = (await input.password('Masukkan Telegram API Hash (input disembunyikan): ')).trim();
  if (!Number.isSafeInteger(apiId) || apiId <= 0 || !/^[a-f0-9]{20,}$/i.test(apiHash)) {
    throw new Error('API ID atau API Hash tidak valid.');
  }
  config = { apiId, apiHash, channel: '@presetdizzy' };
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), { mode: 0o600 });
}

if (!Number.isSafeInteger(Number(config.apiId)) || !config.apiHash) {
  throw new Error(`Konfigurasi tidak valid: ${configPath}`);
}
const saved = fs.existsSync(sessionPath) ? fs.readFileSync(sessionPath, 'utf8').trim() : '';
const client = new TelegramClient(new StringSession(saved), Number(config.apiId), config.apiHash, {
  connectionRetries: 5,
  requestRetries: 3,
  useWSS: false,
});

try {
  await client.start({
    phoneNumber: async () => input.text('Nomor Telegram (format +62...): '),
    phoneCode: async () => input.text('Kode login Telegram: '),
    password: async () => input.password('Password 2FA (jika diminta): '),
    onError: (error) => console.error('Login Telegram:', error?.message || error),
  });
  const session = client.session.save();
  fs.writeFileSync(sessionPath, session, { mode: 0o600 });
  try { fs.chmodSync(configPath, 0o600); fs.chmodSync(sessionPath, 0o600); } catch {}
  const channel = await client.getEntity(config.channel || '@presetdizzy');
  console.log('\nLOGIN MTProto BERHASIL');
  console.log(`Channel dapat diakses: ${config.channel || '@presetdizzy'}`);
  console.log(`Channel ID: ${channel.id?.toString?.() || 'tersedia'}`);
  console.log('Sesi tersimpan lokal di .secrets/telegram-preset.session');
  console.log('Jangan bagikan folder .secrets kepada siapa pun.');
} finally {
  await client.disconnect().catch(() => {});
}
