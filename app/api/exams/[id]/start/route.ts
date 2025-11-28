/**
 * Start Exam API
 * POST /api/exams/[id]/start - Start an exam attempt for a candidate
 */

import { NextRequest, NextResponse } from 'next/server';
import { examService } from '@/lib/services/exam.service';
import { AppError, NotFoundError, ValidationError } from '@/lib/utils/errors';

/**
 * POST /api/exams/[id]/start
 * Start an exam attempt for a candidate
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const examId = parseInt(params.id);

    if (isNaN(examId) || examId <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    const body = await request.json();
    const { candidateId } = body;

    if (!candidateId || typeof candidateId !== 'number' || candidateId <= 0) {
      throw new ValidationError('Valid candidate ID is required');
    }

    // Check if there's already an in-progress attempt
    const db = require('@/lib/db').getDatabase();
    const existingAttempt = db
      .prepare(
        `SELECT 
          id, exam_id as examId, candidate_id as candidateId, start_time as startTime,
          end_time as endTime, status, created_at as createdAt
         FROM exam_attempts 
         WHERE exam_id = ? AND candidate_id = ? AND status = 'in_progress'`
      )
      .get(examId, candidateId);

    if (existingAttempt) {
      // Return existing attempt to allow continuation
      return NextResponse.json({
        success: true,
        data: existingAttempt,
        message: 'Continuing your in-progress exam. Good luck!',
        resumed: true,
      });
    }

    // Start new exam attempt
    const attempt = await examService.startAttempt(examId, candidateId);

    return NextResponse.json({
      success: true,
      data: attempt,
      message: 'Exam started successfully. Good luck!',
      resumed: false,
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`POST /api/exams/${params.id}/start error:`, error);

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
