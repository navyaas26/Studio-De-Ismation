import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { seed } from "../src/cms/content.mjs";

export function openDatabase() {
  const directory = process.env.STUDIO_DATA_DIR || ".data";
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(directory + "/studio.sqlite");
  db.exec(`
    CREATE TABLE IF NOT EXISTS content (id INTEGER PRIMARY KEY CHECK (id = 1), revision INTEGER NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL);
  `);
  db.prepare("INSERT OR IGNORE INTO content VALUES (1, 0, ?)").run(JSON.stringify(seed));
  return db;
}

export function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}

export function verifyPassword(password, stored) {
  if (!stored || typeof password !== "string" || password.length > 1024) return false;
  const salt = stored.split(":")[0];
  return timingSafeEqual(Buffer.from(hashPassword(password, salt)), Buffer.from(stored));
}
