/**
 * Script to regenerate missing certificate PDFs
 * This will check all certification records and regenerate PDFs that are missing
 */

import { getDatabase } from '../lib/db';
import {
  generateCertificatePDF,
  getAbsoluteCertificateFilePath,
  type CertificateData,
} from '../lib/utils/pdf-generator';
import * as fs from 'fs';
import * as path from 'path';

async function regenerateCertificates() {
  console.log('🔍 Checking for missing certificates...\n');

  const db = getDatabase();

  // Get all certifications with their details
  const certifications = db
    .prepare(
      `
      SELECT 
        cert.id,
        cert.certificate_number,
        cert.file_path,
        cert.issue_date,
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
      ORDER BY cert.id
    `
    )
    .all() as any[];

  console.log(`Found ${certifications.length} certification records in database\n`);

  let regeneratedCount = 0;
  let existingCount = 0;

  for (const cert of certifications) {
    const absolutePath = path.join(process.cwd(), cert.file_path);
    const exists = fs.existsSync(absolutePath);

    if (!exists) {
      console.log(`❌ Missing: ${cert.certificate_number}`);
      console.log(`   Candidate: ${cert.candidate_name}`);
      console.log(`   Exam: ${cert.exam_title}`);
      console.log(`   Regenerating...`);

      try {
        // Prepare certificate data
        const certificateData: CertificateData = {
          certificateNumber: cert.certificate_number,
          candidateName: cert.candidate_name,
          enrollmentNumber: cert.enrollment_number,
          examTitle: cert.exam_title,
          subjectName: cert.subject_name,
          score: cert.marks_obtained,
          totalMarks: cert.total_marks,
          percentage: cert.percentage,
          issueDate: new Date(cert.issue_date),
          grade: cert.grade,
        };

        // Generate the PDF
        await generateCertificatePDF(certificateData, absolutePath);
        
        console.log(`   ✅ Regenerated successfully\n`);
        regeneratedCount++;
      } catch (error: any) {
        console.error(`   ⚠️  Error regenerating: ${error.message}\n`);
      }
    } else {
      existingCount++;
    }
  }

  console.log('\n📊 Summary:');
  console.log(`   Total certifications: ${certifications.length}`);
  console.log(`   Already existing: ${existingCount}`);
  console.log(`   Regenerated: ${regeneratedCount}`);
  console.log('\n✅ Done!');
}

// Run the script
regenerateCertificates().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
