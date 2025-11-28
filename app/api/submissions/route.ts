/**
 * Submission API Route
 * Handles exam answer submissions
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { submitExamAnswersSchema } from '@/lib/utils/validation';
import { AppError, NotFoundError, ValidationError, ConflictError } from '@/lib/utils/errors';
import { resultService } from '@/lib/services/result.service';

/**
 * POST /api/submissions
 * Submit exam answers for evaluation
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validatedData = submitExamAnswersSchema.parse(body);

    const db = getDatabase();

    // Get exam attempt details
    const attempt = db
      .prepare(
        `SELECT 
          ea.id, ea.exam_id as examId, ea.candidate_id as candidateId, 
          ea.start_time as startTime, ea.end_time as endTime, ea.status,
          e.duration_minutes as durationMinutes
         FROM exam_attempts ea
         JOIN exams e ON ea.exam_id = e.id
         WHERE ea.id = ?`
      )
      .get(validatedData.attemptId) as any;

    if (!attempt) {
      throw new NotFoundError('Exam attempt');
    }

    // Check if attempt is already submitted
    if (attempt.status === 'submitted') {
      throw new ConflictError('Exam has already been submitted');
    }

    // Check if attempt has expired
    if (attempt.status === 'expired') {
      throw new ValidationError('Exam attempt has expired');
    }

    // Validate submission is within exam duration
    const startTime = new Date(attempt.startTime + 'Z'); // Add Z to treat as UTC
    const currentTime = new Date();
    const elapsedMinutes = (currentTime.getTime() - startTime.getTime()) / (1000 * 60);

    if (elapsedMinutes > attempt.durationMinutes) {
      // Mark attempt as expired
      db.prepare(
        `UPDATE exam_attempts 
         SET status = 'expired', end_time = CURRENT_TIMESTAMP 
         WHERE id = ?`
      ).run(validatedData.attemptId);

      throw new ValidationError('Exam duration has exceeded. Submission not allowed.');
    }

    // Check for duplicate submissions (answers already exist for this attempt)
    const existingAnswers = db
      .prepare('SELECT COUNT(*) as count FROM answers WHERE attempt_id = ?')
      .get(validatedData.attemptId) as { count: number };

    if (existingAnswers.count > 0) {
      throw new ConflictError('Answers have already been submitted for this attempt');
    }

    // Get exam questions to validate submitted answers
    const examQuestions = db
      .prepare(
        `SELECT q.id, q.correct_answer as correctAnswer, q.marks
         FROM exam_questions eq
         JOIN questions q ON eq.question_id = q.id
         WHERE eq.exam_id = ?`
      )
      .all(attempt.examId) as Array<{ id: number; correctAnswer: string; marks: number }>;

    const questionMap = new Map(examQuestions.map(q => [q.id, q]));

    // Validate all submitted question IDs belong to this exam
    for (const answer of validatedData.answers) {
      if (!questionMap.has(answer.questionId)) {
        throw new ValidationError(
          `Question ID ${answer.questionId} does not belong to this exam`
        );
      }
    }

    // Store answers in database with evaluation
    const insertStmt = db.prepare(
      `INSERT INTO answers (attempt_id, question_id, answer_text, is_correct, marks_obtained, created_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    );

    for (const answer of validatedData.answers) {
      const question = questionMap.get(answer.questionId)!;
      
      // Compare answer with correct answer (case-insensitive trim)
      const isCorrect = answer.answerText.trim().toLowerCase() === 
                       question.correctAnswer.trim().toLowerCase();
      const marksObtained = isCorrect ? question.marks : 0;

      insertStmt.run(
        validatedData.attemptId,
        answer.questionId,
        answer.answerText,
        isCorrect ? 1 : 0,
        marksObtained
      );
    }

    // Update exam attempt status to submitted
    db.prepare(
      `UPDATE exam_attempts 
       SET status = 'submitted', end_time = CURRENT_TIMESTAMP 
       WHERE id = ?`
    ).run(validatedData.attemptId);

    // Automatically evaluate the submission and create result
    const result = await resultService.evaluateSubmission(validatedData.attemptId);

    return NextResponse.json(
      {
        success: true,
        data: {
          attemptId: validatedData.attemptId,
          status: 'submitted',
          message: 'Exam submitted successfully. Results have been evaluated.',
          result: {
            id: result.id,
            marksObtained: result.marksObtained,
            totalMarks: result.totalMarks,
            percentage: result.percentage,
            status: result.status,
            grade: result.grade,
          },
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error submitting exam:', error);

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
}
