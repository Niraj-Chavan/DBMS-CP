/**
 * Admin Exam Course Assignment API
 * POST /api/admin/exams/[id]/assign-courses - Assign courses to an exam
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, NotFoundError, ValidationError } from '@/lib/utils/errors';
import { z } from 'zod';

const assignCoursesSchema = z.object({
  courseIds: z.array(z.number().int().positive()).min(1, 'At least one course must be selected'),
});

/**
 * POST /api/admin/exams/[id]/assign-courses
 * Assign courses to an exam (replaces existing assignments)
 */
export async function POST(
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

      const body = await request.json();
      const validatedData = assignCoursesSchema.parse(body);

      // Use transaction to replace assignments
      db.transaction(() => {
        // Delete existing assignments
        db.prepare('DELETE FROM exam_course_assignments WHERE exam_id = ?').run(examId);

        // Insert new assignments
        const insertStmt = db.prepare(`
          INSERT INTO exam_course_assignments (exam_id, course_id, assigned_by, assigned_at)
          VALUES (?, ?, ?, CURRENT_TIMESTAMP)
        `);

        for (const courseId of validatedData.courseIds) {
          insertStmt.run(examId, courseId, user.id);
        }
      })();

      return NextResponse.json({
        success: true,
        message: 'Courses assigned successfully',
        data: {
          examId,
          assignedCourses: validatedData.courseIds.length,
        },
      });
    } catch (error: any) {
      console.error('POST /api/admin/exams/[id]/assign-courses error:', error);

      if (error.name === 'ZodError') {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Validation failed',
              details: error.errors,
            },
          },
          { status: 400 }
        );
      }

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
