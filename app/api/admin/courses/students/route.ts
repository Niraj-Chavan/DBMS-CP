/**
 * Admin Course Students API
 * GET /api/admin/courses/students - Get students enrolled in specific courses
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError } from '@/lib/utils/errors';

/**
 * GET /api/admin/courses/students?courseIds=1,2,3
 * Get all students enrolled in the specified courses
 */
export const GET = requireRoleWithSession(['admin'], async (request: NextRequest, user) => {
  const db = getDatabase();

  try {
    const { searchParams } = new URL(request.url);
    const courseIdsParam = searchParams.get('courseIds');

    if (!courseIdsParam) {
      throw new AppError('courseIds parameter is required', 400);
    }

    // Parse and validate course IDs
    const courseIds = courseIdsParam
      .split(',')
      .map((id) => parseInt(id.trim(), 10))
      .filter((id) => !isNaN(id));

    if (courseIds.length === 0) {
      throw new AppError('Invalid course IDs provided', 400);
    }

    // Build placeholders for SQL IN clause
    const placeholders = courseIds.map(() => '?').join(',');

    // Get students enrolled in the specified courses
    const students = db
      .prepare(
        `
      SELECT DISTINCT
        ce.id,
        c.id as candidateId,
        c.name,
        c.email,
        c.enrollment_number as rollNumber,
        course.code as courseCode,
        course.name as courseName,
        ce.status
      FROM course_enrollments ce
      INNER JOIN candidates c ON ce.candidate_id = c.id
      INNER JOIN courses course ON ce.course_id = course.id
      WHERE ce.course_id IN (${placeholders})
        AND ce.status = 'active'
      ORDER BY course.code, c.enrollment_number
    `
      )
      .all(...courseIds) as any[];

    return NextResponse.json({
      success: true,
      data: students,
      meta: {
        totalStudents: students.length,
        courseCount: courseIds.length,
      },
    });
  } catch (error: any) {
    console.error('GET /api/admin/courses/students error:', error);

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
