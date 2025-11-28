/**
 * Admin Exam API Routes
 * POST /api/admin/exams - Create exam with question selection from question bank
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { examService } from '@/lib/services/exam.service';
import { getDatabase } from '@/lib/db';
import { AppError, ValidationError, DatabaseError } from '@/lib/utils/errors';
import { z } from 'zod';

// Validation schema for creating exam with questions and course assignments
const createExamWithQuestionsSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  subjectId: z.number().int().positive('Subject ID must be positive'),
  description: z.string().optional(),
  durationMinutes: z.number().int().positive('Duration must be positive'),
  passingMarks: z.number().int().min(0, 'Passing marks must be non-negative'),
  scheduledDate: z.string().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  selectedQuestionIds: z.array(z.number().int()).default([]),
  newQuestions: z.array(z.object({
    questionText: z.string().min(1),
    questionType: z.enum(['mcq', 'true_false', 'short_answer']),
    options: z.array(z.string()).optional(),
    correctAnswer: z.string().min(1),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    marks: z.number().int().positive().default(1),
    explanation: z.string().optional(),
  })).default([]),
  courseIds: z.array(z.number().int()).default([]),
});

/**
 * POST /api/admin/exams
 * Create a new exam with question selection and course assignments
 */
export const POST = requireRoleWithSession(['admin'], async (request: NextRequest, user) => {
  const db = getDatabase();
  
  try {
    const body = await request.json();
    const validatedData = createExamWithQuestionsSchema.parse(body);

    // Start transaction
    const result = db.transaction(() => {
      // 1. Create new questions if provided
      const newQuestionIds: number[] = [];
      if (validatedData.newQuestions.length > 0) {
        const insertQuestionStmt = db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks, explanation, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `);

        for (const q of validatedData.newQuestions) {
          const optionsJson = q.options ? JSON.stringify(q.options) : null;
          const insertResult = insertQuestionStmt.run(
            validatedData.subjectId,
            q.questionText,
            q.questionType,
            optionsJson,
            q.correctAnswer,
            q.difficulty,
            q.marks,
            q.explanation || null
          );
          newQuestionIds.push(insertResult.lastInsertRowid as number);
        }
      }

      // 2. Combine selected and new question IDs
      const allQuestionIds = [...validatedData.selectedQuestionIds, ...newQuestionIds];

      // 3. Calculate total marks
      let totalMarks = 0;
      if (allQuestionIds.length > 0) {
        const placeholders = allQuestionIds.map(() => '?').join(',');
        const marksResult = db.prepare(`SELECT SUM(marks) as total FROM questions WHERE id IN (${placeholders})`).get(allQuestionIds) as { total: number | null };
        totalMarks = marksResult.total || 0;
      }

      // Validate passing marks
      if (totalMarks > 0 && validatedData.passingMarks > totalMarks) {
        throw new ValidationError('Passing marks cannot exceed total marks');
      }

      // 4. Create exam
      const examResult = db.prepare(`
        INSERT INTO exams (title, subject_id, description, duration_minutes, total_marks, passing_marks, scheduled_date, status, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `).run(
        validatedData.title,
        validatedData.subjectId,
        validatedData.description || null,
        validatedData.durationMinutes,
        totalMarks,
        validatedData.passingMarks,
        validatedData.scheduledDate || null,
        validatedData.status || 'draft',
        user.id
      );

      const examId = examResult.lastInsertRowid as number;

      // 5. Associate questions with exam
      if (allQuestionIds.length > 0) {
        const insertExamQuestionStmt = db.prepare(`
          INSERT INTO exam_questions (exam_id, question_id, question_order, created_at)
          VALUES (?, ?, ?, CURRENT_TIMESTAMP)
        `);

        allQuestionIds.forEach((questionId, index) => {
          insertExamQuestionStmt.run(examId, questionId, index + 1);
        });
      }

      // 6. Assign exam to courses
      if (validatedData.courseIds.length > 0) {
        const insertAssignmentStmt = db.prepare(`
          INSERT INTO exam_course_assignments (exam_id, course_id, assigned_by, assigned_at)
          VALUES (?, ?, ?, CURRENT_TIMESTAMP)
        `);

        for (const courseId of validatedData.courseIds) {
          insertAssignmentStmt.run(examId, courseId, user.id);
        }
      }

      return examId;
    })();

    // Fetch the created exam with all details
    const createdExam = await examService.findById(result);

    return NextResponse.json(
      {
        success: true,
        data: createdExam,
        message: 'Exam created successfully',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/admin/exams error:', error);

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
});
