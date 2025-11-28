/**
 * Candidate API - Individual candidate operations
 * GET /api/candidates/[id] - Get candidate by ID
 * PUT /api/candidates/[id] - Update candidate
 * DELETE /api/candidates/[id] - Delete candidate
 */

import { NextRequest, NextResponse } from 'next/server';
import { candidateService } from '@/lib/services/candidate.service';
import { updateCandidateSchema } from '@/lib/utils/validation';
import { ValidationError, AppError, NotFoundError } from '@/lib/utils/errors';

/**
 * GET /api/candidates/[id]
 * Get a specific candidate by ID
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid candidate ID');
    }

    const candidate = await candidateService.findById(id);

    if (!candidate) {
      throw new NotFoundError('Candidate');
    }

    return NextResponse.json({
      success: true,
      data: candidate,
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`GET /api/candidates/${params.id} error:`, error);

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
 * PUT /api/candidates/[id]
 * Update a candidate
 */
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid candidate ID');
    }

    const body = await request.json();

    // Validate request body
    const validationResult = updateCandidateSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid candidate data', validationResult.error.errors);
    }

    // Update candidate
    const candidate = await candidateService.update(id, validationResult.data);

    return NextResponse.json({
      success: true,
      data: candidate,
      message: 'Candidate updated successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`PUT /api/candidates/${params.id} error:`, error);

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
 * DELETE /api/candidates/[id]
 * Delete a candidate
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new ValidationError('Invalid candidate ID');
    }

    await candidateService.delete(id);

    return NextResponse.json({
      success: true,
      message: 'Candidate deleted successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`DELETE /api/candidates/${params.id} error:`, error);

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
