/**
 * Admin Exam Courses API
 * GET /api/admin/exams/[id]/courses - Get courses assigned to an exam
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, NotFoundError } from '@/lib/utils/errors';

/**
 * GET /api/admin/exams/[id]/courses
 * Get all courses assigned to a specific exam
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return requireRoleWithSession(['admin'], async (req: NextRequest, user) => {
    const db = getDatabase();

    try {
      const { id } = await params;
      const examId = parseInt(id, 10);

      if (isNaN(examId)) {
        throw new AppError('Invalid exam ID', 400);
      }

      // Check if exam exists
      const exam = db.prepare('SELECT id FROM exams WHERE id = ?').get(examId);
      if (!exam) {
        throw new NotFoundError('Exam not found');
      }

      // Get assigned courses
      const courses = db.prepare(`
        SELECT 
          c.id,
          c.code,
          c.name,
          c.subject_id as subjectId,
          c.semester,
          c.department,
          c.academic_year as academicYear,
          c.description,
          COUNT(DISTINCT ce.id) as totalEnrollments,
          SUM(CASE WHEN ce.status = 'active' THEN 1 ELSE 0 END) as activeEnrollments,
          eca.assigned_at as assignedAt
        FROM courses c
        INNER JOIN exam_course_assignments eca ON c.id = eca.course_id
        LEFT JOIN course_enrollments ce ON c.id = ce.course_id
        WHERE eca.exam_id = ?
        GROUP BY c.id
        ORDER BY c.department, c.semester, c.code
      `).all(examId) as any[];

      return NextResponse.json({
        success: true,
        data: courses,
      });
    } catch (error: any) {
      console.error('GET /api/admin/exams/[id]/courses error:', error);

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
  })(request);
}
