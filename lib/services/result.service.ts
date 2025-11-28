/**
 * Result Service
 * Handles exam result evaluation, calculation, and retrieval
 * Automatically evaluates submissions by comparing answers with correct answers
 */

import { getDatabase } from '../db';
import { NotFoundError, DatabaseError, ConflictError } from '../utils/errors';
import type { ResultFilters } from '../utils/validation';

export interface Result {
  id: number;
  attemptId: number;
  candidateId: number;
  examId: number;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  status: 'pass' | 'fail';
  grade?: string | null;
  evaluatedAt: string;
}

export interface ResultWithDetails extends Result {
  candidateName: string;
  candidateEmail: string;
  enrollmentNumber: string;
  examTitle: string;
  subjectName: string;
  passingMarks: number;
}

class ResultService {
  /**
   * Calculate grade based on percentage
   */
  private calculateGrade(percentage: number): string {
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B+';
    if (percentage >= 60) return 'B';
    if (percentage >= 50) return 'C';
    if (percentage >= 40) return 'D';
    return 'F';
  }

  /**
   * Evaluate exam submission and create result
   * Compares submitted answers with correct answers, calculates score and percentage,
   * determines pass/fail status, and stores result in database
   */
  async evaluateSubmission(attemptId: number): Promise<Result> {
    const db = getDatabase();

    try {
      // Get exam attempt details
      const attempt = db
        .prepare(
          `SELECT 
            ea.id, ea.exam_id as examId, ea.candidate_id as candidateId, ea.status,
            e.total_marks as totalMarks, e.passing_marks as passingMarks
           FROM exam_attempts ea
           JOIN exams e ON ea.exam_id = e.id
           WHERE ea.id = ?`
        )
        .get(attemptId) as any;

      if (!attempt) {
        throw new NotFoundError('Exam attempt');
      }

      // Check if attempt is submitted
      if (attempt.status !== 'submitted') {
        throw new ConflictError('Exam attempt must be submitted before evaluation');
      }

      // Check if result already exists
      const existingResult = db
        .prepare('SELECT id FROM results WHERE attempt_id = ?')
        .get(attemptId);

      if (existingResult) {
        throw new ConflictError('Result already exists for this attempt');
      }

      // Calculate total marks obtained from answers
      const marksResult = db
        .prepare(
          `SELECT COALESCE(SUM(marks_obtained), 0) as marksObtained
           FROM answers
           WHERE attempt_id = ?`
        )
        .get(attemptId) as { marksObtained: number };

      const marksObtained = marksResult.marksObtained;
      const totalMarks = attempt.totalMarks;

      // Calculate percentage
      const percentage = totalMarks > 0 ? (marksObtained / totalMarks) * 100 : 0;

      // Determine pass/fail status
      const status: 'pass' | 'fail' = marksObtained >= attempt.passingMarks ? 'pass' : 'fail';

      // Calculate grade
      const grade = this.calculateGrade(percentage);

      // Insert result record
      const result = db
        .prepare(
          `INSERT INTO results (attempt_id, candidate_id, exam_id, total_marks, marks_obtained, percentage, status, grade, evaluated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
        )
        .run(
          attemptId,
          attempt.candidateId,
          attempt.examId,
          totalMarks,
          marksObtained,
          percentage,
          status,
          grade
        );

      // Fetch and return the created result
      const createdResult = db
        .prepare(
          `SELECT 
            id, attempt_id as attemptId, candidate_id as candidateId, exam_id as examId,
            total_marks as totalMarks, marks_obtained as marksObtained, percentage,
            status, grade, evaluated_at as evaluatedAt
           FROM results
           WHERE id = ?`
        )
        .get(result.lastInsertRowid) as Result;

      return createdResult;
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      throw new DatabaseError(`Failed to evaluate submission: ${error.message}`);
    }
  }

  /**
   * Find results by candidate ID
   */
  async findByCandidate(candidateId: number): Promise<ResultWithDetails[]> {
    const db = getDatabase();

    try {
      const results = db
        .prepare(
          `SELECT 
            r.id, r.attempt_id as attemptId, r.candidate_id as candidateId, r.exam_id as examId,
            r.total_marks as totalMarks, r.marks_obtained as marksObtained, r.percentage,
            r.status, r.grade, r.evaluated_at as evaluatedAt,
            c.name as candidateName, c.email as candidateEmail, c.enrollment_number as enrollmentNumber,
            e.title as examTitle, e.passing_marks as passingMarks,
            s.name as subjectName
           FROM results r
           JOIN candidates c ON r.candidate_id = c.id
           JOIN exams e ON r.exam_id = e.id
           JOIN subjects s ON e.subject_id = s.id
           WHERE r.candidate_id = ?
           ORDER BY r.evaluated_at DESC`
        )
        .all(candidateId) as ResultWithDetails[];

      return results;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch results by candidate: ${error.message}`);
    }
  }

  /**
   * Find results by exam ID
   */
  async findByExam(examId: number): Promise<ResultWithDetails[]> {
    const db = getDatabase();

    try {
      const results = db
        .prepare(
          `SELECT 
            r.id, r.attempt_id as attemptId, r.candidate_id as candidateId, r.exam_id as examId,
            r.total_marks as totalMarks, r.marks_obtained as marksObtained, r.percentage,
            r.status, r.grade, r.evaluated_at as evaluatedAt,
            c.name as candidateName, c.email as candidateEmail, c.enrollment_number as enrollmentNumber,
            e.title as examTitle, e.passing_marks as passingMarks,
            s.name as subjectName
           FROM results r
           JOIN candidates c ON r.candidate_id = c.id
           JOIN exams e ON r.exam_id = e.id
           JOIN subjects s ON e.subject_id = s.id
           WHERE r.exam_id = ?
           ORDER BY r.evaluated_at DESC`
        )
        .all(examId) as ResultWithDetails[];

      return results;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch results by exam: ${error.message}`);
    }
  }

  /**
   * Find a specific result by ID
   */
  async findById(id: number): Promise<ResultWithDetails | null> {
    const db = getDatabase();

    try {
      const result = db
        .prepare(
          `SELECT 
            r.id, r.attempt_id as attemptId, r.candidate_id as candidateId, r.exam_id as examId,
            r.total_marks as totalMarks, r.marks_obtained as marksObtained, r.percentage,
            r.status, r.grade, r.evaluated_at as evaluatedAt,
            c.name as candidateName, c.email as candidateEmail, c.enrollment_number as enrollmentNumber,
            e.title as examTitle, e.passing_marks as passingMarks,
            s.name as subjectName
           FROM results r
           JOIN candidates c ON r.candidate_id = c.id
           JOIN exams e ON r.exam_id = e.id
           JOIN subjects s ON e.subject_id = s.id
           WHERE r.id = ?`
        )
        .get(id) as ResultWithDetails | undefined;

      return result || null;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch result: ${error.message}`);
    }
  }

  /**
   * Find all results with optional filtering
   */
  async findAll(filters: ResultFilters = {}): Promise<ResultWithDetails[]> {
    const db = getDatabase();

    try {
      // Build WHERE clause
      const conditions: string[] = [];
      const params: any[] = [];

      if (filters.candidateId !== undefined) {
        conditions.push('r.candidate_id = ?');
        params.push(filters.candidateId);
      }

      if (filters.examId !== undefined) {
        conditions.push('r.exam_id = ?');
        params.push(filters.examId);
      }

      if (filters.status) {
        conditions.push('r.status = ?');
        params.push(filters.status);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Get results
      const query = `
        SELECT 
          r.id, r.attempt_id as attemptId, r.candidate_id as candidateId, r.exam_id as examId,
          r.total_marks as totalMarks, r.marks_obtained as marksObtained, r.percentage,
          r.status, r.grade, r.evaluated_at as evaluatedAt,
          c.name as candidateName, c.email as candidateEmail, c.enrollment_number as enrollmentNumber,
          e.title as examTitle, e.passing_marks as passingMarks,
          s.name as subjectName
        FROM results r
        JOIN candidates c ON r.candidate_id = c.id
        JOIN exams e ON r.exam_id = e.id
        JOIN subjects s ON e.subject_id = s.id
        ${whereClause}
        ORDER BY r.evaluated_at DESC
      `;

      const results = db.prepare(query).all(params) as ResultWithDetails[];

      return results;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch results: ${error.message}`);
    }
  }

  /**
   * Get result statistics
   */
  async getStats(): Promise<{
    totalResults: number;
    passCount: number;
    failCount: number;
    averagePercentage: number;
    gradeDistribution: { grade: string; count: number }[];
  }> {
    const db = getDatabase();

    try {
      // Get total count and pass/fail counts
      const summary = db
        .prepare(
          `SELECT 
            COUNT(*) as totalResults,
            SUM(CASE WHEN status = 'pass' THEN 1 ELSE 0 END) as passCount,
            SUM(CASE WHEN status = 'fail' THEN 1 ELSE 0 END) as failCount,
            AVG(percentage) as averagePercentage
           FROM results`
        )
        .get() as {
          totalResults: number;
          passCount: number;
          failCount: number;
          averagePercentage: number;
        };

      // Get grade distribution
      const gradeDistribution = db
        .prepare(
          `SELECT grade, COUNT(*) as count
           FROM results
           WHERE grade IS NOT NULL
           GROUP BY grade
           ORDER BY grade`
        )
        .all() as { grade: string; count: number }[];

      return {
        totalResults: summary.totalResults,
        passCount: summary.passCount,
        failCount: summary.failCount,
        averagePercentage: summary.averagePercentage || 0,
        gradeDistribution,
      };
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch statistics: ${error.message}`);
    }
  }
}

// Export singleton instance
export const resultService = new ResultService();
