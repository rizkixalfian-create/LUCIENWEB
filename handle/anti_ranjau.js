/**
 * ANTI RANJAU - modul tambahan (add-only)
 * Memoderasi audio yang ditempel pada stickerMessage di grup.
 * Data disimpan terpisah di database/additional/anti_ranjau.json.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import config from '../config.js';
import { getGroupMetadata } from '../lib/cache.js';
import { isOwner } from '../lib/users.js';
import { downloadMedia } from '../lib/utils.js';

const FILE = path.resolve('database/additional/anti_ranjau.json');
const MAX_AUDIO = 2000;
const MAX_BYTES = 12 * 1024 * 1024;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
let state;

function fresh() { return { groups: {}, global: { items: [] } }; }
function load() {
  if (state) return state;
  try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { state = fresh(); }
  state.groups ||= {}; state.global ||= { items: [] };
  return state;
}
function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(load(), null, 2));
  fs.renameSync(tmp, FILE);
}
function groupData(jid) {
  const s = load();
  s.groups[jid] ||= { enabled: false, kick: false, auto: false, localOnly: false, items: [], safeHashes: [], warnings: {} };
  s.groups[jid].safeHashes ||= [];
  return s.groups[jid];
}
function unwrap(msg) {
  let m = msg?.message || msg;
  for (let i = 0; i < 8 && m; i++) {
    const next = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m.documentWithCaptionMessage?.message;
    if (!next) break;
    m = next;
  }
  return m || {};
}
function getAudioSticker(message) {
  const m = unwrap(message);
  const sticker = m.stickerMessage;
  return sticker?.audioMessage ? { sticker, audio: sticker.audioMessage } : null;
}
function getQuotedSticker(message) {
  const m = unwrap(message);
  for (const v of Object.values(m)) {
    const q = v?.contextInfo?.quotedMessage;
    if (q) {
      const inner = unwrap({ message: q });
      if (inner.stickerMessage?.audioMessage) return { quoted: q, sticker: inner.stickerMessage, audio: inner.stickerMessage.audioMessage, stanzaId: v.contextInfo?.stanzaId, participant: v.contextInfo?.participant };
      if (inner.stickerMessage) return { quoted: q, sticker: inner.stickerMessage, audio: null, stanzaId: v.contextInfo?.stanzaId, participant: v.contextInfo?.participant };
    }
  }
  return null;
}
function bytes(value) { return Buffer.isBuffer(value) ? value : Buffer.from(value || []); }
function audioMime(audio) {
  const mime = String(audio?.mimetype || 'audio/ogg').split(';')[0].trim().toLowerCase();
  return mime.startsWith('audio/') ? mime : 'audio/ogg';
}
async function getAudioBuffer(sock, message, audio, quoteInfo = null) {
  // downloadMedia mengambil media proto dari { key, message }; gunakan audioMessage
  // yang menempel pada sticker, bukan file webp stikernya.
  const synthetic = { key: { ...(message?.key || {}), ...(quoteInfo?.stanzaId ? { id: quoteInfo.stanzaId } : {}), ...(quoteInfo?.participant ? { participant: quoteInfo.participant } : {}), fromMe: false }, message: { audioMessage: audio } };
  const filename = await downloadMedia(synthetic);
  if (!filename) throw new Error('Audio stiker tidak dapat diunduh');
  const full = path.resolve('tmp', filename);
  try {
    const data = fs.readFileSync(full);
    if (!data.length || data.length > MAX_BYTES) throw new Error('Ukuran audio tidak valid atau melebihi batas 12 MB');
    return data;
  } finally { try { fs.unlinkSync(full); } catch {} }
}
function fingerprint(buffer) { return crypto.createHash('sha256').update(buffer).digest('hex'); }
function findItem(g, hash) {
  if (g.safeHashes?.includes(hash)) return null;
  const local = g.items.find(x => x.hash === hash);
  if (local) return { item: local, scope: 'grup' };
  const global = load().global.items.find(x => x.hash === hash);
  return global ? { item: global, scope: 'global' } : null;
}
async function geminiCheck(buffer, mime) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum dipasang di environment server');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(key)}`;
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [
      { text: 'Analisis audio berikut untuk moderasi grup WhatsApp. Tentukan apakah audio berisi ucapan, nyanyian, atau suara seksual eksplisit/dewasa (pornografi, desahan seksual eksplisit, ajakan seksual eksplisit). Jangan tandai hanya karena kata kasar, suara napas biasa, musik, atau konteks ambigu. Kembalikan JSON saja: {"adult":true|false,"confidence":0-1,"reason":"singkat"}. Jika tidak yakin, adult=false.' },
      { inline_data: { mime_type: mime, data: buffer.toString('base64') } }
    ] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message || `Gemini HTTP ${response.status}`);
  const text = body?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  const parsed = JSON.parse(text.replace(/^```json\s*|```$/g, '').trim());
  return { adult: parsed.adult === true && Number(parsed.confidence) >= 0.8, confidence: Number(parsed.confidence) || 0, reason: String(parsed.reason || 'Tidak ada alasan') };
}
async function reply(sock, jid, message, text) {
  return sock.sendMessage(jid, { text }, message ? { quoted: message } : {});
}
async function adminCheck(sock, info) {
  const meta = await getGroupMetadata(sock, info.remoteJid);
  const participants = meta?.participants || [];
  const senderAdmin = participants.some(p => p.admin && [p.id, p.phoneNumber].includes(info.sender)) || participants.some(p => p.admin && [p.id, p.phoneNumber].includes(info.senderLid));
  const botId = sock.user?.id || sock.user?.jid || '';
  const botAdmin = participants.some(p => p.admin && (p.id === botId || p.phoneNumber === botId || (botId && p.id?.split(':')[0] === botId.split(':')[0])));
  return { meta, senderAdmin, botAdmin };
}
async function deleteOffense(sock, info) {
  const key = info.message?.key || {};
  await sock.sendMessage(info.remoteJid, { delete: { ...key, remoteJid: info.remoteJid, participant: key.participant || info.senderLid || info.sender, participantAlt: key.participantAlt || info.sender, fromMe: false } });
}
async function command(sock, info, g) {
  const { command: cmd, content = '', message, remoteJid, sender, senderLid } = info;
  const arg = content.trim().toLowerCase();
  const owner = isOwner(senderLid) || isOwner(sender);
  const { senderAdmin } = await adminCheck(sock, info);
  const isAdmin = senderAdmin || owner;
  const quoted = getQuotedSticker(message);
  const requireAdmin = async () => { if (!isAdmin) await reply(sock, remoteJid, message, 'Perintah ini hanya untuk admin grup.'); return isAdmin; };
  if (cmd === 'antiranjau') {
    if (!(await requireAdmin())) return true;
    if (arg === 'on') g.enabled = true;
    else if (arg === 'off') g.enabled = false;
    else if (arg === 'kick on') g.kick = true;
    else if (arg === 'kick off') g.kick = false;
    else if (arg === 'auto on') {
      if (!process.env.GEMINI_API_KEY) { await reply(sock, remoteJid, message, 'Pasang GEMINI_API_KEY di environment server terlebih dahulu.'); return true; }
      g.auto = true;
    } else if (arg === 'auto off') g.auto = false;
    else { await reply(sock, remoteJid, message, '*Pengaturan ANTI RANJAU*\n.antiranjau on/off\n.antiranjau kick on/off\n.antiranjau auto on/off'); return true; }
    save(); await reply(sock, remoteJid, message, `ANTI RANJAU: ${g.enabled ? 'ON' : 'OFF'} | Kick langsung: ${g.kick ? 'ON' : 'OFF'} | AI: ${g.auto ? 'ON' : 'OFF'}`); return true;
  }
  if (cmd === 'setranjau' && arg === 'grup') {
    if (!owner) { await reply(sock, remoteJid, message, 'Perintah ini khusus owner.'); return true; }
    g.localOnly = true; save(); await reply(sock, remoteJid, message, 'Mode daftar ranjau khusus grup ini diaktifkan.'); return true;
  }
  if (cmd === 'setranjau') {
    if (!(await requireAdmin())) return true;
    if (!quoted?.audio) { await reply(sock, remoteJid, message, 'Balas stiker yang memiliki audio dengan .setranjau.'); return true; }
    try { const buf = await getAudioBuffer(sock, { key: message.key }, quoted.audio, quoted); const hash = fingerprint(buf); if (!g.items.some(x => x.hash === hash)) g.items.push({ hash, createdAt: Date.now(), by: sender, reason: 'manual' }); save(); await reply(sock, remoteJid, message, 'Audio berhasil didaftarkan sebagai ranjau di grup ini.'); } catch (e) { await reply(sock, remoteJid, message, `Gagal mendaftarkan audio: ${e.message}`); }
    return true;
  }
  if (cmd === 'bukanranjau') {
    if (!(await requireAdmin())) return true;
    if (!quoted?.audio) { await reply(sock, remoteJid, message, 'Balas stiker bersuara dengan .bukanranjau.'); return true; }
    try { const buf = await getAudioBuffer(sock, { key: message.key }, quoted.audio, quoted); const hash = fingerprint(buf); g.items = g.items.filter(x => x.hash !== hash); g.safeHashes ||= []; if (!g.safeHashes.includes(hash)) g.safeHashes.push(hash); g.warnings ||= {}; save(); await reply(sock, remoteJid, message, 'Audio ditandai aman untuk grup ini.'); } catch (e) { await reply(sock, remoteJid, message, `Gagal memproses audio: ${e.message}`); }
    return true;
  }
  if (cmd === 'listranjau') {
    if (!(await requireAdmin())) return true;
    const list = [...g.items, ...load().global.items];
    await reply(sock, remoteJid, message, list.length ? `*DAFTAR RANJAU (${list.length})*\n${list.slice(0, 100).map((x,i)=>`${i+1}. ${x.hash.slice(0,16)}… | ${x.reason || 'manual'}`).join('\n')}` : 'Belum ada audio terdaftar.'); return true;
  }
  if (cmd === 'cekranjau') {
    if (!(await requireAdmin())) return true;
    if (!quoted?.audio) { await reply(sock, remoteJid, message, 'Balas stiker bersuara dengan .cekranjau.'); return true; }
    try { const buf = await getAudioBuffer(sock, { key: message.key }, quoted.audio, quoted); const hit = findItem(g, fingerprint(buf)); await reply(sock, remoteJid, message, hit ? `TERDAFTAR sebagai ranjau (${hit.scope}).` : 'Tidak ditemukan dalam daftar ranjau.'); } catch(e) { await reply(sock, remoteJid, message, `Gagal memeriksa: ${e.message}`); }
    return true;
  }
  if (cmd === 'hapusranjau') {
    if (!owner) { await reply(sock, remoteJid, message, 'Perintah ini khusus owner.'); return true; }
    if (arg === 'semua') { const data = load(); for (const group of Object.values(data.groups)) { group.items = []; group.safeHashes = []; } data.global.items = []; save(); await reply(sock, remoteJid, message, 'Semua daftar ranjau di seluruh grup telah dihapus.'); return true; }
    const n = Number(arg); if (!Number.isInteger(n) || n < 1 || n > g.items.length) { await reply(sock, remoteJid, message, 'Nomor tidak valid. Gunakan .listranjau lalu .hapusranjau <no>.'); return true; }
    g.items.splice(n - 1, 1); save(); await reply(sock, remoteJid, message, `Audio nomor ${n} dihapus dari daftar grup ini.`); return true;
  }
  return false;
}

export default {
  name: 'anti-ranjau', priority: 2,
  async process(sock, info) {
    if (!info?.isGroup || !info.remoteJid?.endsWith('@g.us')) return true;
    const g = groupData(info.remoteJid);
    const commands = new Set(['antiranjau','setranjau','bukanranjau','listranjau','cekranjau','hapusranjau']);
    if (commands.has(info.command)) return await command(sock, info, g) ? false : true;
    if (!g.enabled) return true;

    const hitSticker = getAudioSticker(info.message);
    if (!hitSticker || info.fromMe) return true;
    const { meta, botAdmin } = await adminCheck(sock, info);
    const participants = meta?.participants || [];
    const senderAdmin = participants.some(p => p.admin && [p.id,p.phoneNumber].includes(info.sender)) || participants.some(p => p.admin && [p.id,p.phoneNumber].includes(info.senderLid));
    if (senderAdmin || isOwner(info.sender) || isOwner(info.senderLid)) return true;
    if (!botAdmin) return true;

    let buffer;
    try { buffer = await getAudioBuffer(sock, info.message, hitSticker.audio); }
    catch (e) { console.warn('[ANTI RANJAU] Audio tidak bisa diunduh:', e.message); return true; }
    const hash = fingerprint(buffer);
    let result = findItem(g, hash);
    if (!result && g.auto) {
      try {
        const verdict = await geminiCheck(buffer, audioMime(hitSticker.audio));
        if (verdict.adult) {
          g.items.push({ hash, createdAt: Date.now(), by: info.sender, reason: 'gemini', confidence: verdict.confidence, note: verdict.reason });
          save(); result = { item: g.items[g.items.length - 1], scope: 'grup' };
        }
      } catch (e) { console.warn('[ANTI RANJAU] Penilaian AI gagal:', e.message); }
    }
    if (!result) return true;

    try { await deleteOffense(sock, info); } catch (e) { console.warn('[ANTI RANJAU] Gagal hapus pesan:', e.message); return true; }
    g.warnings ||= {};
    const count = (Number(g.warnings[info.sender]) || 0) + 1;
    g.warnings[info.sender] = count; save();
    const mention = info.sender ? `@${info.sender.split('@')[0]}` : 'Pengirim';
    if (g.kick || count >= 3) {
      try { await sock.groupParticipantsUpdate(info.remoteJid, [info.sender], 'remove'); await sock.sendMessage(info.remoteJid, { text: `ANTI RANJAU: audio terlarang dihapus. ${mention} dikeluarkan dari grup.`, mentions: [info.sender] }); }
      catch (e) { await sock.sendMessage(info.remoteJid, { text: `ANTI RANJAU: audio terlarang dihapus. ${mention} sudah mencapai ${count} pelanggaran, tetapi bot gagal mengeluarkannya: ${e.message}`, mentions: [info.sender] }); }
    } else {
      await sock.sendMessage(info.remoteJid, { text: `⚠️ ANTI RANJAU\n${mention}, audio tersebut terdaftar sebagai ranjau dan telah dihapus. Peringatan ${count}/3. Pada pelanggaran ke-3 kamu akan dikeluarkan.`, mentions: [info.sender] });
    }
    return false;
  }
};
