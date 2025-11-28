/**
 * Exam Questions API
 * GET /api/exams/[id]/questions - Get exam questions (without correct answers)
 */

import { NextRequest, NextResponse } from 'next/server';
import { examService } from '@/lib/services/exam.service';
import { AppError, NotFoundError, ValidationError } from '@/lib/utils/errors';

/**
 * GET /api/exams/[id]/questions
 * Get exam questions without revealing correct answers
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const examId = parseInt(params.id);

    if (isNaN(examId) || examId <= 0) {
      throw new ValidationError('Invalid exam ID');
    }

    // Get exam questions (without correct answers)
    const questions = await examService.getExamQuestions(examId);

    return NextResponse.json({
      success: true,
      data: questions,
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`GET /api/exams/${params.id}/questions error:`, error);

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
