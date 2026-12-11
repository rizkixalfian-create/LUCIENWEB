import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import fs from 'fs';
import path from 'path';

const DB_PATH = process.env.DATABASE_URL?.replace('sqlite:', '') || './lucien-platform/database/lucien.db';

export async function getDB() {
  return open({
    filename: DB_PATH,
    driver: sqlite3.Database,
  });
}

export async function initDB() {
  const dbPath = path.dirname(DB_PATH);
  if (!fs.existsSync(dbPath)) fs.mkdirSync(dbPath, { recursive: true });
  const db = await getDB();

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_id TEXT UNIQUE,
      name TEXT,
      email TEXT UNIQUE,
      avatar TEXT,
      role TEXT DEFAULT 'user',
      is_premium INTEGER DEFAULT 0,
      premium_expires_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      plan TEXT,
      status TEXT DEFAULT 'pending',
      started_at DATETIME,
      expired_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS whatsapp_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      phone_number TEXT,
      session_path TEXT,
      status TEXT DEFAULT 'disconnected',
      pairing_code TEXT,
      connected_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS feature_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      feature_key TEXT UNIQUE,
      free_enabled INTEGER DEFAULT 1,
      premium_enabled INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE,
      user_id INTEGER,
      service_type TEXT,
      plan TEXT,
      amount REAL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      proof_path TEXT,
      payment_method TEXT,
      amount REAL,
      status TEXT DEFAULT 'pending',
      verified_by INTEGER,
      verified_at DATETIME,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      user_id INTEGER,
      status TEXT DEFAULT 'open',
      assigned_admin INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id INTEGER,
      sender_type TEXT,
      sender_id INTEGER,
      message_type TEXT DEFAULT 'text',
      content TEXT,
      media_path TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      delivery_status TEXT DEFAULT 'sent',
      FOREIGN KEY (conversation_id) REFERENCES conversations(id)
    );

    CREATE TABLE IF NOT EXISTS dns_domains (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      domain TEXT UNIQUE,
      cname_value TEXT,
      txt_value TEXT,
      verification_status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Seed feature permissions
  const features = [
    ['pairing', 1, 1],
    ['qr', 1, 1],
    ['status', 1, 1],
    ['basic_commands', 1, 1],
    ['multi_session', 0, 1],
    ['advanced_settings', 0, 1],
    ['custom_settings', 0, 1],
    ['premium_plugins', 0, 1],
  ];
  for (const [key, free_e, prem_e] of features) {
    await db.run(
      `INSERT OR IGNORE INTO feature_permissions (feature_key, free_enabled, premium_enabled) VALUES (?, ?, ?)`,
      [key, free_e, prem_e]
    );
  }

  return db;
}
