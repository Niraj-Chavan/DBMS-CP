/**
 * Admin Course Students API
 * GET /api/admin/courses/[id]/students - Get students enrolled in a course
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { extractToken, validateSessionWithRole } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, NotFoundError, DatabaseError } from '@/lib/utils/errors';

/**
 * GET /api/admin/courses/[id]/students
 * Get all students enrolled in a specific course
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDatabase();
  
  // Authenticate and authorize
  const token = extractToken(request);
  if (!token) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Authentication required',
          code: 'UNAUTHORIZED',
        },
      },
      { status: 401 }
    );
  }

  const user = await validateSessionWithRole(token);
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Invalid or expired session',
          code: 'UNAUTHORIZED',
        },
      },
      { status: 401 }
    );
  }

  if (user.role !== 'admin') {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'You do not have permission to access this resource',
          code: 'FORBIDDEN',
        },
      },
      { status: 403 }
    );
  }

  const resolvedParams = await params;
  const courseId = parseInt(resolvedParams.id, 10);

  if (isNaN(courseId)) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Invalid course ID',
        },
      },
      { status: 400 }
    );
  }

  try {
    // Verify course exists
    const course = db.prepare(`
      SELECT c.id, c.code, c.name, c.semester, c.department, c.academic_year as academicYear,
             s.name as subjectName, s.code as subjectCode
      FROM courses c
      INNER JOIN subjects s ON c.subject_id = s.id
      WHERE c.id = ?
    `).get(courseId) as any;

    if (!course) {
      throw new NotFoundError('Course');
    }

    // Get enrolled students with their enrollment details
    const students = db.prepare(`
      SELECT 
        c.id, c.name, c.email, c.enrollment_number as enrollmentNumber,
        c.department, c.semester, c.phone,
        ce.enrollment_date as enrollmentDate, ce.status,
        ce.created_at as enrolledAt
      FROM candidates c
      INNER JOIN course_enrollments ce ON c.id = ce.candidate_id
      WHERE ce.course_id = ?
      ORDER BY c.name ASC
    `).all(courseId) as any[];

    // Get enrollment statistics
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as totalEnrolled,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as activeEnrolled,
        SUM(CASE WHEN status = 'dropped' THEN 1 ELSE 0 END) as droppedEnrolled,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completedEnrolled
      FROM course_enrollments
      WHERE course_id = ?
    `).get(courseId) as any;

    return NextResponse.json({
      success: true,
      data: {
        course,
        students,
        statistics: stats,
      },
    });
  } catch (error: any) {
    console.error('GET /api/admin/courses/[id]/students error:', error);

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
}
