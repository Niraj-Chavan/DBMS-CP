/**
 * Courses API
 * GET /api/courses - Get all courses
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';

/**
 * GET /api/courses
 * Get all courses with enrollment counts
 */
export async function GET(request: NextRequest) {
  try {
    const db = getDatabase();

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
        SUM(CASE WHEN ce.status = 'active' THEN 1 ELSE 0 END) as activeEnrollments
      FROM courses c
      LEFT JOIN course_enrollments ce ON c.id = ce.course_id
      GROUP BY c.id
      ORDER BY c.department, c.semester, c.code
    `).all() as any[];

    return NextResponse.json({
      success: true,
      data: courses,
      count: courses.length,
    });
  } catch (error: any) {
    console.error('Error fetching courses:', error);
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
}
