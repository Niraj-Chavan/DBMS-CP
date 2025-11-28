import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Singleton database instance
let db: Database.Database | null = null;

/**
 * Get or create the database connection
 * Uses singleton pattern to ensure only one connection exists
 */
export function getDatabase(): Database.Database {
  if (!db) {
    // Ensure data directory exists
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Create database connection
    const dbPath = path.join(dataDir, 'database.db');
    db = new Database(dbPath, {
      verbose: process.env.NODE_ENV === 'development' ? console.log : undefined,
    });

    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    // Set journal mode to WAL for better concurrency
    db.pragma('journal_mode = WAL');
  }

  return db;
}

/**
 * Close the database connection
 * Should be called when the application shuts down
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

/**
 * Execute a query with parameters
 */
export function query<T = any>(sql: string, params?: any[]): T[] {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  return stmt.all(params) as T[];
}

/**
 * Execute a query and return the first result
 */
export function queryOne<T = any>(sql: string, params?: any[]): T | null {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  const result = stmt.get(params) as T | undefined;
  return result || null;
}

/**
 * Execute an insert/update/delete query
 */
export function execute(sql: string, params?: any[]): Database.RunResult {
  const database = getDatabase();
  const stmt = database.prepare(sql);
  return stmt.run(params);
}

/**
 * Execute multiple statements in a transaction
 */
export function transaction<T>(fn: () => T): T {
  const database = getDatabase();
  const txn = database.transaction(fn);
  return txn();
}

export default getDatabase;
