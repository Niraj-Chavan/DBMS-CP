/**
 * Certifications API Route
 * Handles listing certifications and creating new ones
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  listCertifications,
  getCertificationCount,
  createCertification,
} from '@/lib/services/certification.service';
import { AppError, ValidationError } from '@/lib/utils/errors';

/**
 * GET /api/certifications
 * List all certifications with optional filtering by candidateId or examId
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const filters: any = {};

    const candidateId = searchParams.get('candidateId');
    if (candidateId) {
      const parsedId = parseInt(candidateId, 10);
      if (isNaN(parsedId) || parsedId <= 0) {
        throw new ValidationError('Invalid candidateId parameter');
      }
      filters.candidate_id = parsedId;
    }

    const examId = searchParams.get('examId');
    if (examId) {
      const parsedId = parseInt(examId, 10);
      if (isNaN(parsedId) || parsedId <= 0) {
        throw new ValidationError('Invalid examId parameter');
      }
      filters.exam_id = parsedId;
    }

    // Pagination
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    if (isNaN(limit) || limit <= 0 || limit > 100) {
      throw new ValidationError('Limit must be between 1 and 100');
    }
    if (isNaN(offset) || offset < 0) {
      throw new ValidationError('Offset must be non-negative');
    }

    // Fetch certifications
    const certifications = listCertifications(filters, limit, offset);
    const total = getCertificationCount(filters);

    // Transform snake_case to camelCase for frontend
    const transformedCertifications = certifications.map((cert) => ({
      id: cert.id,
      resultId: cert.result_id,
      candidateId: cert.candidate_id,
      candidateName: cert.candidate_name,
      examId: cert.exam_id,
      examTitle: cert.exam_title,
      certificateNumber: cert.certificate_number,
      issueDate: cert.issue_date,
      filePath: cert.file_path,
      enrollmentNumber: cert.enrollment_number,
      subjectName: cert.subject_name,
      marksObtained: cert.marks_obtained,
      totalMarks: cert.total_marks,
      percentage: cert.percentage,
      grade: cert.grade,
    }));

    return NextResponse.json(
      {
        success: true,
        data: transformedCertifications,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + certifications.length < total,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('GET /api/certifications error:', error);

    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
            code: error.constructor.name,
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
          code: 'InternalServerError',
        },
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/certifications
 * Create a new certification for a passed exam result
 * Body: { resultId: number }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { resultId } = body;

    if (!resultId || typeof resultId !== 'number' || resultId <= 0) {
      throw new ValidationError('resultId is required and must be a positive number');
    }

    // Create certification
    const certification = await createCertification(resultId);

    return NextResponse.json(
      {
        success: true,
        data: certification,
        message: 'Certificate generated successfully',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/certifications error:', error);

    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
            code: error.constructor.name,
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
          code: 'InternalServerError',
        },
      },
      { status: 500 }
    );
  }
}
