/**
 * Subjects API - Individual subject operations
 * GET /api/subjects/[id] - Get subject by ID
 * PUT /api/subjects/[id] - Update subject
 * DELETE /api/subjects/[id] - Delete subject
 */

import { NextRequest, NextResponse } from 'next/server';
import { subjectService } from '@/lib/services/subject.service';
import { updateSubjectSchema } from '@/lib/utils/validation';
import { ValidationError, AppError, NotFoundError } from '@/lib/utils/errors';

/**
 * GET /api/subjects/[id]
 * Get a specific subject by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await params;
    const id = parseInt(idParam);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid subject ID');
    }

    const subject = await subjectService.findById(id);

    if (!subject) {
      throw new NotFoundError('Subject');
    }

    return NextResponse.json({
      success: true,
      data: subject,
    });
  } catch (error: any) {
    console.error(`GET /api/subjects/[id] error:`, error);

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
 * PUT /api/subjects/[id]
 * Update a subject
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await params;
    const id = parseInt(idParam);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid subject ID');
    }

    const body = await request.json();

    // Validate request body
    const validationResult = updateSubjectSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid subject data', validationResult.error.errors);
    }

    // Update subject
    const subject = await subjectService.update(id, validationResult.data);

    return NextResponse.json({
      success: true,
      data: subject,
      message: 'Subject updated successfully',
    });
  } catch (error: any) {
    console.error(`PUT /api/subjects/[id] error:`, error);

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
 * DELETE /api/subjects/[id]
 * Delete a subject
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await params;
    const id = parseInt(idParam);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid subject ID');
    }

    await subjectService.delete(id);

    return NextResponse.json({
      success: true,
      message: 'Subject deleted successfully',
    });
  } catch (error: any) {
    console.error(`DELETE /api/subjects/[id] error:`, error);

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
