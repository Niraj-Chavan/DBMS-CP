/**
 * Exam API - Individual exam operations
 * GET /api/exams/[id] - Get exam by ID
 * PUT /api/exams/[id] - Update exam
 * DELETE /api/exams/[id] - Delete exam
 */

import { NextRequest, NextResponse } from 'next/server';
import { examService } from '@/lib/services/exam.service';
import { updateExamSchema } from '@/lib/utils/validation';
import { ValidationError, AppError, NotFoundError } from '@/lib/utils/errors';

/**
 * GET /api/exams/[id]
 * Get a specific exam by ID with questions
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    const exam = await examService.findById(id);

    if (!exam) {
      throw new NotFoundError('Exam');
    }

    return NextResponse.json({
      success: true,
      data: exam,
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`GET /api/exams/${params.id} error:`, error);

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
 * PUT /api/exams/[id]
 * Update an exam
 */
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    const body = await request.json();

    // Validate request body
    const validationResult = updateExamSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid exam data', validationResult.error.errors);
    }

    // Update exam
    const exam = await examService.update(id, validationResult.data);

    return NextResponse.json({
      success: true,
      data: exam,
      message: 'Exam updated successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`PUT /api/exams/${params.id} error:`, error);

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
 * DELETE /api/exams/[id]
 * Delete an exam (only if no attempts exist)
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    await examService.delete(id);

    return NextResponse.json({
      success: true,
      message: 'Exam deleted successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`DELETE /api/exams/${params.id} error:`, error);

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
