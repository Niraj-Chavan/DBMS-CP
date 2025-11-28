/**
 * Candidate Service
 * Handles all business logic for candidate management including CRUD operations,
 * pagination, filtering, and VIT Pune enrollment number validation
 */

import { getDatabase } from '../db';
import {
  CreateCandidateDto,
  UpdateCandidateDto,
  CandidateFilters,
  Pagination,
} from '../utils/validation';
import { NotFoundError, ConflictError, DatabaseError } from '../utils/errors';

export interface Candidate {
  id: number;
  userId?: number | null;
  name: string;
  email: string;
  enrollmentNumber: string;
  department: string;
  semester: number;
  phone?: string | null;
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

class CandidateService {
  /**
   * Create a new candidate
   * Also creates a user account for the candidate with default password
   */
  async create(data: CreateCandidateDto): Promise<Candidate> {
    const db = getDatabase();
    const bcrypt = require('bcrypt');

    try {
      // Check if email already exists in candidates
      const existingEmail = db
        .prepare('SELECT id FROM candidates WHERE email = ?')
        .get(data.email);

      if (existingEmail) {
        throw new ConflictError('Email already exists');
      }

      // Check if enrollment number already exists
      const existingEnrollment = db
        .prepare('SELECT id FROM candidates WHERE enrollment_number = ?')
        .get(data.enrollmentNumber);

      if (existingEnrollment) {
        throw new ConflictError('Enrollment number already exists');
      }

      // Check if user with this email already exists
      const existingUser = db
        .prepare('SELECT id FROM users WHERE email = ?')
        .get(data.email);

      let userId = data.userId;

      // Create user account if it doesn't exist
      if (!existingUser && !userId) {
        // Hash default password (student123)
        const passwordHash = await bcrypt.hash('student123', 10);
        
        const userResult = db
          .prepare(
            `INSERT INTO users (email, password_hash, role, created_at)
             VALUES (?, ?, 'student', CURRENT_TIMESTAMP)`
          )
          .run(data.email, passwordHash);

        userId = userResult.lastInsertRowid as number;
      } else if (existingUser) {
        userId = (existingUser as any).id;
      }

      // Insert candidate
      const result = db
        .prepare(
          `INSERT INTO candidates (user_id, name, email, enrollment_number, department, semester, phone, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
        )
        .run(
          userId || null,
          data.name,
          data.email,
          data.enrollmentNumber,
          data.department,
          data.semester,
          data.phone || null
        );

      const candidateId = result.lastInsertRowid as number;

      // Auto-enroll candidate in matching courses
      // Find courses that match the candidate's department and semester
      const matchingCourses = db
        .prepare(
          `SELECT id FROM courses 
           WHERE department = ? AND semester = ?`
        )
        .all(data.department, data.semester) as { id: number }[];

      // Enroll the candidate in all matching courses
      if (matchingCourses.length > 0) {
        const enrollStmt = db.prepare(
          `INSERT INTO course_enrollments (course_id, candidate_id, enrollment_date, status)
           VALUES (?, ?, DATE('now'), 'active')`
        );

        for (const course of matchingCourses) {
          try {
            enrollStmt.run(course.id, candidateId);
          } catch (error: any) {
            // Ignore duplicate enrollment errors
            if (error.code !== 'SQLITE_CONSTRAINT') {
              console.error(`Failed to enroll candidate ${candidateId} in course ${course.id}:`, error);
            }
          }
        }

        console.log(`Auto-enrolled candidate ${candidateId} in ${matchingCourses.length} courses`);
      }

      // Fetch and return the created candidate
      const candidate = await this.findById(candidateId);
      if (!candidate) {
        throw new DatabaseError('Failed to create candidate');
      }

      return candidate;
    } catch (error: any) {
      if (error instanceof ConflictError) {
        throw error;
      }
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new ConflictError('Candidate with this email or enrollment number already exists');
      }
      throw new DatabaseError(`Failed to create candidate: ${error.message}`);
    }
  }

  /**
   * Find all candidates with optional filtering and pagination
   */
  async findAll(
    filters: CandidateFilters = {},
    pagination: Pagination = { page: 1, limit: 10 }
  ): Promise<PaginatedResult<Candidate>> {
    const db = getDatabase();

    try {
      // Build WHERE clause
      const conditions: string[] = [];
      const params: any[] = [];

      if (filters.department) {
        conditions.push('department = ?');
        params.push(filters.department);
      }

      if (filters.semester !== undefined) {
        conditions.push('semester = ?');
        params.push(filters.semester);
      }

      if (filters.search) {
        conditions.push('(name LIKE ? OR email LIKE ? OR enrollment_number LIKE ?)');
        const searchPattern = `%${filters.search}%`;
        params.push(searchPattern, searchPattern, searchPattern);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Get total count
      const countQuery = `SELECT COUNT(*) as count FROM candidates ${whereClause}`;
      const countResult = db.prepare(countQuery).get(params) as { count: number };
      const total = countResult.count;

      // Calculate pagination
      const offset = (pagination.page - 1) * pagination.limit;
      const totalPages = Math.ceil(total / pagination.limit);

      // Get paginated results
      const dataQuery = `
        SELECT 
          id, user_id as userId, name, email, enrollment_number as enrollmentNumber,
          department, semester, phone, created_at as createdAt, updated_at as updatedAt
        FROM candidates
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;
      const dataParams = [...params, pagination.limit, offset];
      const candidates = db.prepare(dataQuery).all(dataParams) as Candidate[];

      return {
        data: candidates,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          total,
          totalPages,
        },
      };
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch candidates: ${error.message}`);
    }
  }

  /**
   * Find a candidate by ID
   */
  async findById(id: number): Promise<Candidate | null> {
    const db = getDatabase();

    try {
      const candidate = db
        .prepare(
          `SELECT 
            id, user_id as userId, name, email, enrollment_number as enrollmentNumber,
            department, semester, phone, created_at as createdAt, updated_at as updatedAt
           FROM candidates
           WHERE id = ?`
        )
        .get(id) as Candidate | undefined;

      return candidate || null;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch candidate: ${error.message}`);
    }
  }

  /**
   * Find a candidate by enrollment number
   */
  async findByEnrollmentNumber(enrollmentNumber: string): Promise<Candidate | null> {
    const db = getDatabase();

    try {
      const candidate = db
        .prepare(
          `SELECT 
            id, user_id as userId, name, email, enrollment_number as enrollmentNumber,
            department, semester, phone, created_at as createdAt, updated_at as updatedAt
           FROM candidates
           WHERE enrollment_number = ?`
        )
        .get(enrollmentNumber) as Candidate | undefined;

      return candidate || null;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch candidate: ${error.message}`);
    }
  }

  /**
   * Update a candidate
   */
  async update(id: number, data: UpdateCandidateDto): Promise<Candidate> {
    const db = getDatabase();

    try {
      // Check if candidate exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Candidate');
      }

      // Check for email conflicts if email is being updated
      if (data.email && data.email !== existing.email) {
        const emailExists = db
          .prepare('SELECT id FROM candidates WHERE email = ? AND id != ?')
          .get(data.email, id);

        if (emailExists) {
          throw new ConflictError('Email already exists');
        }
      }

      // Check for enrollment number conflicts if enrollment number is being updated
      if (data.enrollmentNumber && data.enrollmentNumber !== existing.enrollmentNumber) {
        const enrollmentExists = db
          .prepare('SELECT id FROM candidates WHERE enrollment_number = ? AND id != ?')
          .get(data.enrollmentNumber, id);

        if (enrollmentExists) {
          throw new ConflictError('Enrollment number already exists');
        }
      }

      // Build update query dynamically
      const updates: string[] = [];
      const params: any[] = [];

      if (data.name !== undefined) {
        updates.push('name = ?');
        params.push(data.name);
      }
      if (data.email !== undefined) {
        updates.push('email = ?');
        params.push(data.email);
      }
      if (data.enrollmentNumber !== undefined) {
        updates.push('enrollment_number = ?');
        params.push(data.enrollmentNumber);
      }
      if (data.department !== undefined) {
        updates.push('department = ?');
        params.push(data.department);
      }
      if (data.semester !== undefined) {
        updates.push('semester = ?');
        params.push(data.semester);
      }
      if (data.phone !== undefined) {
        updates.push('phone = ?');
        params.push(data.phone);
      }
      if (data.userId !== undefined) {
        updates.push('user_id = ?');
        params.push(data.userId);
      }

      // Always update the updated_at timestamp
      updates.push('updated_at = CURRENT_TIMESTAMP');

      if (updates.length === 1) {
        // Only updated_at would be updated, return existing
        return existing;
      }

      params.push(id);

      const updateQuery = `
        UPDATE candidates
        SET ${updates.join(', ')}
        WHERE id = ?
      `;

      db.prepare(updateQuery).run(params);

      // Fetch and return updated candidate
      const updated = await this.findById(id);
      if (!updated) {
        throw new DatabaseError('Failed to update candidate');
      }

      return updated;
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      if (error.code === 'SQLITE_CONSTRAINT') {
        throw new ConflictError('Candidate with this email or enrollment number already exists');
      }
      throw new DatabaseError(`Failed to update candidate: ${error.message}`);
    }
  }

  /**
   * Delete a candidate
   */
  async delete(id: number): Promise<void> {
    const db = getDatabase();

    try {
      // Check if candidate exists
      const existing = await this.findById(id);
      if (!existing) {
        throw new NotFoundError('Candidate');
      }

      // Check if candidate has any exam attempts
      const hasAttempts = db
        .prepare('SELECT COUNT(*) as count FROM exam_attempts WHERE candidate_id = ?')
        .get(id) as { count: number };

      if (hasAttempts.count > 0) {
        throw new ConflictError(
          'Cannot delete candidate with existing exam attempts. Consider archiving instead.'
        );
      }

      // Delete candidate
      db.prepare('DELETE FROM candidates WHERE id = ?').run(id);
    } catch (error: any) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }
      throw new DatabaseError(`Failed to delete candidate: ${error.message}`);
    }
  }

  /**
   * Get candidate statistics by department
   */
  async getStatsByDepartment(): Promise<{ department: string; count: number }[]> {
    const db = getDatabase();

    try {
      const stats = db
        .prepare(
          `SELECT department, COUNT(*) as count
           FROM candidates
           GROUP BY department
           ORDER BY department`
        )
        .all() as { department: string; count: number }[];

      return stats;
    } catch (error: any) {
      throw new DatabaseError(`Failed to fetch statistics: ${error.message}`);
    }
  }
}

// Export singleton instance
export const candidateService = new CandidateService();
