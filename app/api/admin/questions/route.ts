/**
 * Admin Question Bank API
 * GET /api/admin/questions - Get question bank with filters
 * Requires admin role
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, DatabaseError } from '@/lib/utils/errors';
import { z } from 'zod';

// Validation schema for filters
const questionFiltersSchema = z.object({
  subjectId: z.number().int().positive().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  questionType: z.enum(['mcq', 'true_false', 'short_answer']).optional(),
  search: z.string().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
});

/**
 * GET /api/admin/questions
 * Get question bank with search and filter options
 */
export const GET = requireRoleWithSession(['admin'], async (request: NextRequest, user) => {
  const db = getDatabase();

  try {
    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const filters: any = {
      page: parseInt(searchParams.get('page') || '1', 10),
      limit: parseInt(searchParams.get('limit') || '20', 10),
    };

    if (searchParams.get('subjectId')) {
      filters.subjectId = parseInt(searchParams.get('subjectId')!, 10);
    }
    if (searchParams.get('difficulty')) {
      filters.difficulty = searchParams.get('difficulty');
    }
    if (searchParams.get('questionType')) {
      filters.questionType = searchParams.get('questionType');
    }
    if (searchParams.get('search')) {
      filters.search = searchParams.get('search');
    }

    const validatedFilters = questionFiltersSchema.parse(filters);

    // Build WHERE clause
    const conditions: string[] = [];
    const params: any[] = [];

    if (validatedFilters.subjectId !== undefined) {
      conditions.push('q.subject_id = ?');
      params.push(validatedFilters.subjectId);
    }

    if (validatedFilters.difficulty) {
      conditions.push('q.difficulty = ?');
      params.push(validatedFilters.difficulty);
    }

    if (validatedFilters.questionType) {
      conditions.push('q.question_type = ?');
      params.push(validatedFilters.questionType);
    }

    if (validatedFilters.search) {
      conditions.push('(q.question_text LIKE ? OR q.explanation LIKE ?)');
      const searchPattern = `%${validatedFilters.search}%`;
      params.push(searchPattern, searchPattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as count FROM questions q ${whereClause}`;
    const countResult = db.prepare(countQuery).get(params) as { count: number };
    const total = countResult.count;

    // Calculate pagination
    const offset = (validatedFilters.page - 1) * validatedFilters.limit;
    const totalPages = Math.ceil(total / validatedFilters.limit);

    // Get paginated results with subject information
    const dataQuery = `
      SELECT 
        q.id, q.subject_id as subjectId, q.question_text as questionText,
        q.question_type as questionType, q.options, q.correct_answer as correctAnswer,
        q.difficulty, q.marks, q.explanation,
        s.name as subjectName, s.code as subjectCode,
        q.created_at as createdAt, q.updated_at as updatedAt
      FROM questions q
      INNER JOIN subjects s ON q.subject_id = s.id
      ${whereClause}
      ORDER BY q.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const dataParams = [...params, validatedFilters.limit, offset];
    const rawQuestions = db.prepare(dataQuery).all(dataParams) as any[];

    // Parse JSON options
    const questions = rawQuestions.map((q) => ({
      ...q,
      options: q.options ? JSON.parse(q.options) : null,
    }));

    return NextResponse.json({
      success: true,
      data: questions,
      pagination: {
        page: validatedFilters.page,
        limit: validatedFilters.limit,
        total,
        totalPages,
      },
    });
  } catch (error: any) {
    console.error('GET /api/admin/questions error:', error);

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
