/**
 * Certification Service
 * Handles certificate generation, storage, and retrieval
 */

import { getDatabase } from '../db';
import {
  generateCertificatePDF,
  getCertificateFilePath,
  getAbsoluteCertificateFilePath,
  type CertificateData,
} from '../utils/pdf-generator';

export interface Certification {
  id: number;
  result_id: number;
  candidate_id: number;
  exam_id: number;
  certificate_number: string;
  issue_date: string;
  file_path: string;
  created_at: string;
}

export interface CertificationWithDetails extends Certification {
  candidate_name: string;
  enrollment_number: string;
  exam_title: string;
  subject_name: string;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  grade?: string;
}

/**
 * Generate a unique certificate number
 * Format: VITP-CERT-YYYY-NNNNNN
 */
function generateCertificateNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 1000000)
    .toString()
    .padStart(6, '0');
  return `VITP-CERT-${year}-${random}`;
}

/**
 * Create a certification for a passed exam result
 * @param resultId The result ID for which to generate certificate
 * @returns The created certification record
 */
export async function createCertification(resultId: number): Promise<Certification> {
  const db = getDatabase();

  // Check if certification already exists for this result
  const existing = db
    .prepare(
      `SELECT * FROM certifications WHERE result_id = ?`
    )
    .get(resultId) as Certification | undefined;

  if (existing) {
    return existing;
  }

  // Get result details with candidate and exam information
  const resultDetails = db
    .prepare(
      `
      SELECT 
        r.id as result_id,
        r.candidate_id,
        r.exam_id,
        r.marks_obtained,
        r.total_marks,
        r.percentage,
        r.status,
        r.grade,
        c.name as candidate_name,
        c.enrollment_number,
        e.title as exam_title,
        s.name as subject_name
      FROM results r
      JOIN candidates c ON r.candidate_id = c.id
      JOIN exams e ON r.exam_id = e.id
      JOIN subjects s ON e.subject_id = s.id
      WHERE r.id = ?
    `
    )
    .get(resultId) as any;

  if (!resultDetails) {
    throw new Error(`Result with ID ${resultId} not found`);
  }

  // Only generate certificates for passed exams
  if (resultDetails.status !== 'pass') {
    throw new Error('Cannot generate certificate for failed exam');
  }

  // Generate unique certificate number
  let certificateNumber: string;
  let attempts = 0;
  const maxAttempts = 10;

  do {
    certificateNumber = generateCertificateNumber();
    const exists = db
      .prepare(`SELECT id FROM certifications WHERE certificate_number = ?`)
      .get(certificateNumber);
    
    if (!exists) break;
    
    attempts++;
    if (attempts >= maxAttempts) {
      throw new Error('Failed to generate unique certificate number');
    }
  } while (true);

  // Get file path
  const filePath = getCertificateFilePath(certificateNumber);
  const absolutePath = getAbsoluteCertificateFilePath(certificateNumber);

  // Generate PDF
  const certificateData: CertificateData = {
    certificateNumber,
    candidateName: resultDetails.candidate_name,
    enrollmentNumber: resultDetails.enrollment_number,
    examTitle: resultDetails.exam_title,
    subjectName: resultDetails.subject_name,
    score: resultDetails.marks_obtained,
    totalMarks: resultDetails.total_marks,
    percentage: resultDetails.percentage,
    issueDate: new Date(),
    grade: resultDetails.grade,
  };

  await generateCertificatePDF(certificateData, absolutePath);

  // Store certification record in database
  const issueDate = new Date().toISOString().split('T')[0];
  
  const result = db
    .prepare(
      `
      INSERT INTO certifications (
        result_id,
        candidate_id,
        exam_id,
        certificate_number,
        issue_date,
        file_path
      ) VALUES (?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      resultDetails.result_id,
      resultDetails.candidate_id,
      resultDetails.exam_id,
      certificateNumber,
      issueDate,
      filePath
    );

  // Retrieve and return the created certification
  const certification = db
    .prepare(`SELECT * FROM certifications WHERE id = ?`)
    .get(result.lastInsertRowid) as Certification;

  return certification;
}

/**
 * Get certification by ID
 * @param id Certification ID
 * @returns Certification record or null if not found
 */
export function getCertificationById(id: number): Certification | null {
  const db = getDatabase();
  
  const certification = db
    .prepare(`SELECT * FROM certifications WHERE id = ?`)
    .get(id) as Certification | undefined;

  return certification || null;
}

/**
 * Get certification by certificate number
 * @param certificateNumber Certificate number
 * @returns Certification record or null if not found
 */
export function getCertificationByNumber(
  certificateNumber: string
): Certification | null {
  const db = getDatabase();
  
  const certification = db
    .prepare(`SELECT * FROM certifications WHERE certificate_number = ?`)
    .get(certificateNumber) as Certification | undefined;

  return certification || null;
}

/**
 * Get certification with full details
 * @param id Certification ID
 * @returns Certification with candidate, exam, and result details
 */
export function getCertificationWithDetails(
  id: number
): CertificationWithDetails | null {
  const db = getDatabase();
  
  const certification = db
    .prepare(
      `
      SELECT 
        cert.*,
        c.name as candidate_name,
        c.enrollment_number,
        e.title as exam_title,
        s.name as subject_name,
        r.marks_obtained,
        r.total_marks,
        r.percentage,
        r.grade
      FROM certifications cert
      JOIN candidates c ON cert.candidate_id = c.id
      JOIN exams e ON cert.exam_id = e.id
      JOIN subjects s ON e.subject_id = s.id
      JOIN results r ON cert.result_id = r.id
      WHERE cert.id = ?
    `
    )
    .get(id) as CertificationWithDetails | undefined;

  return certification || null;
}

/**
 * List all certifications with optional filters
 * @param filters Optional filters for candidate_id, exam_id
 * @param limit Maximum number of results
 * @param offset Offset for pagination
 * @returns Array of certifications with details
 */
export function listCertifications(
  filters?: {
    candidate_id?: number;
    exam_id?: number;
  },
  limit: number = 50,
  offset: number = 0
): CertificationWithDetails[] {
  const db = getDatabase();
  
  let query = `
    SELECT 
      cert.*,
      c.name as candidate_name,
      c.enrollment_number,
      e.title as exam_title,
      s.name as subject_name,
      r.marks_obtained,
      r.total_marks,
      r.percentage,
      r.grade
    FROM certifications cert
    JOIN candidates c ON cert.candidate_id = c.id
    JOIN exams e ON cert.exam_id = e.id
    JOIN subjects s ON e.subject_id = s.id
    JOIN results r ON cert.result_id = r.id
    WHERE 1=1
  `;

  const params: any[] = [];

  if (filters?.candidate_id) {
    query += ` AND cert.candidate_id = ?`;
    params.push(filters.candidate_id);
  }

  if (filters?.exam_id) {
    query += ` AND cert.exam_id = ?`;
    params.push(filters.exam_id);
  }

  query += ` ORDER BY cert.created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const certifications = db.prepare(query).all(...params) as CertificationWithDetails[];

  return certifications;
}

/**
 * Get total count of certifications with optional filters
 * @param filters Optional filters for candidate_id, exam_id
 * @returns Total count
 */
export function getCertificationCount(filters?: {
  candidate_id?: number;
  exam_id?: number;
}): number {
  const db = getDatabase();
  
  let query = `SELECT COUNT(*) as count FROM certifications WHERE 1=1`;
  const params: any[] = [];

  if (filters?.candidate_id) {
    query += ` AND candidate_id = ?`;
    params.push(filters.candidate_id);
  }

  if (filters?.exam_id) {
    query += ` AND exam_id = ?`;
    params.push(filters.exam_id);
  }

  const result = db.prepare(query).get(...params) as { count: number };
  return result.count;
}

/**
 * Delete a certification (also removes the PDF file)
 * @param id Certification ID
 */
export function deleteCertification(id: number): void {
  const db = getDatabase();
  
  // Get certification to find file path
  const certification = getCertificationById(id);
  
  if (!certification) {
    throw new Error(`Certification with ID ${id} not found`);
  }

  // Delete from database
  db.prepare(`DELETE FROM certifications WHERE id = ?`).run(id);

  // Delete PDF file if it exists
  const fs = require('fs');
  const path = require('path');
  const absolutePath = path.join(process.cwd(), certification.file_path);
  
  if (fs.existsSync(absolutePath)) {
    fs.unlinkSync(absolutePath);
  }
}
