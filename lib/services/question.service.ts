/**
 * Question Service
 * Handles all business logic for question bank management including CRUD operations,
 * filtering by subject and difficulty, and validation of question structure
 */

import { getDatabase } from '../db';
import {
  CreateQuestionDto,
  UpdateQuestionDto,
  QuestionFilters,
  Pagination,
} from '../utils/validation';
import { NotFoundError, ConflictError, DatabaseError, ValidationError } from '../utils/errors';

export interface Question {
  id: number;
  subjectId: number;
  questionText: string;
  questionType: 'mcq' | 'true_false' | 'short_answer';
  options?: string[] | null;
  correctAnswer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  explanation?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

class QuestionService {
  /**
   * Validate question structure based on type
   */
  private validateQuestionStructure(data: CreateQuestionDto | UpdateQuestionDto): void {
    // For MCQ questions, options must be provided and have at least 2 choices
    if (data.questionType === 'mcq') {
      if (!data.options || !Array.isArray(data.options) || data.options.length < 2) {
        throw new ValidationError('MCQ questions must have at least 2 options');
      }

      // Verify correct answer is one of the options
      if (data.correctAnswer && !data.options.includes(data.correctAnswer)) {
        throw new ValidationError('Correct answer must be one of the provided options');
      }
    }

    // For true/false questions, correct answer must be 'true' or 'false'
    if (data.questionType === 'true_false') {
      if (data.correctAnswer && !['true', 'false', 'True', 'False'].includes(data.correctAnswer)) {
        throw new ValidationError('True/False questions must have correct answer as "true" or "false"');
      }
    }

    // Marks must be positive
    if (data.marks !== undefined && data.marks <= 0) {
      throw new ValidationError('Marks must be a positive number');
    }
  }

  /**
   * Create a new question
   */
  async create(data: CreateQuestionDto): Promise<Question> {
    const db = getDatabase();

    try {
      // Validate question structure
      this.validateQuestionStructure(data);

      // Verify subject exists
      const subjectExists = db
        .prepare('SELECT id FROM subjects WHERE id = ?')
        .get(data.subjectId);

      if (!subjectExists) {
        throw new NotFoundError('Subject');
      }

      // Serialize options to JSON if provided
      const optionsJson = data.options ? JSON.stringify(data.options) : null;

      // Insert question
      const result = db
        .prepare(
          `INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks, explanation, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
        )
        .run(
          data.subjectId,
          data.questionText,
          data.questionType,
          optionsJson,
          data.correctAnswer,
          data.difficulty,
          data.marks || 1,
          data.explanation || null
        );

      // Fetch and return the created question
      const question = await this.findById(result.lastInsertRowid as number);
      if (!question) {
        throw new DatabaseError('Failed to create question');
      }

      return question;
    } catch (error: any) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new DatabaseError('Failed to create question due to constraint violation');
      }
      throw new DatabaseError(`Failed to create question: ${error.message}`);
    }
  }

  /**
   * Find all questions with optional filtering and pagination
   */
  async findAll(
    filters: QuestionFilters = {},
    pagination: Pagination = { page: 1, limit: 10 }
  ): Promise<PaginatedResult<Question>> {
    const db = getDatabase();

    try {
      // Build WHERE clause
      const conditions: string[] = [];
      const params: any[] = [];

      if (filters.subjectId !== undefined) {
        conditions.push('subject_id = ?');
        params.push(filters.subjectId);
      }

      if (filters.difficulty) {
        conditions.push('difficulty = ?');
        params.push(filters.difficulty);
      }

      if (filters.questionType) {
        conditions.push('question_type = ?');
        params.push(filters.questionType);
      }

      if (filters.search) {
        conditions.push('(question_text LIKE ? OR explanation LIKE ?)');
        const searchPattern = `%${filters.search}%`;
        params.push(searchPattern, searchPattern);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Get total count
      const countQuery = `SELECT COUNT(*) as count FROM questions ${whereClause}`;
      const countResult = db.prepare(countQuery).get(params) as { count: number };
      const total = countResult.count;

      // Calculate pagination
      const offset = (pagination.page - 1) * pagination.limit;
      const totalPages = Math.ceil(total / pagination.limit);

      // Get paginated results
      const dataQuery = `
        SELECT 
          id, subject_id as subjectId, question_text as questionText,
          question_type as questionType, options, correct_answer as correctAnswer,
          difficulty, marks, explanation, created_at as createdAt, updated_at as updatedAt
        FROM questions
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;
      const dataParams = [...params, pagination.limit, offset];
      const rawQuestions = db.prepare(dataQuery).all(dataParams) as any[];

      // Parse JSON options
      const questions: Question[] = rawQuestions.map((q) => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : null,
      }));

      return {
        data: questions,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages,
        },
      };
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch questions: ${error.message}`);
    }
  }

  /**
   * Find a question by ID
   */
  async findById(id: number): Promise<Question | null> {
    const db = getDatabase();

    try {
      const question = db
        .prepare(
          `SELECT 
            id, subject_id as subjectId, question_text as questionText,
            question_type as questionType, options, correct_answer as correctAnswer,
            difficulty, marks, explanation, created_at as createdAt, updated_at as updatedAt
           FROM questions
           WHERE id = ?`
        )
        .get(id) as any;

      if (!question) {
        return null;
      }

      // Parse JSON options
      return {
        ...question,
        options: question.options ? JSON.parse(question.options) : null,
      };
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch question: ${error.message}`);
    }
  }

  /**
   * Find questions by subject ID
   */
  async findBySubject(subjectId: number): Promise<Question[]> {
    const db = getDatabase();

    try {
      const rawQuestions = db
        .prepare(
          `SELECT 
            id, subject_id as subjectId, question_text as questionText,
            question_type as questionType, options, correct_answer as correctAnswer,
            difficulty, marks, explanation, created_at as createdAt, updated_at as updatedAt
           FROM questions
           WHERE subject_id = ?
           ORDER BY created_at DESC`
        )
        .all(subjectId) as any[];

      // Parse JSON options
      return rawQuestions.map((q) => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : null,
      }));
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch questions: ${error.message}`);
    }
  }

  /**
   * Update a question
   */
  async update(id: number, data: UpdateQuestionDto): Promise<Question> {
    const db = getDatabase();

    try {
      // Check if question exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Question');
      }

      // Validate question structure if relevant fields are being updated
      if (data.questionType || data.options || data.correctAnswer || data.marks !== undefined) {
        // Merge with existing data for validation
        const validationData = {
          questionType: data.questionType || existing.questionType,
          options: data.options !== undefined ? data.options : existing.options,
          correctAnswer: data.correctAnswer || existing.correctAnswer,
          marks: data.marks !== undefined ? data.marks : existing.marks,
        };
        this.validateQuestionStructure(validationData);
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

      // Build update query dynamically
      const updates: string[] = [];
      const params: any[] = [];

      if (data.subjectId !== undefined) {
        updates.push('subject_id = ?');
        params.push(data.subjectId);
      }
      if (data.questionText !== undefined) {
        updates.push('question_text = ?');
        params.push(data.questionText);
      }
      if (data.questionType !== undefined) {
        updates.push('question_type = ?');
        params.push(data.questionType);
      }
      if (data.options !== undefined) {
        updates.push('options = ?');
        params.push(data.options ? JSON.stringify(data.options) : null);
      }
      if (data.correctAnswer !== undefined) {
        updates.push('correct_answer = ?');
        params.push(data.correctAnswer);
      }
      if (data.difficulty !== undefined) {
        updates.push('difficulty = ?');
        params.push(data.difficulty);
      }
      if (data.marks !== undefined) {
        updates.push('marks = ?');
        params.push(data.marks);
      }
      if (data.explanation !== undefined) {
        updates.push('explanation = ?');
        params.push(data.explanation);
      }

      // Always update the updated_at timestamp
      updates.push('updated_at = CURRENT_TIMESTAMP');

      if (updates.length === 1) {
        // Only updated_at would be updated, return existing
        return existing;
      }

      params.push(id);

      const updateQuery = `
        UPDATE questions
        SET ${updates.join(', ')}
        WHERE id = ?
      `;

      db.prepare(updateQuery).run(params);

      // Fetch and return updated question
      const updated = await this.findById(id);
      if (!updated) {
        throw new DatabaseError('Failed to update question');
      }

      return updated;
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ValidationError) {
        throw error;
      }
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new DatabaseError('Failed to update question due to constraint violation');
      }
      throw new DatabaseError(`Failed to update question: ${error.message}`);
    }
  }

  /**
   * Delete a question
   */
  async delete(id: number): Promise<void> {
    const db = getDatabase();

    try {
      // Check if question exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Question');
      }

      // Check if question is used in any exams
      const usedInExams = db
        .prepare('SELECT COUNT(*) as count FROM exam_questions WHERE question_id = ?')
        .get(id) as { count: number };

      if (usedInExams.count > 0) {
        throw new ConflictError(
          'Cannot delete question that is used in exams. Remove it from exams first.'
        );
      }

      // Delete question
      db.prepare('DELETE FROM questions WHERE id = ?').run(id);
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      throw new DatabaseError(`Failed to delete question: ${error.message}`);
    }
  }

  /**
   * Get question statistics by subject
   */
  async getStatsBySubject(): Promise<{ subjectId: number; subjectName: string; count: number }[]> {
    const db = getDatabase();

    try {
      const stats = db
        .prepare(
          `SELECT 
            s.id as subjectId,
            s.name as subjectName,
            COUNT(q.id) as count
           FROM subjects s
           LEFT JOIN questions q ON s.id = q.subject_id
           GROUP BY s.id, s.name
           ORDER BY s.name`
        )
        .all() as { subjectId: number; subjectName: string; count: number }[];

      return stats;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch statistics: ${error.message}`);
    }
  }

  /**
   * Get question statistics by difficulty
   */
  async getStatsByDifficulty(): Promise<{ difficulty: string; count: number }[]> {
    const db = getDatabase();

    try {
      const stats = db
        .prepare(
          `SELECT difficulty, COUNT(*) as count
           FROM questions
           GROUP BY difficulty
           ORDER BY 
             CASE difficulty
               WHEN 'easy' THEN 1
               WHEN 'medium' THEN 2
               WHEN 'hard' THEN 3
             END`
        )
        .all() as { difficulty: string; count: number }[];

      return stats;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch statistics: ${error.message}`);
    }
  }
}

// Export singleton instance
export const questionService = new QuestionService();
