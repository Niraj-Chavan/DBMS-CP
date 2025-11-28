/**
 * Submit Exam API
 * POST /api/exams/[id]/submit - Submit exam answers and auto-grade
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { createCertification } from '@/lib/services/certification.service';
import { AppError, NotFoundError, ValidationError } from '@/lib/utils/errors';

/**
 * Type definitions for exam submission
 */
interface SubmitAnswerInput {
  questionId: number;
  answerText: string;
}

interface ProcessedAnswer {
  attemptId: number;
  questionId: number;
  answerText: string;
  isCorrect: boolean | null;
  marksObtained: number;
}

interface QuestionData {
  id: number;
  correct_answer: string;
  marks: number;
  question_type: string;
}

interface ExamAttempt {
  id: number;
  exam_id: number;
  candidate_id: number;
  start_time: string;
  end_time: string | null;
  status: string;
}

interface ExamData {
  id: number;
  title: string;
  total_marks: number;
  passing_marks: number;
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

/**
 * POST /api/exams/[id]/submit
 * Submit exam answers and auto-grade
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const examId = parseInt(params.id);

    if (isNaN(examId) || examId <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    const body = await request.json();
    const { attemptId, answers } = body;

    if (!attemptId || typeof attemptId !== 'number') {
      throw new ValidationError('Valid attempt ID is required');
    }

    if (!Array.isArray(answers) || answers.length === 0) {
      throw new ValidationError('Answers array is required');
    }

    const db = getDatabase();

    // Verify attempt exists and belongs to this exam
    const attempt = db
      .prepare('SELECT * FROM exam_attempts WHERE id = ? AND exam_id = ?')
      .get(attemptId, examId) as ExamAttempt | undefined;

    if (!attempt) {
      throw new NotFoundError('Exam attempt');
    }

    // Check if already submitted or completed
    if (attempt.status === 'submitted' || attempt.status === 'completed') {
      throw new ValidationError('Exam has already been submitted');
    }

    // Get exam details
    const exam = db
      .prepare('SELECT id, title, total_marks, passing_marks FROM exams WHERE id = ?')
      .get(examId) as ExamData | undefined;

    if (!exam) {
      throw new NotFoundError('Exam');
    }

    // Get all questions with correct answers
    const questions = db
      .prepare(`
        SELECT q.id, q.correct_answer, q.marks, q.question_type
        FROM exam_questions eq
        JOIN questions q ON eq.question_id = q.id
        WHERE eq.exam_id = ?
        ORDER BY eq.question_order
      `)
      .all(examId) as QuestionData[];

    if (questions.length === 0) {
      throw new ValidationError('No questions found for this exam');
    }

    // Requirement 13.1: Validate that all required questions have been answered
    const questionMap = new Map(questions.map(q => [q.id, q]));
    const answeredQuestionIds = new Set(answers.map((a: SubmitAnswerInput) => a.questionId));
    const unansweredQuestions: number[] = [];

    for (const question of questions) {
      if (!answeredQuestionIds.has(question.id)) {
        unansweredQuestions.push(question.id);
      }
    }

    if (unansweredQuestions.length > 0) {
      throw new ValidationError(
        `Please answer all required questions. Unanswered questions: ${unansweredQuestions.join(', ')}`
      );
    }

    // Process and grade answers
    let totalMarksObtained = 0;
    const processedAnswers: ProcessedAnswer[] = [];

    for (const answer of answers as SubmitAnswerInput[]) {
      const question = questionMap.get(answer.questionId);
      
      if (!question) {
        throw new ValidationError(`Invalid question ID: ${answer.questionId}`);
      }

      let isCorrect: boolean | null = false;
      let marksObtained = 0;

      // Requirement 13.3: Auto-calculate score by comparing answers with correct answers
      if (question.question_type === 'mcq' || question.question_type === 'true_false') {
        isCorrect = answer.answerText.trim().toLowerCase() === 
                    question.correct_answer.trim().toLowerCase();
        marksObtained = isCorrect ? question.marks : 0;
      } else {
        // Short answer - needs manual grading, set to null for now
        isCorrect = null;
        marksObtained = 0;
      }

      totalMarksObtained += marksObtained;

      processedAnswers.push({
        attemptId,
        questionId: answer.questionId,
        answerText: answer.answerText,
        isCorrect,
        marksObtained,
      });
    }

    // Requirement 13.2: Save all answers to the database with a transaction to ensure data integrity
    // Requirement 13.4: Update the exam attempt status to "completed" and store the final score
    const transaction = db.transaction(() => {
      // Insert answers
      const insertAnswer = db.prepare(`
        INSERT INTO answers (attempt_id, question_id, answer_text, is_correct, marks_obtained)
        VALUES (?, ?, ?, ?, ?)
      `);

      for (const answer of processedAnswers) {
        // Convert boolean to integer for SQLite (true -> 1, false -> 0, null -> null)
        const isCorrectValue = answer.isCorrect === null ? null : (answer.isCorrect ? 1 : 0);
        
        insertAnswer.run(
          answer.attemptId,
          answer.questionId,
          answer.answerText,
          isCorrectValue,
          answer.marksObtained
        );
      }

      // Update attempt status to 'completed' (as per requirement 13.4)
      db.prepare(`
        UPDATE exam_attempts 
        SET status = 'completed', end_time = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).run(attemptId);

      // Calculate result
      const percentage = (totalMarksObtained / exam.total_marks) * 100;
      const status = totalMarksObtained >= exam.passing_marks ? 'pass' : 'fail';
      const grade = calculateGrade(percentage);

      // Insert result
      const resultInsert = db.prepare(`
        INSERT INTO results (
          attempt_id, candidate_id, exam_id, 
          total_marks, marks_obtained, percentage, 
          status, grade, evaluated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `);

      const resultInfo = resultInsert.run(
        attemptId,
        attempt.candidate_id,
        examId,
        exam.total_marks,
        totalMarksObtained,
        percentage,
        status,
        grade
      );

      return {
        resultId: resultInfo.lastInsertRowid as number,
        totalMarks: exam.total_marks,
        marksObtained: totalMarksObtained,
        percentage,
        status,
        grade,
      };
    });

    const result = transaction();

    // Auto-generate certificate if passed
    let certificate = null;
    if (result.status === 'pass') {
      try {
        certificate = await createCertification(result.resultId);
      } catch (error) {
        console.error('Failed to generate certificate:', error);
        // Don't fail the submission if certificate generation fails
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        result,
        certificate,
      },
      message: result.status === 'pass' 
        ? 'Congratulations! You passed the exam. Certificate generated.' 
        : 'Exam submitted. Unfortunately, you did not pass this time.',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`POST /api/exams/${params.id}/submit error:`, error);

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
