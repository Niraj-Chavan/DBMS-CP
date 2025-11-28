#!/usr/bin/env tsx
/**
 * Script to reset and reseed the database
 * Run with: npx tsx scripts/reset-and-seed.ts
 */

import { resetDatabase } from '../lib/db/migrations';
import { seedDatabase } from '../lib/db/seed';

async function main() {
  try {
    console.log('Resetting database...\n');
    resetDatabase();
    
    console.log('\nSeeding database...\n');
    await seedDatabase();
    
    console.log('\n✅ Database reset and seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Operation failed:', error);
    process.exit(1);
  }
}

main();
