/**
 * Exam Archive API
 * POST /api/exams/[id]/archive - Archive an exam
 */

import { NextRequest, NextResponse } from 'next/server';
import { examService } from '@/lib/services/exam.service';
import { AppError, NotFoundError, ConflictError } from '@/lib/utils/errors';

/**
 * POST /api/exams/[id]/archive
 * Archive an exam (change status to 'archived')
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new NotFoundError('Exam');
    }

    // Archive the exam
    const exam = await examService.archive(id);

    return NextResponse.json({
      success: true,
      data: exam,
      message: 'Exam archived successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`POST /api/exams/${params.id}/archive error:`, error);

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
