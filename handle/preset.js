/**
 * AM PRESET FINDER - Lucien Bot
 * Sumber: preview publik Telegram https://t.me/s/presetdizzy
 *
 * Sinkronisasi:
 * - Backfill riwayat bertahap memakai parameter ?before=<message_id>.
 * - Cursor dan database disimpan atomik di database/additional/am_presets.json.
 * - Sinkronisasi berlanjut setelah restart; item dideduplikasi berdasarkan ID post.
 * - Posting terbaru dipindai berkala selama backfill maupun setelah selesai.
 * - Request diberi jeda dan menghormati Retry-After untuk mengurangi risiko 429.
 *
 * Batas: hanya postingan yang disediakan Telegram melalui preview publik yang dapat
 * dikumpulkan. t.me/s bukan API resmi; akses/markup/riwayat dapat dibatasi Telegram.
 */
import fs from 'fs';
import path from 'path';
import { getPresetTelegramClient, isMtprotoConfigured } from '../lib/presetMtproto.js';

const CHANNEL = 'presetdizzy';
const DB_FILE = path.resolve('database/additional/am_presets.json');
const MAX_RESULTS = 5;
const MESSAGES_PER_PAGE = 100;
const PAGES_PER_CYCLE = 3;
const SYNC_INTERVAL_MS = 90 * 1000;
const LATEST_REFRESH_MS = 5 * 60 * 1000;
const PAGE_DELAY_MS = 1800;

let syncPromise = null;
let lastLatestRefresh = 0;
let schedulerStarted = false;
const SCHEDULER_KEY = Symbol.for('lucienbot.presetFinder.scheduler');

function emptyDb() {
  return {
    version: 3,
    updatedAt: null,
    items: [],
    sync: { cursor: null, complete: false, scannedPosts: 0, lastPageAt: null, lastError: null },
  };
}

function readDb() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return {
      ...emptyDb(), ...parsed,
      items: Array.isArray(parsed.items) ? parsed.items : [],
      sync: { ...emptyDb().sync, ...(parsed.sync || {}) },
    };
  } catch { return emptyDb(); }
}

function writeDb(db) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const temp = `${DB_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify({ version: 3, updatedAt: new Date().toISOString(), items: db.items, sync: db.sync }, null, 2));
  fs.renameSync(temp, DB_FILE);
}

function clean(value) {
  return String(value || '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

function getMessageUrls(message) {
  const text = String(message?.message || '');
  const urls = new Set();
  for (const match of text.matchAll(/https?:\/\/[^\s<>"')\]]+/gi)) urls.add(match[0].replace(/[.,;]+$/, ''));
  for (const entity of message?.entities || []) {
    if (entity?.url && /^https?:\/\//i.test(entity.url)) urls.add(entity.url);
    else if (entity?.className === 'MessageEntityUrl' && Number.isInteger(entity.offset) && Number.isInteger(entity.length)) {
      const value = text.slice(entity.offset, entity.offset + entity.length);
      if (/^https?:\/\//i.test(value)) urls.add(value);
    }
  }
  return [...urls];
}

function parseTelegramMessage(message) {
  const text = String(message?.message || '').replace(/\r/g, '').trim();
  if (!text || !message?.id) return null;
  const lines = text.split(/\n+/).map(clean).filter(Boolean);
  const titleLine = lines.find((line) => /^title\s*:/i.test(line));
  const title = (titleLine ? titleLine.replace(/^title\s*:\s*/i, '') : lines.find((line) =>
    !/^(preset|alight motion|xml project|font|promotion|source|powered by)\b/i.test(line) &&
    !/^https?:\/\//i.test(line) && !/^\d+(?:[.,]\d+)?\s*(?:mb|kb)\s*:?$/i.test(line)
  )) || '';
  const urls = getMessageUrls(message);
  const find = (fn) => urls.find((url) => fn(url.toLowerCase())) || '';
  const links = {
    presetUrl: find((u) => u.includes('alightcreative.com/am/share')),
    xmlUrl: find((u) => u.includes('drive.google.com') || /\.xml(?:$|\?)/i.test(u)),
    fontUrl: find((u) => u.includes('dafont.com') || u.includes('fonts.google.com')),
    promoUrl: find((u) => u.includes('wa.me/')),
  };
  if (!title || !links.presetUrl) return null;
  return {
    id: String(message.id), title: title.slice(0, 120), ...links,
    source: `@${CHANNEL}`, text: text.slice(0, 3000),
    postUrl: `https://t.me/${CHANNEL}/${message.id}`,
  };
}

function parseMessages(messages) {
  const items = [];
  for (const message of messages || []) {
    const item = parseTelegramMessage(message);
    if (item) items.push(item);
  }
  return items;
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function getChannelContext() {
  const { client, channel } = await getPresetTelegramClient();
  const entity = await client.getEntity(channel);
  return { client, entity };
}

function mergeItems(existing, incoming) {
  const map = new Map();
  for (const item of existing || []) if (item?.id) map.set(String(item.id), item);
  for (const item of incoming || []) if (item?.id) map.set(String(item.id), { ...map.get(String(item.id)), ...item });
  return [...map.values()].sort((a, b) => Number(b.id) - Number(a.id));
}

async function syncLatest(db) {
  const { client, entity } = await getChannelContext();
  const messages = await client.getMessages(entity, { limit: MESSAGES_PER_PAGE, offsetId: 0 });
  if (!messages || !messages.length) throw new Error('MTProto tidak mengembalikan postingan terbaru. Periksa akses channel.');
  const incoming = parseMessages(messages);
  db.items = mergeItems(db.items, incoming);
  db.sync.lastLatestAt = new Date().toISOString();
  db.sync.lastLatestScanned = messages.length;
  writeDb(db);
  lastLatestRefresh = Date.now();
}

async function syncBackfillBatch(db) {
  const { client, entity } = await getChannelContext();
  let cursor = db.sync.cursor !== null && db.sync.cursor !== undefined && db.sync.cursor !== '' ? Number(db.sync.cursor) : 0;
  let pages = 0;
  let scannedThisBatch = 0;
  let reachedEnd = false;

  while (pages < PAGES_PER_CYCLE && !reachedEnd) {
    const messages = await client.getMessages(entity, { limit: MESSAGES_PER_PAGE, offsetId: cursor });
    if (!messages || messages.length === 0) {
      reachedEnd = true;
      break;
    }
    const ids = messages.map((message) => Number(message.id)).filter(Number.isSafeInteger);
    if (!ids.length) throw new Error('MTProto mengembalikan pesan tanpa ID valid; cursor tidak diubah.');
    const oldest = Math.min(...ids);
    if (cursor && oldest >= cursor) throw new Error('Cursor MTProto tidak bergerak ke riwayat lebih lama; backfill dihentikan sementara.');

    db.items = mergeItems(db.items, parseMessages(messages));
    scannedThisBatch += ids.length;
    pages += 1;
    cursor = oldest;
    db.sync.cursor = String(cursor);
    db.sync.scannedPosts = Number(db.sync.scannedPosts || 0) + ids.length;
    db.sync.lastPageAt = new Date().toISOString();
    db.sync.lastError = null;
    writeDb(db); // checkpoint setiap halaman supaya aman saat restart
    if (pages < PAGES_PER_CYCLE) await sleep(PAGE_DELAY_MS);
  }

  if (reachedEnd) {
    db.sync.complete = true;
    db.sync.completedAt = new Date().toISOString();
  }
  db.sync.lastBatchAt = new Date().toISOString();
  db.sync.lastBatchPages = pages;
  db.sync.lastBatchScanned = scannedThisBatch;
  db.sync.lastError = null;
  writeDb(db);
  return { pages, scanned: scannedThisBatch, complete: db.sync.complete };
}

async function runSync({ forceLatest = false } = {}) {
  if (syncPromise) return syncPromise;
  syncPromise = (async () => {
    const db = readDb();
    try {
      // Selama backfill berjalan, tetap pantau posting baru yang masuk di bagian atas.
      if (forceLatest || !lastLatestRefresh || Date.now() - lastLatestRefresh >= LATEST_REFRESH_MS) {
        await syncLatest(db);
      }
      if (!db.sync.complete) {
        const result = await syncBackfillBatch(db);
        console.log(`[PRESET] Backfill: ${result.pages} halaman, ${result.scanned} posting diperiksa; total preset ${db.items.length}; selesai=${result.complete}`);
      }
      return db;
    } catch (error) {
      db.sync.lastError = String(error?.message || error).slice(0, 500);
      db.sync.lastErrorAt = new Date().toISOString();
      writeDb(db);
      console.warn('[PRESET] Sinkronisasi Telegram tertunda:', error?.message || error);
      throw error;
    }
  })().finally(() => { syncPromise = null; });
  return syncPromise;
}

function startBackgroundSync() {
  if (schedulerStarted || globalThis[SCHEDULER_KEY]) return;
  schedulerStarted = true;
  globalThis[SCHEDULER_KEY] = true;
  // Jangan menahan proses Node tetap hidup hanya karena scheduler.
  const first = setTimeout(() => runSync().catch(() => {}), 12000);
  first.unref?.();
  const timer = setInterval(() => runSync().catch(() => {}), SYNC_INTERVAL_MS);
  timer.unref?.();
}

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = old;
    }
  }
  return row[b.length];
}

function score(title, query) {
  const a = clean(title).toLowerCase();
  const b = clean(query).toLowerCase();
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.92;
  return 1 - editDistance(a, b) / Math.max(a.length, b.length, 1);
}

function formatResult(item) {
  const lines = [
    '乂 AM PRESET FINDER',
    '',
    `Title: ${item.title.toUpperCase()}`,
    '',
    '[ PRESET ALIGHT MOTION ]',
    item.presetUrl,
  ];
  if (item.xmlUrl) lines.push('', '[ XML PROJECT ]', item.xmlUrl);
  if (item.fontUrl) lines.push('', '[ FONT ]', item.fontUrl);
  if (item.promoUrl) lines.push('', '[ PROMOTION ]', item.promoUrl);
  lines.push('', `Source: ${item.source || '@' + CHANNEL}`, 'Powered by Lucien Bot');
  return lines.join('\n');
}

async function searchPreset(query) {
  const db = readDb();
  // Jika database masih kosong, coba satu sinkronisasi langsung; selebihnya scheduler bekerja sendiri.
  if (!db.items.length) {
    try { await runSync({ forceLatest: true }); } catch {}
  }
  const items = readDb().items;
  if (!items.length) return [];
  return items
    .map((item) => ({ item, score: score(item.title, query) }))
    .filter((entry) => entry.score >= 0.58)
    .sort((a, b) => b.score - a.score || Number(b.item.id) - Number(a.item.id))
    .slice(0, MAX_RESULTS)
    .map((entry) => entry.item);
}

async function reply(sock, jid, message, text) {
  await sock.sendMessage(jid, { text }, message ? { quoted: message } : {});
}

// Modul dimuat saat handler diinisialisasi; sync berjalan di background tanpa menunggu perintah .preset.
if (isMtprotoConfigured()) startBackgroundSync();

export default {
  name: 'AM Preset Finder',
  priority: 3,
  async process(sock, info) {
    if (info?.command !== 'preset') return true;
    if (!info.isGroup || !info.remoteJid?.endsWith('@g.us')) {
      await reply(sock, info.remoteJid, info.message, 'Perintah .preset hanya bisa digunakan di grup WhatsApp.');
      return false;
    }
    const query = clean(info.content);
    if (/^status$/i.test(query)) {
      const db = readDb();
      if (!isMtprotoConfigured()) {
        await reply(sock, info.remoteJid, info.message, 'MTProto belum terhubung. Jalankan node scripts/telegram-preset-login.js dari Console server terlebih dahulu.');
        return false;
      }
      const state = db.sync.complete ? 'Riwayat yang dapat diakses selesai dipindai' : 'Backfill MTProto masih berjalan';
      const lines = [
        '乂 AM PRESET FINDER STATUS',
        `Sumber: @${CHANNEL} (MTProto)`,
        `Preset tersimpan: ${db.items.length}`,
        `Posting diperiksa: ${Number(db.sync.scannedPosts || 0)}`,
        `Cursor: ${db.sync.cursor || 'belum ada'}`,
        `Status: ${state}`,
      ];
      if (db.sync.lastPageAt) lines.push(`Terakhir mengambil halaman: ${db.sync.lastPageAt}`);
      if (db.sync.lastError) lines.push(`Error terakhir: ${db.sync.lastError}`);
      await reply(sock, info.remoteJid, info.message, lines.join('\n'));
      return false;
    }
    if (/^sync$/i.test(query)) {
      if (!isMtprotoConfigured()) {
        await reply(sock, info.remoteJid, info.message, 'MTProto belum terhubung. Jalankan node scripts/telegram-preset-login.js dari Console server terlebih dahulu.');
        return false;
      }
      await reply(sock, info.remoteJid, info.message, 'Sinkronisasi MTProto @presetdizzy dimulai. Proses berjalan bertahap; gunakan .preset status untuk melihat progres.');
      try {
        await runSync({ forceLatest: true });
      } catch (error) {
        console.warn('[PRESET] Sinkronisasi manual gagal:', error?.message || error);
      }
      const db = readDb();
      await reply(sock, info.remoteJid, info.message, `Sinkronisasi batch selesai. ${db.items.length} preset tersimpan; ${Number(db.sync.scannedPosts || 0)} posting diperiksa.\nGunakan .preset status untuk detail.`);
      return false;
    }
    if (!query) {
      const db = readDb();
      const status = db.sync.complete
        ? `Riwayat publik tersinkron: ${db.items.length} preset.`
        : `Sinkronisasi riwayat berjalan bertahap. ${db.items.length} preset tersimpan sejauh ini.`;
      await reply(sock, info.remoteJid, info.message, `Gunakan: .preset nama lagu\nContoh: .preset rechazame\nStatus: .preset status\nSinkronkan: .preset sync\n\n${status}`);
      return false;
    }
    if (!isMtprotoConfigured()) {
      await reply(sock, info.remoteJid, info.message, 'Fitur preset belum terhubung ke Telegram MTProto. Hubungi owner untuk menyelesaikan konfigurasi server.');
      return false;
    }
    try {
      const results = await searchPreset(query);
      if (!results.length) {
        const db = readDb();
        const status = db.sync.complete
          ? 'Riwayat publik yang berhasil diakses sudah selesai dipindai.'
          : db.sync.lastError
            ? `Sinkronisasi belum berhasil: ${db.sync.lastError}. Bot akan mencoba lagi otomatis.`
            : `Riwayat masih dipindai bertahap (${Number(db.sync.scannedPosts || 0)} posting diperiksa, ${db.items.length} preset tersimpan). Coba lagi beberapa menit.`;
        await reply(sock, info.remoteJid, info.message, `Preset "${query}" belum ditemukan di data @${CHANNEL}.\n${status}`);
        return false;
      }
      await reply(sock, info.remoteJid, info.message, results.map(formatResult).join('\n\n━━━━━━━━━━━━━━\n\n'));
    } catch (error) {
      console.error('[PRESET] Error pencarian:', error);
      await reply(sock, info.remoteJid, info.message, 'Gagal membaca database preset. Coba lagi beberapa saat.');
    }
    return false;
  },
};
