/**
 * Create Courses for All Semesters
 * Ensures every department has courses for semesters 1-8
 */

import { getDatabase } from '../lib/db';

const db = getDatabase();

console.log('=== Creating Courses for All Semesters ===\n');

// Get all subjects
const subjects = db.prepare('SELECT * FROM subjects ORDER BY code').all() as any[];
console.log(`Found ${subjects.length} subjects\n`);

// Define departments and their subjects
const departmentSubjects: Record<string, number[]> = {
  CSE: [], // Computer Science
  ECE: [], // Electronics
  MEC: [], // Mechanical
  CIV: [], // Civil
};

// Map subjects to departments
subjects.forEach((subject: any) => {
  if (subject.code.startsWith('CS')) {
    departmentSubjects.CSE.push(subject.id);
  } else if (subject.code.startsWith('EC')) {
    departmentSubjects.ECE.push(subject.id);
  } else if (subject.code.startsWith('ME')) {
    departmentSubjects.MEC.push(subject.id);
  } else if (subject.code.startsWith('CE')) {
    departmentSubjects.CIV.push(subject.id);
  }
});

// Get admin user for faculty_id
const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get() as any;

let coursesCreated = 0;
let coursesSkipped = 0;

// Create courses for each department and semester
for (const [department, subjectIds] of Object.entries(departmentSubjects)) {
  console.log(`\n=== ${department} Department ===`);

  if (subjectIds.length === 0) {
    console.log(`  ⚠️  No subjects found for ${department}, creating generic courses...`);

    // Create generic courses for departments without subjects
    for (let semester = 1; semester <= 8; semester++) {
      const courseCode = `${department}${100 + semester}-S${semester}-2024`;
      const courseName = `${department} Core Course - Semester ${semester}`;

      // Check if course already exists
      const existing = db
        .prepare('SELECT id FROM courses WHERE code = ?')
        .get(courseCode);

      if (existing) {
        console.log(`  ⚠️  Sem ${semester}: ${courseCode} already exists`);
        coursesSkipped++;
        continue;
      }

      // Create a generic subject for this department if needed
      let subjectId = db
        .prepare('SELECT id FROM subjects WHERE code = ?')
        .get(`${department}101`) as any;

      if (!subjectId) {
        const subjectResult = db
          .prepare(
            `INSERT INTO subjects (code, name, credits, department, description)
             VALUES (?, ?, ?, ?, ?)`
          )
          .run(
            `${department}101`,
            `${department} Fundamentals`,
            3,
            department,
            `Core ${department} subject`
          );
        subjectId = { id: subjectResult.lastInsertRowid };
      }

      // Create course
      db.prepare(
        `INSERT INTO courses (code, name, subject_id, semester, department, faculty_id, academic_year, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        courseCode,
        courseName,
        subjectId.id,
        semester,
        department,
        admin?.id || null,
        '2024-25',
        `${department} course for semester ${semester}`
      );

      console.log(`  ✓ Sem ${semester}: Created ${courseCode}`);
      coursesCreated++;
    }
  } else {
    // Create courses using existing subjects
    for (let semester = 1; semester <= 8; semester++) {
      // Use subjects cyclically
      const subjectIndex = (semester - 1) % subjectIds.length;
      const subjectId = subjectIds[subjectIndex];
      const subject = subjects.find((s: any) => s.id === subjectId);

      const courseCode = `${subject.code}-S${semester}-2024`;
      const courseName = `${subject.name} - Sem ${semester}`;

      // Check if course already exists
      const existing = db
        .prepare('SELECT id FROM courses WHERE code = ?')
        .get(courseCode);

      if (existing) {
        console.log(`  ⚠️  Sem ${semester}: ${courseCode} already exists`);
        coursesSkipped++;
        continue;
      }

      // Create course
      db.prepare(
        `INSERT INTO courses (code, name, subject_id, semester, department, faculty_id, academic_year, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        courseCode,
        courseName,
        subjectId,
        semester,
        department,
        admin?.id || null,
        '2024-25',
        `${subject.name} for semester ${semester}`
      );

      console.log(`  ✓ Sem ${semester}: Created ${courseCode}`);
      coursesCreated++;
    }
  }
}

// Summary
console.log('\n=== Summary ===');
console.log(`Courses created: ${coursesCreated}`);
console.log(`Courses skipped (already exist): ${coursesSkipped}`);

// Show final course distribution
console.log('\n=== Final Course Distribution ===');
const distribution = db
  .prepare(
    `SELECT department, semester, COUNT(*) as count
     FROM courses
     GROUP BY department, semester
     ORDER BY department, semester`
  )
  .all() as any[];

let currentDept = '';
distribution.forEach((row: any) => {
  if (row.department !== currentDept) {
    console.log(`\n${row.department}:`);
    currentDept = row.department;
  }
  console.log(`  Semester ${row.semester}: ${row.count} courses`);
});

const totalCourses = db.prepare('SELECT COUNT(*) as count FROM courses').get() as any;
console.log(`\n✅ Total courses in system: ${totalCourses.count}`);

console.log('\n✅ All departments now have courses for all semesters!');
console.log('New students will be automatically enrolled in matching courses.');
