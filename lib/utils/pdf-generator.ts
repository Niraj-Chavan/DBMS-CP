/**
 * PDF Generation Utility for Certificates
 * Uses PDFKit to generate professional certificates with VIT Pune branding
 */

import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export interface CertificateData {
  certificateNumber: string;
  candidateName: string;
  enrollmentNumber: string;
  examTitle: string;
  subjectName: string;
  score: number;
  totalMarks: number;
  percentage: number;
  issueDate: Date;
  grade?: string;
}

/**
 * Generate a certificate PDF with VIT Pune branding
 * @param data Certificate data
 * @param outputPath Full path where the PDF should be saved
 * @returns Promise that resolves when PDF is generated
 */
export async function generateCertificatePDF(
  data: CertificateData,
  outputPath: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      // Ensure the directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Create a new PDF document
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margins: { top: 50, bottom: 50, left: 50, right: 50 },
      });

      // Pipe the PDF to a file
      const stream = fs.createWriteStream(outputPath);
      doc.pipe(stream);

      // Add certificate border
      doc
        .rect(30, 30, doc.page.width - 60, doc.page.height - 60)
        .lineWidth(3)
        .stroke('#1e40af');

      doc
        .rect(40, 40, doc.page.width - 80, doc.page.height - 80)
        .lineWidth(1)
        .stroke('#3b82f6');

      // Add VIT Pune header
      doc
        .fontSize(28)
        .font('Helvetica-Bold')
        .fillColor('#1e40af')
        .text('VISHWAKARMA INSTITUTE OF TECHNOLOGY', 70, 80, {
          align: 'center',
          width: doc.page.width - 140,
        });

      doc
        .fontSize(16)
        .font('Helvetica')
        .fillColor('#4b5563')
        .text('(An Autonomous Institute affiliated to Savitribai Phule Pune University)', 70, 115, {
          align: 'center',
          width: doc.page.width - 140,
        });

      doc
        .fontSize(14)
        .fillColor('#6b7280')
        .text('Pune, Maharashtra, India', 70, 140, {
          align: 'center',
          width: doc.page.width - 140,
        });

      // Certificate title
      doc
        .fontSize(32)
        .font('Helvetica-Bold')
        .fillColor('#1e40af')
        .text('CERTIFICATE OF ACHIEVEMENT', 70, 190, {
          align: 'center',
          width: doc.page.width - 140,
        });

      // Certificate number
      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(`Certificate No: ${data.certificateNumber}`, 70, 230, {
          align: 'center',
          width: doc.page.width - 140,
        });

      // Main content
      doc
        .fontSize(14)
        .font('Helvetica')
        .fillColor('#374151')
        .text('This is to certify that', 70, 270, {
          align: 'center',
          width: doc.page.width - 140,
        });

      doc
        .fontSize(24)
        .font('Helvetica-Bold')
        .fillColor('#1e40af')
        .text(data.candidateName.toUpperCase(), 70, 300, {
          align: 'center',
          width: doc.page.width - 140,
        });

      doc
        .fontSize(12)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(`Enrollment No: ${data.enrollmentNumber}`, 70, 335, {
          align: 'center',
          width: doc.page.width - 140,
        });

      doc
        .fontSize(14)
        .fillColor('#374151')
        .text('has successfully completed the examination', 70, 365, {
          align: 'center',
          width: doc.page.width - 140,
        });

      doc
        .fontSize(18)
        .font('Helvetica-Bold')
        .fillColor('#1e40af')
        .text(data.examTitle, 70, 395, {
          align: 'center',
          width: doc.page.width - 140,
        });

      doc
        .fontSize(14)
        .font('Helvetica')
        .fillColor('#374151')
        .text(`Subject: ${data.subjectName}`, 70, 425, {
          align: 'center',
          width: doc.page.width - 140,
        });

      // Score details
      const scoreText = `Score: ${data.score}/${data.totalMarks} (${data.percentage.toFixed(2)}%)`;
      doc
        .fontSize(16)
        .font('Helvetica-Bold')
        .fillColor('#059669')
        .text(scoreText, 70, 460, {
          align: 'center',
          width: doc.page.width - 140,
        });

      if (data.grade) {
        doc
          .fontSize(14)
          .font('Helvetica')
          .fillColor('#374151')
          .text(`Grade: ${data.grade}`, 70, 490, {
            align: 'center',
            width: doc.page.width - 140,
          });
      }

      // Issue date
      const formattedDate = data.issueDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });

      doc
        .fontSize(12)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text(`Date of Issue: ${formattedDate}`, 70, 530, {
          align: 'center',
          width: doc.page.width - 140,
        });

      // Signature section
      const signatureY = doc.page.height - 120;
      
      // Left signature (Director)
      doc
        .moveTo(120, signatureY)
        .lineTo(250, signatureY)
        .stroke('#9ca3af');
      
      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Director', 120, signatureY + 10, {
          width: 130,
          align: 'center',
        });

      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text('VIT Pune', 120, signatureY + 25, {
          width: 130,
          align: 'center',
        });

      // Right signature (Controller of Examinations)
      doc
        .moveTo(doc.page.width - 250, signatureY)
        .lineTo(doc.page.width - 120, signatureY)
        .stroke('#9ca3af');
      
      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('Controller of Examinations', doc.page.width - 250, signatureY + 10, {
          width: 130,
          align: 'center',
        });

      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text('VIT Pune', doc.page.width - 250, signatureY + 25, {
          width: 130,
          align: 'center',
        });

      // Footer
      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#9ca3af')
        .text(
          'This is a computer-generated certificate and does not require a physical signature.',
          70,
          doc.page.height - 60,
          {
            align: 'center',
            width: doc.page.width - 140,
          }
        );

      // Finalize the PDF
      doc.end();

      // Wait for the stream to finish
      stream.on('finish', () => {
        resolve();
      });

      stream.on('error', (error) => {
        reject(error);
      });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Get the file path for a certificate
 * @param certificateNumber Unique certificate number
 * @returns Relative path from project root (with forward slashes)
 */
export function getCertificateFilePath(certificateNumber: string): string {
  // Use forward slashes for consistency across platforms
  return `data/certificates/${certificateNumber}.pdf`;
}

/**
 * Get the absolute file path for a certificate
 * @param certificateNumber Unique certificate number
 * @returns Absolute path
 */
export function getAbsoluteCertificateFilePath(certificateNumber: string): string {
  return path.join(process.cwd(), getCertificateFilePath(certificateNumber));
}
