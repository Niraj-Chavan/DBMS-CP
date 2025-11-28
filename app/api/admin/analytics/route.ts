/**
 * Admin Analytics API
 * GET /api/admin/analytics - Get system-wide analytics and statistics
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, DatabaseError } from '@/lib/utils/errors';

/**
 * GET /api/admin/analytics
 * Get comprehensive system analytics with aggregate queries
 */
export const GET = requireRoleWithSession(['admin'], async (request: NextRequest, user) => {
  const db = getDatabase();

  try {
    // 1. Overall system statistics
    const overallStats = db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM candidates) as totalCandidates,
        (SELECT COUNT(*) FROM exams) as totalExams,
        (SELECT COUNT(*) FROM exams WHERE status = 'published') as publishedExams,
        (SELECT COUNT(*) FROM questions) as totalQuestions,
        (SELECT COUNT(*) FROM courses) as totalCourses,
        (SELECT COUNT(*) FROM exam_attempts) as totalAttempts,
        (SELECT COUNT(*) FROM exam_attempts WHERE status = 'submitted') as completedAttempts,
        (SELECT COUNT(*) FROM results) as totalResults,
        (SELECT COUNT(*) FROM results WHERE status = 'pass') as passedResults,
        (SELECT COUNT(*) FROM certifications) as totalCertificates
    `).get() as any;

    // 2. Exam statistics by status
    const examsByStatus = db.prepare(`
      SELECT status, COUNT(*) as count
      FROM exams
      GROUP BY status
      ORDER BY status
    `).all() as any[];

    // 3. Exam statistics by subject
    const examsBySubject = db.prepare(`
      SELECT 
        s.id as subjectId,
        s.name as subjectName,
        s.code as subjectCode,
        COUNT(e.id) as examCount,
        COUNT(DISTINCT ea.id) as attemptCount,
        AVG(r.percentage) as avgPercentage
      FROM subjects s
      LEFT JOIN exams e ON s.id = e.subject_id
      LEFT JOIN exam_attempts ea ON e.id = ea.exam_id AND ea.status = 'submitted'
      LEFT JOIN results r ON ea.id = r.attempt_id
      GROUP BY s.id, s.name, s.code
      ORDER BY examCount DESC
    `).all() as any[];

    // 4. Student performance by department
    const performanceByDepartment = db.prepare(`
      SELECT 
        c.department,
        COUNT(DISTINCT c.id) as studentCount,
        COUNT(ea.id) as totalAttempts,
        COUNT(r.id) as totalResults,
        AVG(r.percentage) as avgPercentage,
        SUM(CASE WHEN r.status = 'pass' THEN 1 ELSE 0 END) as passCount,
        SUM(CASE WHEN r.status = 'fail' THEN 1 ELSE 0 END) as failCount
      FROM candidates c
      LEFT JOIN exam_attempts ea ON c.id = ea.candidate_id AND ea.status = 'submitted'
      LEFT JOIN results r ON ea.id = r.attempt_id
      GROUP BY c.department
      ORDER BY c.department
    `).all() as any[];

    // 5. Student performance by semester
    const performanceBySemester = db.prepare(`
      SELECT 
        c.semester,
        COUNT(DISTINCT c.id) as studentCount,
        COUNT(ea.id) as totalAttempts,
        COUNT(r.id) as totalResults,
        AVG(r.percentage) as avgPercentage,
        SUM(CASE WHEN r.status = 'pass' THEN 1 ELSE 0 END) as passCount,
        SUM(CASE WHEN r.status = 'fail' THEN 1 ELSE 0 END) as failCount
      FROM candidates c
      LEFT JOIN exam_attempts ea ON c.id = ea.candidate_id AND ea.status = 'submitted'
      LEFT JOIN results r ON ea.id = r.attempt_id
      GROUP BY c.semester
      ORDER BY c.semester
    `).all() as any[];

    // 6. Question bank statistics
    const questionStats = db.prepare(`
      SELECT 
        difficulty,
        COUNT(*) as count,
        AVG(marks) as avgMarks
      FROM questions
      GROUP BY difficulty
      ORDER BY 
        CASE difficulty
          WHEN 'easy' THEN 1
          WHEN 'medium' THEN 2
          WHEN 'hard' THEN 3
        END
    `).all() as any[];

    // 7. Recent exam activity
    const recentActivity = db.prepare(`
      SELECT 
        ea.id as attemptId,
        e.title as examTitle,
        c.name as candidateName,
        c.enrollment_number as enrollmentNumber,
        ea.start_time as startTime,
        ea.end_time as endTime,
        ea.status,
        r.percentage,
        r.status as resultStatus
      FROM exam_attempts ea
      INNER JOIN exams e ON ea.exam_id = e.id
      INNER JOIN candidates c ON ea.candidate_id = c.id
      LEFT JOIN results r ON ea.id = r.attempt_id
      ORDER BY ea.start_time DESC
      LIMIT 10
    `).all() as any[];

    // 8. Course enrollment statistics
    const courseEnrollmentStats = db.prepare(`
      SELECT 
        c.id as courseId,
        c.code as courseCode,
        c.name as courseName,
        c.semester,
        c.department,
        COUNT(ce.id) as totalEnrollments,
        SUM(CASE WHEN ce.status = 'active' THEN 1 ELSE 0 END) as activeEnrollments,
        COUNT(DISTINCT eca.exam_id) as assignedExams
      FROM courses c
      LEFT JOIN course_enrollments ce ON c.id = ce.course_id
      LEFT JOIN exam_course_assignments eca ON c.id = eca.course_id
      GROUP BY c.id, c.code, c.name, c.semester, c.department
      ORDER BY totalEnrollments DESC
      LIMIT 10
    `).all() as any[];

    // 9. Top performing students
    const topPerformers = db.prepare(`
      SELECT 
        c.id as candidateId,
        c.name,
        c.enrollment_number as enrollmentNumber,
        c.department,
        c.semester,
        COUNT(r.id) as examsCompleted,
        AVG(r.percentage) as avgPercentage,
        SUM(CASE WHEN r.status = 'pass' THEN 1 ELSE 0 END) as passCount,
        COUNT(cert.id) as certificatesEarned
      FROM candidates c
      INNER JOIN results r ON c.id = r.candidate_id
      LEFT JOIN certifications cert ON r.id = cert.result_id
      GROUP BY c.id, c.name, c.enrollment_number, c.department, c.semester
      HAVING COUNT(r.id) > 0
      ORDER BY avgPercentage DESC, examsCompleted DESC
      LIMIT 10
    `).all() as any[];

    // 10. Pass/Fail rate trends
    const passFailRates = db.prepare(`
      SELECT 
        DATE(r.evaluated_at) as date,
        COUNT(*) as totalResults,
        SUM(CASE WHEN r.status = 'pass' THEN 1 ELSE 0 END) as passCount,
        SUM(CASE WHEN r.status = 'fail' THEN 1 ELSE 0 END) as failCount,
        ROUND(AVG(r.percentage), 2) as avgPercentage
      FROM results r
      WHERE r.evaluated_at >= DATE('now', '-30 days')
      GROUP BY DATE(r.evaluated_at)
      ORDER BY date DESC
    `).all() as any[];

    return NextResponse.json({
      success: true,
      data: {
        overview: overallStats,
        examsByStatus,
        examsBySubject,
        performanceByDepartment,
        performanceBySemester,
        questionStats,
        recentActivity,
        courseEnrollmentStats,
        topPerformers,
        passFailRates,
      },
    });
  } catch (error: any) {
    console.error('GET /api/admin/analytics error:', error);

    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
          },
        },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Internal server error',
        },
      },
      { status: 500 }
    );
  }
});
