import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    const dbPath = join(__dirname, '../../../terrarium.sqlite');
    db = new Database(dbPath);
    initializeSchema(db);
  }
  return db;
}

function initializeSchema(database: Database.Database): void {
  // Enable foreign keys
  database.pragma('foreign_keys = ON');

  // Programs table
  database.exec(`
    CREATE TABLE IF NOT EXISTS programs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      generation INTEGER NOT NULL,
      parent_id TEXT,
      code TEXT NOT NULL,
      behavior TEXT NOT NULL,
      goals TEXT NOT NULL,
      position TEXT NOT NULL,
      energy REAL NOT NULL,
      age REAL NOT NULL,
      status TEXT NOT NULL,
      memory TEXT NOT NULL,
      fitness REAL NOT NULL,
      mutations TEXT NOT NULL,
      tools TEXT NOT NULL,
      success_rate REAL NOT NULL,
      resource_efficiency REAL NOT NULL,
      offspring_count INTEGER NOT NULL,
      last_spawn_time INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      last_active INTEGER NOT NULL,
      FOREIGN KEY (parent_id) REFERENCES programs(id) ON DELETE SET NULL
    )
  `);

  // Migration: Add last_spawn_time column if it doesn't exist
  try {
    database.exec(`
      ALTER TABLE programs ADD COLUMN last_spawn_time INTEGER DEFAULT 0
    `);
  } catch (error) {
    // Column already exists, ignore error
  }

  // Migration: Add mailbox column if it doesn't exist
  try {
    database.exec(`
      ALTER TABLE programs ADD COLUMN mailbox TEXT DEFAULT '{"inbox":[],"outbox":[],"maxMessages":50}'
    `);
  } catch (error) {
    // Column already exists, ignore error
  }

  // Events table (for analytics)
  database.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      program_id TEXT,
      data TEXT NOT NULL,
      FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
    )
  `);

  // Create indexes
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_programs_status ON programs(status);
    CREATE INDEX IF NOT EXISTS idx_programs_generation ON programs(generation);
    CREATE INDEX IF NOT EXISTS idx_programs_fitness ON programs(fitness);
    CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp);
    CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
  `);
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
