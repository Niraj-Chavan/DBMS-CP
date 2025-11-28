/**
 * Enroll Students in Courses Script
 * Helps enroll candidates in courses so they appear in exam assignments
 */

import { getDatabase } from '../lib/db';

const db = getDatabase();

console.log('=== Student Course Enrollment Tool ===\n');

// Get all candidates
const candidates = db
  .prepare(
    `
  SELECT id, name, enrollment_number, department, semester
  FROM candidates
  ORDER BY department, semester, name
`
  )
  .all() as any[];

console.log(`Found ${candidates.length} candidates\n`);

// Get all courses
const courses = db
  .prepare(
    `
  SELECT id, code, name, department, semester
  FROM courses
  ORDER BY department, semester, code
`
  )
  .all() as any[];

console.log(`Found ${courses.length} courses\n`);

// Check current enrollments
const currentEnrollments = db
  .prepare('SELECT COUNT(*) as count FROM course_enrollments')
  .get() as any;

console.log(`Current enrollments: ${currentEnrollments.count}\n`);

// Find unenrolled candidates
const unenrolledCandidates = db
  .prepare(
    `
  SELECT c.id, c.name, c.enrollment_number, c.department, c.semester
  FROM candidates c
  LEFT JOIN course_enrollments ce ON c.id = ce.candidate_id
  WHERE ce.id IS NULL
  GROUP BY c.id
`
  )
  .all() as any[];

console.log(`Unenrolled candidates: ${unenrolledCandidates.length}\n`);

if (unenrolledCandidates.length > 0) {
  console.log('Unenrolled candidates:');
  unenrolledCandidates.forEach((candidate: any) => {
    console.log(
      `  - ${candidate.enrollment_number}: ${candidate.name} (${candidate.department}, Sem ${candidate.semester})`
    );
  });

  console.log('\n=== Auto-Enrolling Students ===\n');

  // Auto-enroll students in courses matching their department and semester
  let enrolledCount = 0;

  unenrolledCandidates.forEach((candidate: any) => {
    // Find matching courses
    const matchingCourses = courses.filter(
      (course: any) =>
        course.department === candidate.department && course.semester === candidate.semester
    );

    if (matchingCourses.length > 0) {
      console.log(
        `Enrolling ${candidate.name} in ${matchingCourses.length} courses...`
      );

      matchingCourses.forEach((course: any) => {
        try {
          db.prepare(
            `
            INSERT INTO course_enrollments (course_id, candidate_id, enrollment_date, status)
            VALUES (?, ?, DATE('now'), 'active')
          `
          ).run(course.id, candidate.id);

          console.log(`  ✓ Enrolled in ${course.code}`);
          enrolledCount++;
        } catch (error: any) {
          if (error.code === 'SQLITE_CONSTRAINT') {
            console.log(`  ⚠ Already enrolled in ${course.code}`);
          } else {
            console.error(`  ✗ Error enrolling in ${course.code}:`, error.message);
          }
        }
      });
    } else {
      console.log(
        `⚠ No matching courses found for ${candidate.name} (${candidate.department}, Sem ${candidate.semester})`
      );
    }
  });

  console.log(`\n✅ Enrolled ${enrolledCount} student-course combinations`);
} else {
  console.log('✅ All candidates are already enrolled in courses!');
}

// Show final stats
const finalEnrollments = db
  .prepare('SELECT COUNT(*) as count FROM course_enrollments')
  .get() as any;

console.log(`\n=== Final Statistics ===`);
console.log(`Total candidates: ${candidates.length}`);
console.log(`Total courses: ${courses.length}`);
console.log(`Total enrollments: ${finalEnrollments.count}`);
console.log(
  `Average enrollments per student: ${(finalEnrollments.count / candidates.length).toFixed(1)}`
);

// Show enrollment breakdown by course
console.log(`\n=== Enrollment Breakdown by Course ===`);
const courseEnrollments = db
  .prepare(
    `
  SELECT 
    c.code,
    c.name,
    c.department,
    c.semester,
    COUNT(ce.id) as enrollmentCount
  FROM courses c
  LEFT JOIN course_enrollments ce ON c.id = ce.course_id AND ce.status = 'active'
  GROUP BY c.id
  ORDER BY c.department, c.semester, c.code
`
  )
  .all() as any[];

courseEnrollments.forEach((course: any) => {
  console.log(
    `${course.code}: ${course.enrollmentCount} students (${course.department}, Sem ${course.semester})`
  );
});

console.log('\n✅ Enrollment process complete!');
console.log('\nNow when you assign exams to courses, students will be counted correctly.');
