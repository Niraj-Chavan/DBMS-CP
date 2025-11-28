/**
 * Exam Service
 * Handles all business logic for exam management including CRUD operations,
 * question association via junction table, automatic total marks calculation,
 * and prevention of modification for exams with attempts
 */

import { getDatabase } from '../db';
import { NotFoundError, ConflictError, DatabaseError, ValidationError } from '../utils/errors';

export interface Exam {
  id: number;
  title: string;
  subjectId: number;
  description?: string | null;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  scheduledDate?: string | null;
  status: 'draft' | 'published' | 'archived';
  createdBy?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExamWithQuestions extends Exam {
  questions: ExamQuestion[];
}

export interface ExamQuestion {
  id: number;
  examId: number;
  questionId: number;
  questionOrder: number;
  createdAt: string;
}

export interface ExamAttempt {
  id: number;
  examId: number;
  candidateId: number;
  startTime: string;
  endTime?: string | null;
  status: 'in_progress' | 'submitted' | 'expired';
  createdAt: string;
}

export interface CreateExamDto {
  title: string;
  subjectId: number;
  description?: string;
  durationMinutes: number;
  passingMarks: number;
  scheduledDate?: string;
  status?: 'draft' | 'published' | 'archived';
  createdBy?: number;
  questionIds?: number[];
}

export interface UpdateExamDto {
  title?: string;
  subjectId?: number;
  description?: string;
  durationMinutes?: number;
  passingMarks?: number;
  scheduledDate?: string;
  status?: 'draft' | 'published' | 'archived';
  questionIds?: number[];
}

export interface ExamFilters {
  subjectId?: number;
  status?: 'draft' | 'published' | 'archived';
  search?: string;
}

class ExamService {
  /**
   * Calculate total marks from selected questions
   */
  private async calculateTotalMarks(questionIds: number[]): Promise<number> {
    if (!questionIds || questionIds.length === 0) {
      return 0;
    }

    const db = getDatabase();

    try {
      const placeholders = questionIds.map(() => '?').join(',');
      const query = `SELECT SUM(marks) as total FROM questions WHERE id IN (${placeholders})`;
      const result = db.prepare(query).get(questionIds) as { total: number | null };

      return result.total || 0;
    } catch (error: any) {
      throw new DatabaseError(`Failed to calculate total marks: ${error.message}`);
    }
  }

  /**
   * Check if exam has any attempts
   */
  private async hasAttempts(examId: number): Promise<boolean> {
    const db = getDatabase();

    try {
      const result = db
        .prepare('SELECT COUNT(*) as count FROM exam_attempts WHERE exam_id = ?')
        .get(examId) as { count: number };

      return result.count > 0;
    } catch (error: any) {
      throw new DatabaseError(`Failed to check exam attempts: ${error.message}`);
    }
  }

  /**
   * Associate questions with exam via junction table
   */
  private async associateQuestions(examId: number, questionIds: number[]): Promise<void> {
    if (!questionIds || questionIds.length === 0) {
      return;
    }

    const db = getDatabase();

    try {
      // Verify all questions exist
      const placeholders = questionIds.map(() => '?').join(',');
      const existingQuestions = db
        .prepare(`SELECT id FROM questions WHERE id IN (${placeholders})`)
        .all(questionIds) as { id: number }[];

      if (existingQuestions.length !== questionIds.length) {
        throw new NotFoundError('One or more questions');
      }

      // Delete existing associations
      db.prepare('DELETE FROM exam_questions WHERE exam_id = ?').run(examId);

      // Insert new associations with order
      const insertStmt = db.prepare(
        'INSERT INTO exam_questions (exam_id, question_id, question_order) VALUES (?, ?, ?)'
      );

      questionIds.forEach((questionId, index) => {
        insertStmt.run(examId, questionId, index + 1);
      });
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError(`Failed to associate questions: ${error.message}`);
    }
  }

  /**
   * Create a new exam
   */
  async create(data: CreateExamDto): Promise<ExamWithQuestions> {
    const db = getDatabase();

    try {
      // Verify subject exists
      const subjectExists = db
        .prepare('SELECT id FROM subjects WHERE id = ?')
        .get(data.subjectId);

      if (!subjectExists) {
        throw new NotFoundError('Subject');
      }

      // Validate passing marks
      if (data.passingMarks < 0) {
        throw new ValidationError('Passing marks must be non-negative');
      }

      // Validate duration
      if (data.durationMinutes <= 0) {
        throw new ValidationError('Duration must be positive');
      }

      // Calculate total marks from questions
      const totalMarks = data.questionIds
        ? await this.calculateTotalMarks(data.questionIds)
        : 0;

      // Validate passing marks against total marks
      if (totalMarks > 0 && data.passingMarks > totalMarks) {
        throw new ValidationError('Passing marks cannot exceed total marks');
      }

      // Insert exam
      const result = db
        .prepare(
          `INSERT INTO exams (title, subject_id, description, duration_minutes, total_marks, passing_marks, scheduled_date, status, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
        )
        .run(
          data.title,
          data.subjectId,
          data.description || null,
          data.durationMinutes,
          totalMarks,
          data.passingMarks,
          data.scheduledDate || null,
          data.status || 'draft',
          data.createdBy || null
        );

      const examId = result.lastInsertRowid as number;

      // Associate questions if provided
      if (data.questionIds && data.questionIds.length > 0) {
        await this.associateQuestions(examId, data.questionIds);
      }

      // Fetch and return the created exam with questions
      const exam = await this.findById(examId);
      if (!exam) {
        throw new DatabaseError('Failed to create exam');
      }

      return exam;
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ValidationError) {
        throw error;
      }
      throw new DatabaseError(`Failed to create exam: ${error.message}`);
    }
  }

  /**
   * Find all exams with optional filtering
   */
  async findAll(filters: ExamFilters = {}): Promise<Exam[]> {
    const db = getDatabase();

    try {
      // Build WHERE clause
      const conditions: string[] = [];
      const params: any[] = [];

      if (filters.subjectId !== undefined) {
        conditions.push('subject_id = ?');
        params.push(filters.subjectId);
      }

      if (filters.status) {
        conditions.push('status = ?');
        params.push(filters.status);
      }

      if (filters.search) {
        conditions.push('(title LIKE ? OR description LIKE ?)');
        const searchPattern = `%${filters.search}%`;
        params.push(searchPattern, searchPattern);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Get exams
      const query = `
        SELECT 
          id, title, subject_id as subjectId, description, duration_minutes as durationMinutes,
          total_marks as totalMarks, passing_marks as passingMarks, scheduled_date as scheduledDate,
          status, created_by as createdBy, created_at as createdAt, updated_at as updatedAt
        FROM exams
        ${whereClause}
        ORDER BY created_at DESC
      `;

      const exams = db.prepare(query).all(params) as Exam[];

      return exams;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch exams: ${error.message}`);
    }
  }

  /**
   * Find an exam by ID with associated questions
   */
  async findById(id: number): Promise<ExamWithQuestions | null> {
    const db = getDatabase();

    try {
      const exam = db
        .prepare(
          `SELECT 
            id, title, subject_id as subjectId, description, duration_minutes as durationMinutes,
            total_marks as totalMarks, passing_marks as passingMarks, scheduled_date as scheduledDate,
            status, created_by as createdBy, created_at as createdAt, updated_at as updatedAt
           FROM exams
           WHERE id = ?`
        )
        .get(id) as Exam | undefined;

      if (!exam) {
        return null;
      }

      // Get associated questions
      const questions = db
        .prepare(
          `SELECT 
            id, exam_id as examId, question_id as questionId, question_order as questionOrder,
            created_at as createdAt
           FROM exam_questions
           WHERE exam_id = ?
           ORDER BY question_order ASC`
        )
        .all(id) as ExamQuestion[];

      return {
        ...exam,
        questions,
      };
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch exam: ${error.message}`);
    }
  }

  /**
   * Update an exam
   * Prevents modification if exam has attempts
   */
  async update(id: number, data: UpdateExamDto): Promise<ExamWithQuestions> {
    const db = getDatabase();

    try {
      // Check if exam exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Exam');
      }

      // Check if exam has attempts
      const hasExamAttempts = await this.hasAttempts(id);
      if (hasExamAttempts) {
        throw new ConflictError(
          'Cannot modify exam that has already been taken by candidates'
        );
      }

      // Verify subject exists if being updated
      if (data.subjectId !== undefined) {
        const subjectExists = db
          .prepare('SELECT id FROM subjects WHERE id = ?')
          .get(data.subjectId);

        if (!subjectExists) {
          throw new NotFoundError('Subject');
        }
      }

      // Validate passing marks if provided
      if (data.passingMarks !== undefined && data.passingMarks < 0) {
        throw new ValidationError('Passing marks must be non-negative');
      }

      // Validate duration if provided
      if (data.durationMinutes !== undefined && data.durationMinutes <= 0) {
        throw new ValidationError('Duration must be positive');
      }

      // Calculate new total marks if questions are being updated
      let totalMarks = existing.totalMarks;
      if (data.questionIds !== undefined) {
        totalMarks = await this.calculateTotalMarks(data.questionIds);
        
        // Validate passing marks against new total marks
        const passingMarks = data.passingMarks !== undefined ? data.passingMarks : existing.passingMarks;
        if (totalMarks > 0 && passingMarks > totalMarks) {
          throw new ValidationError('Passing marks cannot exceed total marks');
        }
      }

      // Build update query dynamically
      const updates: string[] = [];
      const params: any[] = [];

      if (data.title !== undefined) {
        updates.push('title = ?');
        params.push(data.title);
      }
      if (data.subjectId !== undefined) {
        updates.push('subject_id = ?');
        params.push(data.subjectId);
      }
      if (data.description !== undefined) {
        updates.push('description = ?');
        params.push(data.description);
      }
      if (data.durationMinutes !== undefined) {
        updates.push('duration_minutes = ?');
        params.push(data.durationMinutes);
      }
      if (data.passingMarks !== undefined) {
        updates.push('passing_marks = ?');
        params.push(data.passingMarks);
      }
      if (data.scheduledDate !== undefined) {
        updates.push('scheduled_date = ?');
        params.push(data.scheduledDate);
      }
      if (data.status !== undefined) {
        updates.push('status = ?');
        params.push(data.status);
      }
      if (data.questionIds !== undefined) {
        updates.push('total_marks = ?');
        params.push(totalMarks);
      }

      // Always update the updated_at timestamp
      updates.push('updated_at = CURRENT_TIMESTAMP');

      if (updates.length > 1) {
        params.push(id);

        const updateQuery = `
          UPDATE exams
          SET ${updates.join(', ')}
          WHERE id = ?
        `;

        db.prepare(updateQuery).run(params);
      }

      // Update question associations if provided
      if (data.questionIds !== undefined) {
        await this.associateQuestions(id, data.questionIds);
      }

      // Fetch and return updated exam
      const updated = await this.findById(id);
      if (!updated) {
        throw new DatabaseError('Failed to update exam');
      }

      return updated;
    } catch (error: any) {
      if (
        error instanceof NotFoundError ||
        error instanceof ConflictError ||
        error instanceof ValidationError
      ) {
        throw error;
      }
      throw new DatabaseError(`Failed to update exam: ${error.message}`);
    }
  }

  /**
   * Archive an exam
   * Changes status to 'archived' instead of deleting
   */
  async archive(id: number): Promise<ExamWithQuestions> {
    const db = getDatabase();

    try {
      // Check if exam exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Exam');
      }

      // Check if already archived
      if (existing.status === 'archived') {
        throw new ConflictError('Exam is already archived');
      }

      // Update status to archived
      db.prepare('UPDATE exams SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run('archived', id);

      // Fetch and return updated exam
      const updated = await this.findById(id);
      if (!updated) {
        throw new DatabaseError('Failed to archive exam');
      }

      return updated;
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      throw new DatabaseError(`Failed to archive exam: ${error.message}`);
    }
  }

  /**
   * Delete an exam
   * Only allows deletion if exam has no attempts
   */
  async delete(id: number): Promise<void> {
    const db = getDatabase();

    try {
      // Check if exam exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Exam');
      }

      // Check if exam has any attempts
      const hasExamAttempts = await this.hasAttempts(id);
      if (hasExamAttempts) {
        throw new ConflictError(
          'Cannot delete exam with existing attempts. Consider archiving instead.'
        );
      }

      // Delete exam (cascade will handle exam_questions)
      db.prepare('DELETE FROM exams WHERE id = ?').run(id);
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      throw new DatabaseError(`Failed to delete exam: ${error.message}`);
    }
  }

  /**
   * Start an exam attempt for a candidate
   */
  async startAttempt(examId: number, candidateId: number): Promise<ExamAttempt> {
    const db = getDatabase();

    try {
      // Verify exam exists and is published
      const exam = await this.findById(examId);
      if (!exam) {
        throw new NotFoundError('Exam');
      }

      if (exam.status !== 'published') {
        throw new ValidationError('Exam is not available for taking');
      }

      // Verify candidate exists
      const candidateExists = db
        .prepare('SELECT id FROM candidates WHERE id = ?')
        .get(candidateId);

      if (!candidateExists) {
        throw new NotFoundError('Candidate');
      }

      // Check if candidate already has an in-progress attempt
      const existingAttempt = db
        .prepare(
          `SELECT id FROM exam_attempts 
           WHERE exam_id = ? AND candidate_id = ? AND status = 'in_progress'`
        )
        .get(examId, candidateId) as { id: number } | undefined;

      if (existingAttempt) {
        throw new ConflictError('Candidate already has an in-progress attempt for this exam');
      }

      // Create exam attempt
      const result = db
        .prepare(
          `INSERT INTO exam_attempts (exam_id, candidate_id, start_time, status, created_at)
           VALUES (?, ?, CURRENT_TIMESTAMP, 'in_progress', CURRENT_TIMESTAMP)`
        )
        .run(examId, candidateId);

      // Fetch and return the created attempt
      const attempt = db
        .prepare(
          `SELECT 
            id, exam_id as examId, candidate_id as candidateId, start_time as startTime,
            end_time as endTime, status, created_at as createdAt
           FROM exam_attempts
           WHERE id = ?`
        )
        .get(result.lastInsertRowid) as ExamAttempt;

      return attempt;
    } catch (error: any) {
      if (
        error instanceof NotFoundError ||
        error instanceof ConflictError ||
        error instanceof ValidationError
      ) {
        throw error;
      }
      throw new DatabaseError(`Failed to start exam attempt: ${error.message}`);
    }
  }

  /**
   * Get exam questions without revealing correct answers
   */
  async getExamQuestions(examId: number): Promise<any[]> {
    const db = getDatabase();

    try {
      // Verify exam exists
      const exam = await this.findById(examId);
      if (!exam) {
        throw new NotFoundError('Exam');
      }

      // Get questions with details but without correct answers
      const questions = db
        .prepare(
          `SELECT 
            q.id, q.question_text as questionText, q.question_type as questionType,
            q.options, q.difficulty, q.marks, eq.question_order as questionOrder
           FROM exam_questions eq
           JOIN questions q ON eq.question_id = q.id
           WHERE eq.exam_id = ?
           ORDER BY eq.question_order ASC`
        )
        .all(examId) as any[];

      // Parse JSON options
      return questions.map((q) => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : null,
      }));
    } catch (error: any) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError(`Failed to fetch exam questions: ${error.message}`);
    }
  }

  /**
   * Get exam statistics
   */
  async getStats(): Promise<{
    totalExams: number;
    examsByStatus: { status: string; count: number }[];
    examsBySubject: { subjectId: number; subjectName: string; count: number }[];
  }> {
    const db = getDatabase();

    try {
      // Get total count
      const totalResult = db
        .prepare('SELECT COUNT(*) as count FROM exams')
        .get() as { count: number };

      // Get count by status
      const byStatus = db
        .prepare(
          `SELECT status, COUNT(*) as count
           FROM exams
           GROUP BY status
           ORDER BY status`
        )
        .all() as { status: string; count: number }[];

      // Get count by subject
      const bySubject = db
        .prepare(
          `SELECT 
            s.id as subjectId,
            s.name as subjectName,
            COUNT(e.id) as count
           FROM subjects s
           LEFT JOIN exams e ON s.id = e.subject_id
           GROUP BY s.id, s.name
           ORDER BY s.name`
        )
        .all() as { subjectId: number; subjectName: string; count: number }[];

      return {
        totalExams: totalResult.count,
        examsByStatus: byStatus,
        examsBySubject: bySubject,
      };
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch statistics: ${error.message}`);
    }
  }
}

// Export singleton instance
export const examService = new ExamService();
