/**
 * SQL Filter Helpers
 * Provides SQL query fragments for role-based data access control
 */

/**
 * Interface for session user with candidate information
 */
export interface SessionUser {
  userId: number;
  role: 'admin' | 'student';
  email: string;
  candidateId?: number;
}

/**
 * Build SQL filter for student exam access
 * Students can only see exams assigned to their enrolled courses
 * 
 * @param candidateId - The candidate ID of the student
 * @returns SQL JOIN and WHERE clauses for filtering exams
 */
export function buildStudentExamFilter(candidateId: number): {
  joins: string;
  where: string;
} {
  return {
    joins: `
      INNER JOIN exam_course_assignments eca ON e.id = eca.exam_id
      INNER JOIN courses c ON eca.course_id = c.id
      INNER JOIN course_enrollments ce ON c.id = ce.course_id
    `,
    where: `ce.candidate_id = ${candidateId} AND ce.status = 'active'`,
  };
}

/**
 * Build SQL filter for student results access
 * Students can only see their own results
 * 
 * @param candidateId - The candidate ID of the student
 * @returns SQL WHERE clause for filtering results
 */
export function buildStudentResultFilter(candidateId: number): string {
  return `r.candidate_id = ${candidateId}`;
}

/**
 * Build SQL filter for student exam attempts access
 * Students can only see their own exam attempts
 * 
 * @param candidateId - The candidate ID of the student
 * @returns SQL WHERE clause for filtering exam attempts
 */
export function buildStudentAttemptFilter(candidateId: number): string {
  return `ea.candidate_id = ${candidateId}`;
}

/**
 * Build SQL filter for student certificate access
 * Students can only see their own certificates
 * 
 * @param candidateId - The candidate ID of the student
 * @returns SQL WHERE clause for filtering certificates
 */
export function buildStudentCertificateFilter(candidateId: number): string {
  return `cert.candidate_id = ${candidateId}`;
}

/**
 * Build SQL filter for student course access
 * Students can only see courses they are enrolled in
 * 
 * @param candidateId - The candidate ID of the student
 * @returns SQL JOIN and WHERE clauses for filtering courses
 */
export function buildStudentCourseFilter(candidateId: number): {
  joins: string;
  where: string;
} {
  return {
    joins: `
      INNER JOIN course_enrollments ce ON c.id = ce.course_id
    `,
    where: `ce.candidate_id = ${candidateId} AND ce.status = 'active'`,
  };
}

/**
 * Validate that a candidate ID belongs to a user ID
 * This ensures students can only access their own data
 * 
 * @param db - Database instance
 * @param userId - The user ID from the session
 * @param candidateId - The candidate ID to validate
 * @returns true if the candidate belongs to the user, false otherwise
 */
export function validateCandidateOwnership(
  db: any,
  userId: number,
  candidateId: number
): boolean {
  const result = db
    .prepare(
      `
      SELECT COUNT(*) as count
      FROM candidates
      WHERE id = ? AND user_id = ?
    `
    )
    .get(candidateId, userId) as { count: number };

  return result.count > 0;
}

/**
 * Get candidate ID for a user
 * Returns null if user is not a student or has no candidate record
 * 
 * @param db - Database instance
 * @param userId - The user ID from the session
 * @returns The candidate ID or null
 */
export function getCandidateIdForUser(db: any, userId: number): number | null {
  const result = db
    .prepare(
      `
      SELECT id
      FROM candidates
      WHERE user_id = ?
    `
    )
    .get(userId) as { id: number } | undefined;

  return result?.id ?? null;
}

/**
 * Build parameterized SQL filter for student exam access
 * Uses parameterized queries to prevent SQL injection
 * 
 * @returns Object with SQL fragments and parameter placeholder
 */
export function buildStudentExamFilterParameterized(): {
  joins: string;
  where: string;
  param: string;
} {
  return {
    joins: `
      INNER JOIN exam_course_assignments eca ON e.id = eca.exam_id
      INNER JOIN courses c ON eca.course_id = c.id
      INNER JOIN course_enrollments ce ON c.id = ce.course_id
    `,
    where: `ce.candidate_id = ? AND ce.status = 'active'`,
    param: 'candidateId',
  };
}

/**
 * Build parameterized SQL filter for student results access
 * Uses parameterized queries to prevent SQL injection
 * 
 * @returns Object with SQL WHERE clause and parameter placeholder
 */
export function buildStudentResultFilterParameterized(): {
  where: string;
  param: string;
} {
  return {
    where: `r.candidate_id = ?`,
    param: 'candidateId',
  };
}

/**
 * Check if user has admin role
 * Admins have unrestricted access to all data
 * 
 * @param role - The user's role
 * @returns true if user is admin, false otherwise
 */
export function isAdmin(role: string): boolean {
  return role === 'admin';
}

/**
 * Check if user has student role
 * Students have restricted access to only their own data
 * 
 * @param role - The user's role
 * @returns true if user is student, false otherwise
 */
export function isStudent(role: string): boolean {
  return role === 'student';
}
