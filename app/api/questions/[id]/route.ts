/**
 * Questions API - Individual question operations
 * GET /api/questions/[id] - Get question by ID
 * PUT /api/questions/[id] - Update question
 * DELETE /api/questions/[id] - Delete question
 */

import { NextRequest, NextResponse } from 'next/server';
import { questionService } from '@/lib/services/question.service';
import { updateQuestionSchema } from '@/lib/utils/validation';
import { ValidationError, AppError, NotFoundError } from '@/lib/utils/errors';

/**
 * GET /api/questions/[id]
 * Get a specific question by ID
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid question ID');
    }

    const question = await questionService.findById(id);

    if (!question) {
      throw new NotFoundError('Question');
    }

    return NextResponse.json({
      success: true,
      data: question,
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`GET /api/questions/${params.id} error:`, error);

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
 * PUT /api/questions/[id]
 * Update a question
 */
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid question ID');
    }

    const body = await request.json();

    // Validate request body
    const validationResult = updateQuestionSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid question data', validationResult.error.errors);
    }

    // Update question
    const question = await questionService.update(id, validationResult.data);

    return NextResponse.json({
      success: true,
      data: question,
      message: 'Question updated successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`PUT /api/questions/${params.id} error:`, error);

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
 * DELETE /api/questions/[id]
 * Delete a question
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid question ID');
    }

    await questionService.delete(id);

    return NextResponse.json({
      success: true,
      message: 'Question deleted successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`DELETE /api/questions/${params.id} error:`, error);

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
