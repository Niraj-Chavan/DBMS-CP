/**
 * Student Exam Start API
 * POST /api/student/exams/[id]/start - Start an exam attempt
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, NotFoundError, ConflictError, ValidationError } from '@/lib/utils/errors';

/**
 * POST /api/student/exams/[id]/start
 * Start an exam attempt for the authenticated student
 * Validates that the student is enrolled in a course assigned to the exam
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return requireRoleWithSession(['student'], async (req: NextRequest, user) => {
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

      const { id } = await params;
      const examId = parseInt(id, 10);

      if (isNaN(examId)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Invalid exam ID',
              code: 'INVALID_ID',
            },
          },
          { status: 400 }
        );
      }

      const db = getDatabase();

      // Verify exam exists and is published
      const exam = db
        .prepare(
          `
          SELECT id, title, status, duration_minutes as durationMinutes
          FROM exams
          WHERE id = ?
        `
        )
        .get(examId) as any;

      if (!exam) {
        throw new NotFoundError('Exam');
      }

      if (exam.status !== 'published') {
        throw new ValidationError('Exam is not available for taking');
      }

      // Verify student is enrolled in a course assigned to this exam
      const enrollment = db
        .prepare(
          `
          SELECT COUNT(*) as count
          FROM exam_course_assignments eca
          INNER JOIN courses c ON eca.course_id = c.id
          INNER JOIN course_enrollments ce ON c.id = ce.course_id
          WHERE eca.exam_id = ? 
            AND ce.candidate_id = ? 
            AND ce.status = 'active'
        `
        )
        .get(examId, user.candidateId) as { count: number };

      if (enrollment.count === 0) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'You are not enrolled in any course assigned to this exam',
              code: 'ACCESS_DENIED',
            },
          },
          { status: 403 }
        );
      }

      // Check if student already has an in-progress attempt
      const existingAttempt = db
        .prepare(
          `
          SELECT id, start_time as startTime
          FROM exam_attempts 
          WHERE exam_id = ? AND candidate_id = ? AND status = 'in_progress'
        `
        )
        .get(examId, user.candidateId) as any;

      if (existingAttempt) {
        // Get exam questions for existing attempt
        const questions = db
          .prepare(
            `
            SELECT 
              q.id, 
              q.question_text as questionText, 
              q.question_type as questionType,
              q.options, 
              q.difficulty, 
              q.marks, 
              eq.question_order as questionOrder
            FROM exam_questions eq
            JOIN questions q ON eq.question_id = q.id
            WHERE eq.exam_id = ?
            ORDER BY eq.question_order ASC
          `
          )
          .all(examId) as any[];

        // Parse JSON options
        const parsedQuestions = questions.map((q) => ({
          ...q,
          options: q.options ? JSON.parse(q.options) : null,
        }));

        // Get attempt details
        const attempt = db
          .prepare(
            `
            SELECT 
              id, 
              exam_id as examId, 
              candidate_id as candidateId, 
              start_time as startTime,
              status
            FROM exam_attempts
            WHERE id = ?
          `
          )
          .get(existingAttempt.id) as any;

        // Return existing attempt with full data
        return NextResponse.json({
          success: true,
          data: {
            attempt,
            exam: {
              id: exam.id,
              title: exam.title,
              durationMinutes: exam.durationMinutes,
            },
            questions: parsedQuestions,
          },
        });
      }

      // Create new exam attempt
      const result = db
        .prepare(
          `
          INSERT INTO exam_attempts (exam_id, candidate_id, start_time, status, created_at)
          VALUES (?, ?, CURRENT_TIMESTAMP, 'in_progress', CURRENT_TIMESTAMP)
        `
        )
        .run(examId, user.candidateId);

      const attemptId = result.lastInsertRowid as number;

      // Get exam questions (without correct answers)
      const questions = db
        .prepare(
          `
          SELECT 
            q.id, 
            q.question_text as questionText, 
            q.question_type as questionType,
            q.options, 
            q.difficulty, 
            q.marks, 
            eq.question_order as questionOrder
          FROM exam_questions eq
          JOIN questions q ON eq.question_id = q.id
          WHERE eq.exam_id = ?
          ORDER BY eq.question_order ASC
        `
        )
        .all(examId) as any[];

      // Parse JSON options
      const parsedQuestions = questions.map((q) => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : null,
      }));

      // Get attempt details
      const attempt = db
        .prepare(
          `
          SELECT 
            id, 
            exam_id as examId, 
            candidate_id as candidateId, 
            start_time as startTime,
            status
          FROM exam_attempts
          WHERE id = ?
        `
        )
        .get(attemptId) as any;

      return NextResponse.json(
        {
          success: true,
          data: {
            attempt,
            exam: {
              id: exam.id,
              title: exam.title,
              durationMinutes: exam.durationMinutes,
            },
            questions: parsedQuestions,
          },
        },
        { status: 201 }
      );
    } catch (error: any) {
      console.error('Error starting exam attempt:', error);

      if (error instanceof NotFoundError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: error.message,
              code: 'NOT_FOUND',
            },
          },
          { status: 404 }
        );
      }

      if (error instanceof ValidationError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: error.message,
              code: 'VALIDATION_ERROR',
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
  })(request);
}
