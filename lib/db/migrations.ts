import { getDatabase } from './index';
import { SCHEMA, INDEXES, getTableNames, getIndexNames } from './schema';

/**
 * Migration version tracking table
 */
const MIGRATIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    version INTEGER UNIQUE NOT NULL,
    name TEXT NOT NULL,
    executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`;

/**
 * Check if a migration has been executed
 */
function isMigrationExecuted(version: number): boolean {
  const db = getDatabase();
  
  // First ensure migrations table exists
  db.exec(MIGRATIONS_TABLE);
  
  const result = db
    .prepare('SELECT COUNT(*) as count FROM migrations WHERE version = ?')
    .get(version) as { count: number };
  
  return result.count > 0;
}

/**
 * Record a migration as executed
 */
function recordMigration(version: number, name: string): void {
  const db = getDatabase();
  db.prepare('INSERT INTO migrations (version, name) VALUES (?, ?)')
    .run(version, name);
}

/**
 * Initial schema migration - creates all tables and indexes
 */
export function runInitialMigration(): void {
  const MIGRATION_VERSION = 1;
  const MIGRATION_NAME = 'initial_schema';

  if (isMigrationExecuted(MIGRATION_VERSION)) {
    console.log(`Migration ${MIGRATION_VERSION} (${MIGRATION_NAME}) already executed, skipping...`);
    return;
  }

  console.log(`Running migration ${MIGRATION_VERSION}: ${MIGRATION_NAME}...`);

  const db = getDatabase();

  try {
    // Execute all table creation statements in a transaction
    const createTables = db.transaction(() => {
      // Create tables in order
      const tableNames = getTableNames();
      for (const tableName of tableNames) {
        const sql = SCHEMA[tableName as keyof typeof SCHEMA];
        db.exec(sql);
        console.log(`  ✓ Created table: ${tableName}`);
      }

      // Create indexes
      const indexNames = getIndexNames();
      for (const indexName of indexNames) {
        const sql = INDEXES[indexName as keyof typeof INDEXES];
        db.exec(sql);
        console.log(`  ✓ Created index: ${indexName}`);
      }
    });

    createTables();

    // Record migration
    recordMigration(MIGRATION_VERSION, MIGRATION_NAME);
    console.log(`✓ Migration ${MIGRATION_VERSION} completed successfully`);
  } catch (error) {
    console.error(`✗ Migration ${MIGRATION_VERSION} failed:`, error);
    throw error;
  }
}

/**
 * Run all pending migrations
 */
export function runMigrations(): void {
  console.log('Starting database migrations...');
  
  try {
    runInitialMigration();
    console.log('All migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}

/**
 * Drop all tables (use with caution!)
 */
export function dropAllTables(): void {
  console.log('Dropping all tables...');
  
  const db = getDatabase();
  
  // Disable foreign keys temporarily
  db.pragma('foreign_keys = OFF');
  
  try {
    const dropTables = db.transaction(() => {
      // Drop tables in reverse order
      const tableNames = getTableNames().reverse();
      for (const tableName of tableNames) {
        db.exec(`DROP TABLE IF EXISTS ${tableName}`);
        console.log(`  ✓ Dropped table: ${tableName}`);
      }
      
      // Drop migrations table
      db.exec('DROP TABLE IF EXISTS migrations');
      console.log('  ✓ Dropped table: migrations');
    });
    
    dropTables();
    console.log('All tables dropped successfully!');
  } finally {
    // Re-enable foreign keys
    db.pragma('foreign_keys = ON');
  }
}

/**
 * Reset database - drop all tables and run migrations
 */
export function resetDatabase(): void {
  console.log('Resetting database...');
  dropAllTables();
  runMigrations();
  console.log('Database reset complete!');
}

// Run migrations when this file is executed directly
if (require.main === module) {
  runMigrations();
}
