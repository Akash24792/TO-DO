import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'NEEDS_ATTENTION',
  priority TEXT NOT NULL DEFAULT 'Medium',
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  archived INTEGER DEFAULT 0,
  notes TEXT
);
`;

let dbInstance: Database.Database | null = null;

export function initDatabase(dbPath: string): Database.Database {
  // Close existing connection if any
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }

  // Ensure data directory exists
  const dataDir = dirname(dbPath);
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }

  // Create or open database
  const db = new Database(dbPath);

  // Initialize schema
  db.exec(SCHEMA_SQL);

  // Store instance for reuse
  dbInstance = db;

  return db;
}

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return dbInstance;
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
