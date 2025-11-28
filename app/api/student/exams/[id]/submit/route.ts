/**
 * Student Exam Submit API
 * POST /api/student/exams/[id]/submit - Submit exam answers with transaction
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, NotFoundError, ConflictError, ValidationError } from '@/lib/utils/errors';
import { createCertification } from '@/lib/services/certification.service';

interface SubmitAnswer {
  questionId: number;
  answerText: string;
}

/**
 * POST /api/student/exams/[id]/submit
 * Submit exam answers with transaction-based processing
 * Validates ownership, saves answers, calculates score, creates result, and generates certificate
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

      // Parse request body
      const body = await request.json();
      const { attemptId, answers } = body as {
        attemptId: number;
        answers: SubmitAnswer[];
      };

      if (!attemptId || !answers || !Array.isArray(answers)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Invalid request body. Required: attemptId, answers[]',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        );
      }

      const db = getDatabase();

      // Verify attempt exists and belongs to the student
      const attempt = db
        .prepare(
          `
          SELECT 
            id, 
            exam_id as examId, 
            candidate_id as candidateId, 
            status,
            start_time as startTime
          FROM exam_attempts
          WHERE id = ? AND exam_id = ?
        `
        )
        .get(attemptId, examId) as any;

      if (!attempt) {
        throw new NotFoundError('Exam attempt');
      }

      // Validate ownership
      if (attempt.candidateId !== user.candidateId) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'You can only submit your own exam attempts',
              code: 'ACCESS_DENIED',
            },
          },
          { status: 403 }
        );
      }

      // Check if already submitted
      if (attempt.status === 'submitted') {
        throw new ConflictError('Exam attempt has already been submitted');
      }

      // Get exam details
      const exam = db
        .prepare(
          `
          SELECT 
            id, 
            title, 
            total_marks as totalMarks, 
            passing_marks as passingMarks
          FROM exams
          WHERE id = ?
        `
        )
        .get(examId) as any;

      if (!exam) {
        throw new NotFoundError('Exam');
      }

      // Get all questions with correct answers
      const questions = db
        .prepare(
          `
          SELECT 
            q.id, 
            q.correct_answer as correctAnswer, 
            q.marks
          FROM exam_questions eq
          JOIN questions q ON eq.question_id = q.id
          WHERE eq.exam_id = ?
        `
        )
        .all(examId) as any[];

      // Create a map for quick lookup
      const questionMap = new Map(
        questions.map((q) => [q.id, { correctAnswer: q.correctAnswer, marks: q.marks }])
      );

      // Use transaction for atomic submission
      const result = db.transaction(() => {
        let totalMarksObtained = 0;

        // Process each answer
        const insertAnswer = db.prepare(
          `
          INSERT INTO answers (attempt_id, question_id, answer_text, is_correct, marks_obtained, created_at)
          VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `
        );

        for (const answer of answers) {
          const questionData = questionMap.get(answer.questionId);

          if (!questionData) {
            throw new ValidationError(`Invalid question ID: ${answer.questionId}`);
          }

          // Check if answer is correct (case-insensitive comparison)
          const isCorrect =
            answer.answerText.trim().toLowerCase() ===
            questionData.correctAnswer.trim().toLowerCase();

          const marksObtained = isCorrect ? questionData.marks : 0;
          totalMarksObtained += marksObtained;

          // Insert answer
          insertAnswer.run(
            attemptId,
            answer.questionId,
            answer.answerText,
            isCorrect ? 1 : 0,
            marksObtained
          );
        }

        // Update exam attempt status
        db.prepare(
          `
          UPDATE exam_attempts
          SET status = 'submitted', end_time = CURRENT_TIMESTAMP
          WHERE id = ?
        `
        ).run(attemptId);

        // Calculate percentage
        const percentage = exam.totalMarks > 0 ? (totalMarksObtained / exam.totalMarks) * 100 : 0;

        // Determine pass/fail status
        const status = totalMarksObtained >= exam.passingMarks ? 'pass' : 'fail';

        // Calculate grade
        const grade = calculateGrade(percentage);

        // Create result record
        const resultInsert = db
          .prepare(
            `
            INSERT INTO results (
              attempt_id, 
              candidate_id, 
              exam_id, 
              total_marks, 
              marks_obtained, 
              percentage, 
              status, 
              grade, 
              evaluated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          `
          )
          .run(
            attemptId,
            user.candidateId,
            examId,
            exam.totalMarks,
            totalMarksObtained,
            percentage,
            status,
            grade
          );

        const resultId = resultInsert.lastInsertRowid as number;

        return {
          resultId,
          totalMarks: exam.totalMarks,
          marksObtained: totalMarksObtained,
          percentage,
          status,
          grade,
        };
      })();

      // Generate certificate if passed (outside transaction)
      let certificate = null;
      if (result.status === 'pass') {
        try {
          certificate = await createCertification(result.resultId);
        } catch (certError) {
          console.error('Error generating certificate:', certError);
          // Don't fail the submission if certificate generation fails
        }
      }

      return NextResponse.json({
        success: true,
        data: {
          attemptId,
          examId,
          result: {
            id: result.resultId,
            totalMarks: result.totalMarks,
            marksObtained: result.marksObtained,
            percentage: result.percentage,
            status: result.status,
            grade: result.grade,
          },
          certificate: certificate
            ? {
                id: certificate.id,
                certificateNumber: certificate.certificate_number,
              }
            : null,
        },
      });
    } catch (error: any) {
      console.error('Error submitting exam:', error);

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

      if (error instanceof ConflictError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: error.message,
              code: 'CONFLICT',
            },
          },
          { status: 409 }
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
            message: 'Failed to submit exam. Please try again.',
            code: 'SUBMISSION_FAILED',
          },
        },
        { status: 500 }
      );
    }
  })(request);
}

/**
 * Calculate grade based on percentage
 */
function calculateGrade(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}
