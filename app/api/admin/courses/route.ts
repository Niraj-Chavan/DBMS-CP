/**
 * Admin Courses API
 * GET /api/admin/courses - Get all courses with enrollment stats
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError } from '@/lib/utils/errors';

/**
 * GET /api/admin/courses
 * Get all courses with enrollment statistics
 */
export const GET = requireRoleWithSession(['admin'], async (request: NextRequest, user) => {
  const db = getDatabase();

  try {
    const courses = db.prepare(`
      SELECT 
        c.id,
        c.code,
        c.name,
        c.subject_id as subjectId,
        c.semester,
        c.department,
        c.faculty_id as facultyId,
        c.academic_year as academicYear,
        c.description,
        COUNT(DISTINCT ce.id) as totalEnrollments,
        SUM(CASE WHEN ce.status = 'active' THEN 1 ELSE 0 END) as activeEnrollments,
        c.created_at as createdAt,
        c.updated_at as updatedAt
      FROM courses c
      LEFT JOIN course_enrollments ce ON c.id = ce.course_id
      GROUP BY c.id
      ORDER BY c.department, c.semester, c.code
    `).all() as any[];

    return NextResponse.json({
      success: true,
      data: courses,
    });
  } catch (error: any) {
    console.error('GET /api/admin/courses error:', error);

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
