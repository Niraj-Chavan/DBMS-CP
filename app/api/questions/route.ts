/**
 * Questions API - List and Create operations
 * GET /api/questions - List all questions with optional filtering and pagination
 * POST /api/questions - Create a new question
 */

import { NextRequest, NextResponse } from 'next/server';
import { questionService } from '@/lib/services/question.service';
import {
  createQuestionSchema,
  questionFilterSchema,
  paginationSchema,
} from '@/lib/utils/validation';
import { ValidationError, AppError } from '@/lib/utils/errors';

/**
 * GET /api/questions
 * List all questions with optional filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Parse pagination parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const paginationResult = paginationSchema.safeParse({ page, limit });
    if (!paginationResult.success) {
      throw new ValidationError('Invalid pagination parameters', paginationResult.error.errors);
    }

    // Parse filter parameters
    const filters: any = {};
    
    if (searchParams.get('subjectId')) {
      filters.subjectId = parseInt(searchParams.get('subjectId')!);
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

    const filterResult = questionFilterSchema.safeParse(filters);
    if (!filterResult.success) {
      throw new ValidationError('Invalid filter parameters', filterResult.error.errors);
    }

    // Fetch questions
    const result = await questionService.findAll(
      filterResult.data,
      paginationResult.data
    );

    return NextResponse.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error: any) {
    console.error('GET /api/questions error:', error);

    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
            details: error instanceof ValidationError ? error.details : undefined,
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

/**
 * POST /api/questions
 * Create a new question
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validationResult = createQuestionSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid question data', validationResult.error.errors);
    }

    // Create question
    const question = await questionService.create(validationResult.data);

    return NextResponse.json(
      {
        success: true,
        data: question,
        message: 'Question created successfully',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/questions error:', error);

    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
            details: error instanceof ValidationError ? error.details : undefined,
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
