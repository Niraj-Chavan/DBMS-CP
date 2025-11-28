#!/usr/bin/env tsx
/**
 * Script to verify seeded data in the database
 * Run with: npx tsx scripts/verify-seed.ts
 */

import { getDatabase } from '../lib/db';

function main() {
  try {
    console.log('Verifying database seed data...\n');
    const db = getDatabase();

    // Check users
    const users = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    console.log(`✓ Users: ${users.count}`);

    // Check subjects
    const subjects = db.prepare('SELECT COUNT(*) as count FROM subjects').get() as { count: number };
    console.log(`✓ Subjects: ${subjects.count}`);
    
    const subjectList = db.prepare('SELECT code, name FROM subjects ORDER BY code').all() as Array<{ code: string; name: string }>;
    subjectList.forEach(s => console.log(`  - ${s.code}: ${s.name}`));

    // Check candidates
    const candidates = db.prepare('SELECT COUNT(*) as count FROM candidates').get() as { count: number };
    console.log(`\n✓ Candidates: ${candidates.count}`);
    
    const deptCounts = db.prepare(`
      SELECT department, COUNT(*) as count 
      FROM candidates 
      GROUP BY department 
      ORDER BY department
    `).all() as Array<{ department: string; count: number }>;
    deptCounts.forEach(d => console.log(`  - ${d.department}: ${d.count} candidates`));

    // Check questions
    const questions = db.prepare('SELECT COUNT(*) as count FROM questions').get() as { count: number };
    console.log(`\n✓ Questions: ${questions.count}`);
    
    const questionsBySubject = db.prepare(`
      SELECT s.code, COUNT(q.id) as count 
      FROM subjects s 
      LEFT JOIN questions q ON s.id = q.subject_id 
      GROUP BY s.id, s.code 
      ORDER BY s.code
    `).all() as Array<{ code: string; count: number }>;
    questionsBySubject.forEach(q => console.log(`  - ${q.code}: ${q.count} questions`));

    const questionsByType = db.prepare(`
      SELECT question_type, COUNT(*) as count 
      FROM questions 
      GROUP BY question_type
    `).all() as Array<{ question_type: string; count: number }>;
    console.log('\n  By type:');
    questionsByType.forEach(q => console.log(`    - ${q.question_type}: ${q.count}`));

    const questionsByDifficulty = db.prepare(`
      SELECT difficulty, COUNT(*) as count 
      FROM questions 
      GROUP BY difficulty
    `).all() as Array<{ difficulty: string; count: number }>;
    console.log('\n  By difficulty:');
    questionsByDifficulty.forEach(q => console.log(`    - ${q.difficulty}: ${q.count}`));

    // Check exams
    const exams = db.prepare('SELECT COUNT(*) as count FROM exams').get() as { count: number };
    console.log(`\n✓ Exams: ${exams.count}`);
    
    const examList = db.prepare(`
      SELECT e.title, s.code, e.total_marks, e.status 
      FROM exams e 
      JOIN subjects s ON e.subject_id = s.id 
      ORDER BY e.id
    `).all() as Array<{ title: string; code: string; total_marks: number; status: string }>;
    examList.forEach(e => console.log(`  - ${e.title} (${e.code}) - ${e.total_marks} marks - ${e.status}`));

    // Check exam questions
    const examQuestions = db.prepare('SELECT COUNT(*) as count FROM exam_questions').get() as { count: number };
    console.log(`\n✓ Exam Questions: ${examQuestions.count}`);

    // Check exam attempts
    const attempts = db.prepare('SELECT COUNT(*) as count FROM exam_attempts').get() as { count: number };
    console.log(`✓ Exam Attempts: ${attempts.count}`);

    // Check results
    const results = db.prepare('SELECT COUNT(*) as count FROM results').get() as { count: number };
    console.log(`✓ Results: ${results.count}`);
    
    const resultsByStatus = db.prepare(`
      SELECT status, COUNT(*) as count 
      FROM results 
      GROUP BY status
    `).all() as Array<{ status: string; count: number }>;
    resultsByStatus.forEach(r => console.log(`  - ${r.status}: ${r.count}`));

    // Check certifications
    const certifications = db.prepare('SELECT COUNT(*) as count FROM certifications').get() as { count: number };
    console.log(`\n✓ Certifications: ${certifications.count}`);
    
    const certList = db.prepare(`
      SELECT c.certificate_number, ca.name, e.title 
      FROM certifications c 
      JOIN candidates ca ON c.candidate_id = ca.id 
      JOIN exams e ON c.exam_id = e.id 
      ORDER BY c.id 
      LIMIT 5
    `).all() as Array<{ certificate_number: string; name: string; title: string }>;
    console.log('\n  Sample certificates:');
    certList.forEach(c => console.log(`    - ${c.certificate_number}: ${c.name} - ${c.title}`));

    console.log('\n✅ Database verification completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Database verification failed:', error);
    process.exit(1);
  }
}

main();
