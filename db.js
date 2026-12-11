const Database = require('better-sqlite3');
const db = new Database('database.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    gang_id INTEGER
  );

  CREATE TABLE IF NOT EXISTS graffitis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pixels TEXT NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE TABLE IF NOT EXISTS gangs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    leader_id INTEGER NOT NULL,
    is_public INTEGER DEFAULT 1, -- 1 = آزاد, 0 = خصوصی
    pixels TEXT -- طرح گرافیتی گنگ
  );

  CREATE TABLE IF NOT EXISTS gang_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gang_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending' -- pending, accepted, rejected
  );

  CREATE TABLE IF NOT EXISTS user_drafts (
    user_id INTEGER PRIMARY KEY,
    pixels TEXT NOT NULL
  );
`);
module.exports = db;
