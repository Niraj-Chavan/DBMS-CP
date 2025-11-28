/**
 * Subjects API - List and Create operations
 * GET /api/subjects - List all subjects
 * POST /api/subjects - Create a new subject
 */

import { NextRequest, NextResponse } from 'next/server';
import { subjectService } from '@/lib/services/subject.service';
import { createSubjectSchema } from '@/lib/utils/validation';
import { ValidationError, AppError } from '@/lib/utils/errors';

/**
 * GET /api/subjects
 * List all subjects sorted by subject code
 */
export async function GET(request: NextRequest) {
  try {
    // Fetch all subjects
    const subjects = await subjectService.findAll();

    return NextResponse.json({
      success: true,
      data: subjects,
    });
  } catch (error: any) {
    console.error('GET /api/subjects error:', error);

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
 * POST /api/subjects
 * Create a new subject
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validationResult = createSubjectSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid subject data', validationResult.error.errors);
    }

    // Create subject
    const subject = await subjectService.create(validationResult.data);

    return NextResponse.json(
      {
        success: true,
        data: subject,
        message: 'Subject created successfully',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/subjects error:', error);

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
