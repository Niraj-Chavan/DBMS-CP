/**
 * Results API
 * GET /api/results - Get results with optional filtering
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { AppError, DatabaseError } from '@/lib/utils/errors';

/**
 * GET /api/results
 * Get results with optional filtering by candidate or exam
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const candidateId = searchParams.get('candidateId');
    const examId = searchParams.get('examId');
    const limit = parseInt(searchParams.get('limit') || '50');

    const db = getDatabase();

    // Build query
    let query = `
      SELECT 
        r.id,
        r.attempt_id as attemptId,
        r.candidate_id as candidateId,
        c.name as candidateName,
        c.enrollment_number as enrollmentNumber,
        r.exam_id as examId,
        e.title as examTitle,
        s.name as subjectName,
        r.total_marks as totalMarks,
        r.marks_obtained as marksObtained,
        r.percentage,
        r.status,
        r.grade,
        r.evaluated_at as evaluatedAt,
        cert.id as certificateId,
        cert.certificate_number as certificateNumber
      FROM results r
      JOIN candidates c ON r.candidate_id = c.id
      JOIN exams e ON r.exam_id = e.id
      JOIN subjects s ON e.subject_id = s.id
      LEFT JOIN certifications cert ON r.id = cert.result_id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (candidateId) {
      query += ' AND r.candidate_id = ?';
      params.push(parseInt(candidateId));
    }

    if (examId) {
      query += ' AND r.exam_id = ?';
      params.push(parseInt(examId));
    }

    query += ' ORDER BY r.evaluated_at DESC LIMIT ?';
    params.push(limit);

    const results = db.prepare(query).all(...params);

    return NextResponse.json({
      success: true,
      data: results,
    });
  } catch (error: any) {
    console.error('GET /api/results error:', error);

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
