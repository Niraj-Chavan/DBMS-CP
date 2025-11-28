/**
 * Certification API - Individual certification operations
 * GET /api/certifications/[id] - Get certification details
 * DELETE /api/certifications/[id] - Delete certification
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getCertificationWithDetails,
  deleteCertification,
} from '@/lib/services/certification.service';
import { AppError, NotFoundError } from '@/lib/utils/errors';

/**
 * GET /api/certifications/[id]
 * Get certification details by ID
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new NotFoundError('Certification');
    }

    const certification = getCertificationWithDetails(id);

    if (!certification) {
      throw new NotFoundError('Certification');
    }

    // Transform to camelCase
    const transformed = {
      id: certification.id,
      resultId: certification.result_id,
      candidateId: certification.candidate_id,
      candidateName: certification.candidate_name,
      examId: certification.exam_id,
      examTitle: certification.exam_title,
      certificateNumber: certification.certificate_number,
      issueDate: certification.issue_date,
      filePath: certification.file_path,
      enrollmentNumber: certification.enrollment_number,
      subjectName: certification.subject_name,
      marksObtained: certification.marks_obtained,
      totalMarks: certification.total_marks,
      percentage: certification.percentage,
      grade: certification.grade,
    };

    return NextResponse.json({
      success: true,
      data: transformed,
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`GET /api/certifications/${params.id} error:`, error);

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
 * DELETE /api/certifications/[id]
 * Delete a certification
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const id = parseInt(params.id);

    if (isNaN(id) || id <= 0) {
      throw new NotFoundError('Certification');
    }

    deleteCertification(id);

    return NextResponse.json({
      success: true,
      message: 'Certificate deleted successfully',
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`DELETE /api/certifications/${params.id} error:`, error);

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
