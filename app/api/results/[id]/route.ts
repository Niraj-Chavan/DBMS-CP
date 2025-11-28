/**
 * Result Detail API Route
 * Handles retrieving specific result by ID
 */

import { NextRequest, NextResponse } from 'next/server';
import { resultService } from '@/lib/services/result.service';
import { AppError, NotFoundError } from '@/lib/utils/errors';

/**
 * GET /api/results/[id]
 * Get a specific result by ID with full details
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id, 10);

    if (isNaN(id)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid result ID',
          },
        },
        { status: 400 }
      );
    }

    const result = await resultService.findById(id);

    if (!result) {
      throw new NotFoundError('Result');
    }

    return NextResponse.json(
      {
        success: true,
        data: result,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching result:', error);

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
