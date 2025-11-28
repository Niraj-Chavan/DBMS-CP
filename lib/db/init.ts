#!/usr/bin/env tsx
/**
 * Database initialization script
 * This script runs migrations and seeds the database with initial data
 * Run with: npm run db:init
 */

import { runMigrations } from './migrations';
import { seedDatabase } from './seed';
import { getDatabase } from './index';
import { generateCertificatePDF, getAbsoluteCertificateFilePath, type CertificateData } from '../utils/pdf-generator';
import fs from 'fs';
import path from 'path';

/**
 * Initialize the database with schema and seed data
 */
async function initializeDatabase(): Promise<void> {
  console.log('='.repeat(60));
  console.log('DATABASE INITIALIZATION');
  console.log('='.repeat(60));
  console.log();

  try {
    // Step 1: Run migrations to create schema
    console.log('Step 1: Running database migrations...');
    console.log('-'.repeat(60));
    runMigrations();
    console.log();

    // Step 2: Seed the database with initial data
    console.log('Step 2: Seeding database with Indian context data...');
    console.log('-'.repeat(60));
    await seedDatabase();
    console.log();

    // Step 2.5: Generate certificate PDFs
    console.log('Step 2.5: Generating certificate PDFs...');
    console.log('-'.repeat(60));
    await generateCertificatePDFs();
    console.log();

    // Step 3: Verify the setup
    console.log('Step 3: Verifying database setup...');
    console.log('-'.repeat(60));
    verifyDatabase();
    console.log();

    console.log('='.repeat(60));
    console.log('✅ DATABASE INITIALIZATION COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(60));
    console.log();
    console.log('You can now:');
    console.log('  - Start the development server: npm run dev');
    console.log('  - Verify seed data: npm run db:verify');
    console.log('  - Reset and reseed: npm run db:reset');
    console.log();

  } catch (error) {
    console.error();
    console.error('='.repeat(60));
    console.error('❌ DATABASE INITIALIZATION FAILED');
    console.error('='.repeat(60));
    console.error();
    console.error('Error details:', error);
    console.error();
    throw error;
  }
}

/**
 * Generate certificate PDFs for all certificates in database
 */
async function generateCertificatePDFs(): Promise<void> {
  const db = getDatabase();

  try {
    // Get all certificates with details
    const certificates = db.prepare(`
      SELECT 
        cert.certificate_number,
        cert.issue_date,
        c.name as candidate_name,
        c.enrollment_number,
        e.title as exam_title,
        s.name as subject_name,
        r.marks_obtained,
        r.total_marks,
        r.percentage,
        r.grade
      FROM certifications cert
      JOIN candidates c ON cert.candidate_id = c.id
      JOIN exams e ON cert.exam_id = e.id
      JOIN subjects s ON e.subject_id = s.id
      JOIN results r ON cert.result_id = r.id
    `).all() as any[];

    if (certificates.length === 0) {
      console.log('No certificates to generate');
      return;
    }

    // Ensure certificates directory exists
    const certsDir = path.join(process.cwd(), 'data', 'certificates');
    if (!fs.existsSync(certsDir)) {
      fs.mkdirSync(certsDir, { recursive: true });
    }

    let generated = 0;
    let skipped = 0;

    for (const cert of certificates) {
      const absolutePath = getAbsoluteCertificateFilePath(cert.certificate_number);
      
      // Skip if PDF already exists
      if (fs.existsSync(absolutePath)) {
        skipped++;
        continue;
      }

      // Generate PDF
      const certificateData: CertificateData = {
        certificateNumber: cert.certificate_number,
        candidateName: cert.candidate_name,
        enrollmentNumber: cert.enrollment_number,
        examTitle: cert.exam_title,
        subjectName: cert.subject_name,
        score: cert.marks_obtained,
        totalMarks: cert.total_marks,
        percentage: cert.percentage,
        issueDate: new Date(cert.issue_date),
        grade: cert.grade,
      };

      await generateCertificatePDF(certificateData, absolutePath);
      generated++;
    }

    console.log(`✓ Generated ${generated} certificate PDFs`);
    if (skipped > 0) {
      console.log(`○ Skipped ${skipped} existing PDFs`);
    }
  } catch (error: any) {
    console.error('Failed to generate certificate PDFs:', error.message);
    // Don't throw - this is not critical for database initialization
  }
}

/**
 * Verify that all tables are created and populated
 */
function verifyDatabase(): void {
  const db = getDatabase();

  // Check all tables exist and have data
  const tables = [
    'users',
    'candidates',
    'subjects',
    'questions',
    'exams',
    'exam_questions',
    'exam_attempts',
    'results',
    'certifications',
    'sessions',
  ];

  console.log('Checking tables...');
  for (const table of tables) {
    try {
      const result = db
        .prepare(`SELECT COUNT(*) as count FROM ${table}`)
        .get() as { count: number };
      
      const status = result.count > 0 ? '✓' : '○';
      console.log(`  ${status} ${table}: ${result.count} records`);
    } catch (error) {
      console.error(`  ✗ ${table}: ERROR - Table may not exist`);
      throw error;
    }
  }

  // Verify key data
  const subjects = db
    .prepare('SELECT COUNT(*) as count FROM subjects')
    .get() as { count: number };
  
  const questions = db
    .prepare('SELECT COUNT(*) as count FROM questions')
    .get() as { count: number };
  
  const candidates = db
    .prepare('SELECT COUNT(*) as count FROM candidates')
    .get() as { count: number };

  console.log();
  console.log('Data verification:');
  console.log(`  ✓ ${subjects.count} subjects (expected: 6)`);
  console.log(`  ✓ ${questions.count} questions (expected: 50+)`);
  console.log(`  ✓ ${candidates.count} candidates (expected: 20+)`);

  // Verify requirements
  if (subjects.count < 6) {
    throw new Error('Insufficient subjects seeded');
  }
  if (questions.count < 50) {
    throw new Error('Insufficient questions seeded');
  }
  if (candidates.count < 20) {
    throw new Error('Insufficient candidates seeded');
  }

  console.log();
  console.log('✓ All verification checks passed!');
}

// Run initialization when this file is executed directly
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Initialization failed:', error);
      process.exit(1);
    });
}

export { initializeDatabase };
