/**
 * Candidates API - List and Create operations
 * GET /api/candidates - List all candidates with optional filtering and pagination
 * POST /api/candidates - Create a new candidate
 */

import { NextRequest, NextResponse } from 'next/server';
import { candidateService } from '@/lib/services/candidate.service';
import {
  createCandidateSchema,
  candidateFilterSchema,
  paginationSchema,
} from '@/lib/utils/validation';
import { ValidationError, AppError } from '@/lib/utils/errors';

/**
 * GET /api/candidates
 * List all candidates with optional filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Parse pagination parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const paginationResult = paginationSchema.safeParse({ page, limit });
    if (!paginationResult.success) {
      throw new ValidationError('Invalid pagination parameters', paginationResult.error.errors);
    }

    // Parse filter parameters
    const filters: any = {};
    
    if (searchParams.get('department')) {
      filters.department = searchParams.get('department');
    }
    
    if (searchParams.get('semester')) {
      filters.semester = parseInt(searchParams.get('semester')!);
    }
    
    if (searchParams.get('search')) {
      filters.search = searchParams.get('search');
    }

    const filterResult = candidateFilterSchema.safeParse(filters);
    if (!filterResult.success) {
      throw new ValidationError('Invalid filter parameters', filterResult.error.errors);
    }

    // Fetch candidates
    const result = await candidateService.findAll(
      filterResult.data,
      paginationResult.data
    );

    return NextResponse.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error: any) {
    console.error('GET /api/candidates error:', error);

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
 * POST /api/candidates
 * Create a new candidate
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validationResult = createCandidateSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid candidate data', validationResult.error.errors);
    }

    // Create candidate
    const candidate = await candidateService.create(validationResult.data);

    return NextResponse.json(
      {
        success: true,
        data: candidate,
        message: 'Candidate created successfully',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/candidates error:', error);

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
