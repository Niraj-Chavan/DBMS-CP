/**
 * Student Exams API
 * GET /api/student/exams - List exams available to the student (course-filtered)
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError } from '@/lib/utils/errors';

/**
 * GET /api/student/exams
 * List all exams available to the authenticated student based on course enrollments
 * Uses SQL JOIN to filter exams by course enrollment
 */
export const GET = requireRoleWithSession(['student'], async (request: NextRequest, user) => {
  try {
    if (!user.candidateId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Student profile not found',
            code: 'PROFILE_NOT_FOUND',
          },
        },
        { status: 404 }
      );
    }

    const db = getDatabase();

    // Get exams filtered by course enrollment
    // Only show published exams assigned to courses the student is enrolled in
    const exams = db
      .prepare(
        `
        SELECT DISTINCT 
          e.id, 
          e.title, 
          e.description, 
          e.duration_minutes as durationMinutes, 
          e.total_marks as totalMarks, 
          e.passing_marks as passingMarks, 
          e.scheduled_date as scheduledDate,
          e.status,
          s.name as subjectName, 
          s.code as subjectCode,
          c.name as courseName, 
          c.code as courseCode
        FROM exams e
        INNER JOIN exam_course_assignments eca ON e.id = eca.exam_id
        INNER JOIN courses c ON eca.course_id = c.id
        INNER JOIN course_enrollments ce ON c.id = ce.course_id
        INNER JOIN subjects s ON e.subject_id = s.id
        WHERE ce.candidate_id = ? 
          AND ce.status = 'active'
          AND e.status = 'published'
        ORDER BY e.scheduled_date DESC, e.created_at DESC
      `
      )
      .all(user.candidateId) as any[];

    return NextResponse.json({
      success: true,
      data: exams,
    });
  } catch (error: any) {
    console.error('Error fetching student exams:', error);

    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
            code: error.name,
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
          code: 'INTERNAL_ERROR',
        },
      },
      { status: 500 }
    );
  }
});
