/**
 * Admin Export Results API
 * GET /api/admin/export/results - Export all results to CSV
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { getDatabase } from '@/lib/db';

/**
 * GET /api/admin/export/results
 * Export all results to CSV format
 */
export async function GET(request: NextRequest) {
  return requireRoleWithSession(['admin', 'faculty'], async (req: NextRequest, user) => {
    try {
      const db = getDatabase();

      // Get all results with detailed information
      const results = db.prepare(`
        SELECT 
          r.id,
          c.name as candidateName,
          c.enrollment_number as enrollmentNumber,
          c.email as candidateEmail,
          c.department,
          e.title as examTitle,
          s.name as subjectName,
          s.code as subjectCode,
          r.marks_obtained as marksObtained,
          r.total_marks as totalMarks,
          r.percentage,
          r.grade,
          r.status,
          r.evaluated_at as evaluatedAt,
          cert.certificate_number as certificateNumber
        FROM results r
        INNER JOIN exam_attempts ea ON r.attempt_id = ea.id
        INNER JOIN candidates c ON ea.candidate_id = c.id
        INNER JOIN exams e ON ea.exam_id = e.id
        INNER JOIN subjects s ON e.subject_id = s.id
        LEFT JOIN certifications cert ON r.id = cert.result_id
        ORDER BY r.evaluated_at DESC
      `).all() as any[];

      // Convert to CSV
      const headers = [
        'ID',
        'Student Name',
        'Enrollment Number',
        'Email',
        'Department',
        'Exam Title',
        'Subject',
        'Subject Code',
        'Marks Obtained',
        'Total Marks',
        'Percentage',
        'Grade',
        'Status',
        'Evaluated At',
        'Certificate Number',
      ];

      const csvRows = [headers.join(',')];

      results.forEach((result) => {
        const row = [
          result.id,
          `"${result.candidateName}"`,
          result.enrollmentNumber,
          result.candidateEmail,
          result.department,
          `"${result.examTitle}"`,
          `"${result.subjectName}"`,
          result.subjectCode,
          result.marksObtained,
          result.totalMarks,
          result.percentage.toFixed(2),
          result.grade,
          result.status,
          result.evaluatedAt,
          result.certificateNumber || 'N/A',
        ];
        csvRows.push(row.join(','));
      });

      const csv = csvRows.join('\n');

      // Return CSV file
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="exam-results-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      });
    } catch (error: any) {
      console.error('Error exporting results:', error);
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
