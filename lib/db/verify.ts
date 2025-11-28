import { getDatabase } from './index';

/**
 * Verify database schema by listing all tables
 */
function verifyDatabase(): void {
  console.log('Verifying database schema...\n');
  
  const db = getDatabase();
  
  // Get all tables
  const tables = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' 
    ORDER BY name
  `).all() as { name: string }[];
  
  console.log('Tables created:');
  tables.forEach(table => {
    console.log(`  ✓ ${table.name}`);
    
    // Get column info for each table
    const columns = db.pragma(`table_info(${table.name})`) as unknown[];
    console.log(`    Columns: ${columns.length}`);
  });
  
  console.log('\nIndexes created:');
  const indexes = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='index' AND name NOT LIKE 'sqlite_%'
    ORDER BY name
  `).all() as { name: string }[];
  
  indexes.forEach(index => {
    console.log(`  ✓ ${index.name}`);
  });
  
  console.log('\n✓ Database verification complete!');
}

// Run verification when this file is executed directly
if (require.main === module) {
  verifyDatabase();
}
