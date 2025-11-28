/**
 * Student Certificate Download API
 * GET /api/student/certificates/[id]/download - Download certificate PDF
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';
import { AppError, NotFoundError } from '@/lib/utils/errors';
import * as fs from 'fs';
import * as path from 'path';

/**
 * GET /api/student/certificates/[id]/download
 * Download certificate PDF for the authenticated student
 * Validates ownership before serving the file
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return requireRoleWithSession(['student'], async (req: NextRequest, user) => {
    const { id } = await params;
    try {
      if (!user.candidateId) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Student profile not found',
              code: 'PROFILE_NOT_FOUND',
            },
          },
          { status: 404 }
        );
      }

      const certificateId = parseInt(id, 10);

      if (isNaN(certificateId)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Invalid certificate ID',
              code: 'INVALID_ID',
            },
          },
          { status: 400 }
        );
      }

      const db = getDatabase();

      // Get certificate and validate ownership
      const certificate = db
        .prepare(
          `
          SELECT 
            cert.id,
            cert.candidate_id as candidateId,
            cert.certificate_number as certificateNumber,
            cert.file_path as filePath,
            c.name as candidateName,
            e.title as examTitle
          FROM certifications cert
          INNER JOIN candidates c ON cert.candidate_id = c.id
          INNER JOIN exams e ON cert.exam_id = e.id
          WHERE cert.id = ?
        `
        )
        .get(certificateId) as any;

      if (!certificate) {
        throw new NotFoundError('Certificate');
      }

      // Validate ownership - student can only download their own certificates
      if (certificate.candidateId !== user.candidateId) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'You can only download your own certificates',
              code: 'ACCESS_DENIED',
            },
          },
          { status: 403 }
        );
      }

      // Get absolute file path
      const absolutePath = path.join(process.cwd(), certificate.filePath);

      // Check if file exists
      if (!fs.existsSync(absolutePath)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Certificate file not found',
              code: 'FILE_NOT_FOUND',
            },
          },
          { status: 404 }
        );
      }

      // Read file
      const fileBuffer = fs.readFileSync(absolutePath);

      // Create filename for download
      const filename = `${certificate.certificateNumber}.pdf`;

      // Return PDF file with appropriate headers
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Length': fileBuffer.length.toString(),
        },
      });
    } catch (error: any) {
      console.error('Error downloading certificate:', error);

      if (error instanceof NotFoundError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: error.message,
              code: 'NOT_FOUND',
            },
          },
          { status: 404 }
        );
      }

      if (error instanceof AppError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: error.message,
              code: error.name,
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
            code: 'INTERNAL_ERROR',
          },
        },
        { status: 500 }
      );
    }
  })(request);
}
