/**
 * Student Results API
 * GET /api/student/results - List results for the authenticated student (candidate-filtered)
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError } from '@/lib/utils/errors';

/**
 * GET /api/student/results
 * List all results for the authenticated student
 * Uses SQL WHERE clause to filter by candidate_id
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

    // Get results filtered by candidate_id
    // Only show results belonging to the authenticated student
    const results = db
      .prepare(
        `
        SELECT 
          r.id, 
          r.marks_obtained as marksObtained, 
          r.total_marks as totalMarks, 
          r.percentage, 
          r.status, 
          r.grade, 
          r.evaluated_at as evaluatedAt,
          e.id as examId,
          e.title as examTitle,
          s.name as subjectName,
          s.code as subjectCode,
          cert.id as certificateId, 
          cert.certificate_number as certificateNumber
        FROM results r
        INNER JOIN exams e ON r.exam_id = e.id
        INNER JOIN subjects s ON e.subject_id = s.id
        LEFT JOIN certifications cert ON r.id = cert.result_id
        WHERE r.candidate_id = ?
        ORDER BY r.evaluated_at DESC
      `
      )
      .all(user.candidateId) as any[];

    return NextResponse.json({
      success: true,
      data: results,
    });
  } catch (error: any) {
    console.error('Error fetching student results:', error);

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
