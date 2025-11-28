/**
 * Student Certificates API
 * GET /api/student/certificates - Get all certificates for authenticated student
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';

/**
 * GET /api/student/certificates
 * Get all certificates earned by the authenticated student
 */
export async function GET(request: NextRequest) {
  return requireRoleWithSession(['student'], async (req: NextRequest, user) => {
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

      const db = getDatabase();

      // Get all certificates for this student
      const certificates = db.prepare(`
        SELECT 
          c.id,
          c.result_id as resultId,
          e.title as examTitle,
          s.name as subjectName,
          r.grade,
          r.percentage,
          r.marks_obtained as marksObtained,
          r.total_marks as totalMarks,
          c.issue_date as issuedAt,
          c.certificate_number as certificateNumber
        FROM certifications c
        INNER JOIN results r ON c.result_id = r.id
        INNER JOIN exam_attempts ea ON r.attempt_id = ea.id
        INNER JOIN exams e ON ea.exam_id = e.id
        INNER JOIN subjects s ON e.subject_id = s.id
        WHERE ea.candidate_id = ?
        ORDER BY c.issue_date DESC
      `).all(user.candidateId) as any[];

      return NextResponse.json({
        success: true,
        data: certificates,
        count: certificates.length,
      });
    } catch (error: any) {
      console.error('Error fetching certificates:', error);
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
