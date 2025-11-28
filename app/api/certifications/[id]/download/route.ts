/**
 * Certificate Download API
 * GET /api/certifications/[id]/download - Download certificate PDF
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCertificationById } from '@/lib/services/certification.service';
import { NotFoundError } from '@/lib/utils/errors';
import fs from 'fs';
import path from 'path';

/**
 * GET /api/certifications/[id]/download
 * Download certificate PDF file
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

    // Get certification record
    const certification = getCertificationById(id);

    if (!certification) {
      throw new NotFoundError('Certification');
    }

    // Get absolute file path
    const absolutePath = path.join(process.cwd(), certification.file_path);

    // Check if file exists
    if (!fs.existsSync(absolutePath)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Certificate file not found',
          },
        },
        { status: 404 }
      );
    }

    // Read file
    const fileBuffer = fs.readFileSync(absolutePath);

    // Return PDF file
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${certification.certificate_number}.pdf"`,
        'Content-Length': fileBuffer.length.toString(),
      },
    });
  } catch (error: any) {
    const params = await context.params;
    console.error(`GET /api/certifications/${params.id}/download error:`, error);

    if (error instanceof NotFoundError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
          },
        },
        { status: 404 }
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
