/**
 * Exam API Routes
 * Handles listing and creating exams
 */

import { NextRequest, NextResponse } from 'next/server';
import { examService } from '@/lib/services/exam.service';
import { createExamSchema, examFilterSchema } from '@/lib/utils/validation';
import { AppError } from '@/lib/utils/errors';

/**
 * GET /api/exams
 * List all exams with optional filtering
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Parse filters
    const filters: any = {};

    const subjectId = searchParams.get('subjectId');
    if (subjectId) {
      filters.subjectId = parseInt(subjectId, 10);
    }

    const status = searchParams.get('status');
    if (status) {
      filters.status = status;
    }

    const search = searchParams.get('search');
    if (search) {
      filters.search = search;
    }

    // Validate filters
    const validatedFilters = examFilterSchema.parse(filters);

    // Fetch exams
    const exams = await examService.findAll(validatedFilters);

    return NextResponse.json({
      success: true,
      data: exams,
    });
  } catch (error: any) {
    console.error('Error fetching exams:', error);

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

/**
 * POST /api/exams
 * Create a new exam
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validatedData = createExamSchema.parse(body);

    // Create exam
    const exam = await examService.create(validatedData);

    return NextResponse.json(
      {
        success: true,
        data: exam,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating exam:', error);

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
