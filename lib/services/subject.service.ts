/**
 * Subject Service
 * Handles all business logic for subject management including CRUD operations
 * and validation to prevent deletion of subjects with dependencies
 */

import { getDatabase } from '../db';
import { NotFoundError, ConflictError, DatabaseError } from '../utils/errors';

export interface Subject {
  id: number;
  code: string;
  name: string;
  credits: number;
  department: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubjectDto {
  code: string;
  name: string;
  credits: number;
  department: string;
  description?: string;
}

export interface UpdateSubjectDto {
  code?: string;
  name?: string;
  credits?: number;
  department?: string;
  description?: string;
}

class SubjectService {
  /**
   * Create a new subject
   */
  async create(data: CreateSubjectDto): Promise<Subject> {
    const db = getDatabase();

    try {
      // Check if subject code already exists
      const existingCode = db
        .prepare('SELECT id FROM subjects WHERE code = ?')
        .get(data.code);

      if (existingCode) {
        throw new ConflictError('Subject code already exists');
      }

      // Insert subject
      const result = db
        .prepare(
          `INSERT INTO subjects (code, name, credits, department, description, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
        )
        .run(
          data.code,
          data.name,
          data.credits,
          data.department,
          data.description || null
        );

      // Fetch and return the created subject
      const subject = await this.findById(result.lastInsertRowid as number);
      if (!subject) {
        throw new DatabaseError('Failed to create subject');
      }

      return subject;
    } catch (error: any) {
      if (error instanceof ConflictError) {
        throw error;
      }
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new ConflictError('Subject with this code already exists');
      }
      throw new DatabaseError(`Failed to create subject: ${error.message}`);
    }
  }

  /**
   * Find all subjects sorted by subject code
   */
  async findAll(): Promise<Subject[]> {
    const db = getDatabase();

    try {
      const subjects = db
        .prepare(
          `SELECT 
            id, code, name, credits, department, description,
            created_at as createdAt, updated_at as updatedAt
           FROM subjects
           ORDER BY code ASC`
        )
        .all() as Subject[];

      return subjects;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch subjects: ${error.message}`);
    }
  }

  /**
   * Find a subject by ID
   */
  async findById(id: number): Promise<Subject | null> {
    const db = getDatabase();

    try {
      const subject = db
        .prepare(
          `SELECT 
            id, code, name, credits, department, description,
            created_at as createdAt, updated_at as updatedAt
           FROM subjects
           WHERE id = ?`
        )
        .get(id) as Subject | undefined;

      return subject || null;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch subject: ${error.message}`);
    }
  }

  /**
   * Find a subject by code
   */
  async findByCode(code: string): Promise<Subject | null> {
    const db = getDatabase();

    try {
      const subject = db
        .prepare(
          `SELECT 
            id, code, name, credits, department, description,
            created_at as createdAt, updated_at as updatedAt
           FROM subjects
           WHERE code = ?`
        )
        .get(code) as Subject | undefined;

      return subject || null;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch subject: ${error.message}`);
    }
  }

  /**
   * Update a subject
   */
  async update(id: number, data: UpdateSubjectDto): Promise<Subject> {
    const db = getDatabase();

    try {
      // Check if subject exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Subject');
      }

      // Check for code conflicts if code is being updated
      if (data.code && data.code !== existing.code) {
        const codeExists = db
          .prepare('SELECT id FROM subjects WHERE code = ? AND id != ?')
          .get(data.code, id);

        if (codeExists) {
          throw new ConflictError('Subject code already exists');
        }
      }

      // Build update query dynamically
      const updates: string[] = [];
      const params: any[] = [];

      if (data.code !== undefined) {
        updates.push('code = ?');
        params.push(data.code);
      }
      if (data.name !== undefined) {
        updates.push('name = ?');
        params.push(data.name);
      }
      if (data.credits !== undefined) {
        updates.push('credits = ?');
        params.push(data.credits);
      }
      if (data.department !== undefined) {
        updates.push('department = ?');
        params.push(data.department);
      }
      if (data.description !== undefined) {
        updates.push('description = ?');
        params.push(data.description);
      }

      // Always update the updated_at timestamp
      updates.push('updated_at = CURRENT_TIMESTAMP');

      if (updates.length === 1) {
        // Only updated_at would be updated, return existing
        return existing;
      }

      params.push(id);

      const updateQuery = `
        UPDATE subjects
        SET ${updates.join(', ')}
        WHERE id = ?
      `;

      db.prepare(updateQuery).run(params);

      // Fetch and return updated subject
      const updated = await this.findById(id);
      if (!updated) {
        throw new DatabaseError('Failed to update subject');
      }

      return updated;
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new ConflictError('Subject with this code already exists');
      }
      throw new DatabaseError(`Failed to update subject: ${error.message}`);
    }
  }

  /**
   * Delete a subject
   * Prevents deletion if subject has associated questions or exams
   */
  async delete(id: number): Promise<void> {
    const db = getDatabase();

    try {
      // Check if subject exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Subject');
      }

      // Check if subject has any associated questions
      const hasQuestions = db
        .prepare('SELECT COUNT(*) as count FROM questions WHERE subject_id = ?')
        .get(id) as { count: number };

      if (hasQuestions.count > 0) {
        throw new ConflictError(
          'Cannot delete subject with existing questions. Please delete or reassign the questions first.'
        );
      }

      // Check if subject has any associated exams
      const hasExams = db
        .prepare('SELECT COUNT(*) as count FROM exams WHERE subject_id = ?')
        .get(id) as { count: number };

      if (hasExams.count > 0) {
        throw new ConflictError(
          'Cannot delete subject with existing exams. Please delete or reassign the exams first.'
        );
      }

      // Delete subject
      db.prepare('DELETE FROM subjects WHERE id = ?').run(id);
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      throw new DatabaseError(`Failed to delete subject: ${error.message}`);
    }
  }

  /**
   * Get subject statistics
   */
  async getStats(): Promise<{
    totalSubjects: number;
    subjectsByDepartment: { department: string; count: number }[];
  }> {
    const db = getDatabase();

    try {
      // Get total count
      const totalResult = db
        .prepare('SELECT COUNT(*) as count FROM subjects')
        .get() as { count: number };

      // Get count by department
      const byDepartment = db
        .prepare(
          `SELECT department, COUNT(*) as count
           FROM subjects
           GROUP BY department
           ORDER BY department`
        )
        .all() as { department: string; count: number }[];

      return {
        totalSubjects: totalResult.count,
        subjectsByDepartment: byDepartment,
      };
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch statistics: ${error.message}`);
    }
  }
}

// Export singleton instance
export const subjectService = new SubjectService();
