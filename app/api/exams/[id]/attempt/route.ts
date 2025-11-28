/**
 * Exam Attempt Management API
 * GET /api/exams/[id]/attempt - Get current attempt status
 * DELETE /api/exams/[id]/attempt - Abandon current attempt
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { AppError, NotFoundError, ValidationError } from '@/lib/utils/errors';

/**
 * GET /api/exams/[id]/attempt
 * Get current attempt status for a candidate
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const examId = parseInt(params.id);
    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get('candidateId');

    if (isNaN(examId) || examId <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    if (!candidateId) {
      throw new ValidationError('Candidate ID is required');
    }

    const db = getDatabase();

    const attempt = db
      .prepare(
        `SELECT 
          id, exam_id as examId, candidate_id as candidateId, 
          start_time as startTime, end_time as endTime, 
          status, created_at as createdAt
         FROM exam_attempts 
         WHERE exam_id = ? AND candidate_id = ? AND status = 'in_progress'`
      )
      .get(examId, parseInt(candidateId));

    return NextResponse.json({
      success: true,
      data: attempt || null,
      hasInProgress: !!attempt,
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`GET /api/exams/${params.id}/attempt error:`, error);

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
 * DELETE /api/exams/[id]/attempt
 * Abandon/reset current in-progress attempt
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const examId = parseInt(params.id);
    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get('candidateId');

    if (isNaN(examId) || examId <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    if (!candidateId) {
      throw new ValidationError('Candidate ID is required');
    }

    const db = getDatabase();

    // Find in-progress attempt
    const attempt = db
      .prepare(
        `SELECT id FROM exam_attempts 
         WHERE exam_id = ? AND candidate_id = ? AND status = 'in_progress'`
      )
      .get(examId, parseInt(candidateId)) as { id: number } | undefined;

    if (!attempt) {
      throw new NotFoundError('In-progress attempt');
    }

    // Mark as expired instead of deleting (for audit trail)
    db.prepare(
      `UPDATE exam_attempts 
       SET status = 'expired', end_time = CURRENT_TIMESTAMP 
       WHERE id = ?`
    ).run(attempt.id);

    return NextResponse.json({
      success: true,
      message: 'Previous attempt abandoned. You can start a new attempt now.',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`DELETE /api/exams/${params.id}/attempt error:`, error);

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
