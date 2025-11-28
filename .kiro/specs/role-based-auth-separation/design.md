# Design Document

## Overview

This design document outlines the architecture for implementing complete role-based authentication separation between students and faculty (admin) in the exam management system. The system will feature separate authentication flows, distinct user interfaces, course-based exam assignments, question bank integration, and SQL-based access control. The implementation extends the existing Next.js/SQLite architecture with new tables, middleware, and role-specific routes.

## Architecture

### Technology Stack

- **Framework**: Next.js 16 with App Router
- **Database**: SQLite with better-sqlite3 driver
- **Authentication**: bcrypt for password hashing, JWT for session tokens with role information
- **Authorization**: Custom middleware for role-based access control
- **PDF Generation**: PDFKit for certificate creation
- **Validation**: Zod for request/response validation
- **TypeScript**: For type safety across the application

### Enhanced Project Structure

```
├── app/
│   ├── page.tsx (landing page with login options)
│   ├── student/
│   │   ├── login/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── exams/
│   │   │   ├── page.tsx (available exams)
│   │   │   └── [id]/
│   │   │       ├── page.tsx (exam details)
│   │   │       └── take/page.tsx (exam taking interface)
│   │   ├── results/page.tsx
│   │   └── certificates/page.tsx
│   ├── admin/
│   │   ├── login/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── exams/
│   │   │   ├── page.tsx (exam management)
│   │   │   ├── create/page.tsx (exam creation with question bank)
│   │   │   └── [id]/
│   │   │       ├── edit/page.tsx
│   │   │       └── assign/page.tsx (course assignment)
│   │   ├── questions/
│   │   │   ├── page.tsx (question bank)
│   │   │   └── create/page.tsx
│   │   ├── courses/
│   │   │   ├── page.tsx (course management)
│   │   │   └── [id]/students/page.tsx
│   │   ├── candidates/page.tsx
│   │   └── analytics/page.tsx
│   └── api/
│       ├── auth/
│       │   ├── student/
│       │   │   ├── login/route.ts
│       │   │   └── logout/route.ts
│       │   └── admin/
│       │       ├── login/route.ts
│       │       └── logout/route.ts
│       ├── student/
│       │   ├── exams/route.ts (filtered by course enrollment)
│       │   ├── exams/[id]/start/route.ts
│       │   ├── exams/[id]/submit/route.ts
│       │   ├── results/route.ts
│       │   └── certificates/[id]/download/route.ts
│       └── admin/
│           ├── exams/
│           │   ├── route.ts (CRUD)
│           │   ├── [id]/assign-courses/route.ts
│           │   └── [id]/questions/route.ts
│           ├── courses/
│           │   ├── route.ts (CRUD)
│           │   └── [id]/students/route.ts
│           ├── questions/route.ts (question bank)
│           ├── candidates/route.ts
│           └── analytics/route.ts
├── lib/
│   ├── db/
│   │   ├── index.ts
│   │   ├── schema.ts (updated with new tables)
│   │   ├── seed.ts (updated with courses and enrollments)
│   │   └── migrations.ts
│   ├── middleware/
│   │   ├── auth.ts (session validation)
│   │   ├── role-guard.ts (role-based access control)
│   │   └── sql-filter.ts (SQL-based data filtering)
│   ├── services/
│   │   ├── auth.service.ts (separate login flows)
│   │   ├── course.service.ts (NEW)
│   │   ├── enrollment.service.ts (NEW)
│   │   ├── exam-assignment.service.ts (NEW)
│   │   ├── question-bank.service.ts (NEW)
│   │   └── certificate.service.ts (updated)
│   └── utils/
│       ├── sql-queries.ts (reusable SQL query builders)
│       └── pdf-generator.ts
└── data/
    ├── database.db
    └── certificates/
```

## Components and Interfaces

### Database Schema Updates

#### New: Courses Table
```sql
CREATE TABLE courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  subject_id INTEGER NOT NULL,
  semester INTEGER NOT NULL,
  department TEXT NOT NULL,
  faculty_id INTEGER,
  academic_year TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (faculty_id) REFERENCES users(id) ON DELETE SET NULL
);
```

#### New: Course Enrollments Table
```sql
CREATE TABLE course_enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL,
  candidate_id INTEGER NOT NULL,
  enrollment_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'dropped', 'completed')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  UNIQUE(course_id, candidate_id)
);
```

#### New: Exam Course Assignments Table
```sql
CREATE TABLE exam_course_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exam_id INTEGER NOT NULL,
  course_id INTEGER NOT NULL,
  assigned_by INTEGER NOT NULL,
  assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE(exam_id, course_id)
);
```

#### Updated: Sessions Table (with role)
```sql
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'student')),
  token TEXT UNIQUE NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### Updated: Certifications Table (with file_path for storage)
```sql
-- Already has file_path, ensure it stores relative path to certificates directory
```

### SQL Query Patterns

#### Student: Get Available Exams (Course-Filtered)
```sql
SELECT DISTINCT 
  e.id, e.title, e.description, e.duration_minutes, 
  e.total_marks, e.passing_marks, e.scheduled_date,
  s.name as subject_name, s.code as subject_code,
  c.name as course_name, c.code as course_code
FROM exams e
INNER JOIN exam_course_assignments eca ON e.id = eca.exam_id
INNER JOIN courses c ON eca.course_id = c.id
INNER JOIN course_enrollments ce ON c.id = ce.course_id
INNER JOIN subjects s ON e.subject_id = s.id
WHERE ce.candidate_id = ? 
  AND ce.status = 'active'
  AND e.status = 'published'
ORDER BY e.scheduled_date DESC;
```

#### Student: Get Own Results Only
```sql
SELECT 
  r.id, r.marks_obtained, r.total_marks, r.percentage, 
  r.status, r.grade, r.evaluated_at,
  e.title as exam_title,
  s.name as subject_name,
  cert.id as certificate_id, cert.certificate_number
FROM results r
INNER JOIN exams e ON r.exam_id = e.id
INNER JOIN subjects s ON e.subject_id = s.id
LEFT JOIN certifications cert ON r.id = cert.result_id
WHERE r.candidate_id = ?
ORDER BY r.evaluated_at DESC;
```

#### Faculty: Get All Exam Attempts with Student Info
```sql
SELECT 
  ea.id, ea.start_time, ea.end_time, ea.status,
  c.name as candidate_name, c.enrollment_number,
  c.department, c.semester,
  e.title as exam_title,
  r.marks_obtained, r.percentage, r.status as result_status
FROM exam_attempts ea
INNER JOIN candidates c ON ea.candidate_id = c.id
INNER JOIN exams e ON ea.exam_id = e.id
LEFT JOIN results r ON ea.id = r.attempt_id
WHERE e.id = ?
ORDER BY ea.start_time DESC;
```

#### Faculty: Get Question Bank with Filters
```sql
SELECT 
  q.id, q.question_text, q.question_type, q.difficulty, 
  q.marks, q.options, q.explanation,
  s.name as subject_name, s.code as subject_code
FROM questions q
INNER JOIN subjects s ON q.subject_id = s.id
WHERE 1=1
  AND (? IS NULL OR q.subject_id = ?)
  AND (? IS NULL OR q.difficulty = ?)
  AND (? IS NULL OR q.question_type = ?)
ORDER BY q.created_at DESC;
```

#### Faculty: Get Course Students for Assignment
```sql
SELECT 
  c.id, c.name, c.email, c.enrollment_number,
  c.department, c.semester,
  ce.enrollment_date, ce.status
FROM candidates c
INNER JOIN course_enrollments ce ON c.id = ce.candidate_id
WHERE ce.course_id = ?
  AND ce.status = 'active'
ORDER BY c.name;
```

### Authentication Flow

#### Student Login Flow
1. Student navigates to `/student/login`
2. Submits email and password
3. System validates credentials against `users` table with `role = 'student'`
4. System creates session with `role = 'student'` in `sessions` table
5. Returns JWT token with embedded role
6. Redirects to `/student/dashboard`

#### Admin Login Flow
1. Faculty navigates to `/admin/login`
2. Submits email and password
3. System validates credentials against `users` table with `role = 'admin'`
4. System creates session with `role = 'admin'` in `sessions` table
5. Returns JWT token with embedded role
6. Redirects to `/admin/dashboard`

### Middleware Architecture

#### Auth Middleware
```typescript
// lib/middleware/auth.ts
export async function validateSession(token: string): Promise<SessionUser | null> {
  const session = await db.prepare(`
    SELECT s.user_id, s.role, u.email
    FROM sessions s
    INNER JOIN users u ON s.user_id = u.id
    WHERE s.token = ? AND s.expires_at > datetime('now')
  `).get(token);
  
  return session || null;
}
```

#### Role Guard Middleware
```typescript
// lib/middleware/role-guard.ts
export function requireRole(allowedRoles: string[]) {
  return async (req: Request) => {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    const session = await validateSession(token);
    
    if (!session) {
      return new Response('Unauthorized', { status: 401 });
    }
    
    if (!allowedRoles.includes(session.role)) {
      return new Response('Forbidden', { status: 403 });
    }
    
    return session;
  };
}
```

#### SQL Filter Middleware
```typescript
// lib/middleware/sql-filter.ts
export function buildStudentExamFilter(candidateId: number) {
  return `
    INNER JOIN exam_course_assignments eca ON e.id = eca.exam_id
    INNER JOIN courses c ON eca.course_id = c.id
    INNER JOIN course_enrollments ce ON c.id = ce.course_id
    WHERE ce.candidate_id = ${candidateId} AND ce.status = 'active'
  `;
}

export function buildStudentResultFilter(candidateId: number) {
  return `WHERE r.candidate_id = ${candidateId}`;
}
```

### API Endpoint Design

#### Student API Endpoints

**GET /api/student/exams**
- Requires: `role = 'student'`
- SQL: Filters exams by course enrollment
- Returns: Only exams assigned to student's courses

**POST /api/student/exams/[id]/start**
- Requires: `role = 'student'`
- Validates: Student is enrolled in course assigned to exam
- Creates: exam_attempt record
- Returns: Exam questions (without correct answers)

**POST /api/student/exams/[id]/submit**
- Requires: `role = 'student'`
- Validates: Attempt belongs to authenticated student
- Transaction:
  1. Save all answers to `answers` table
  2. Calculate score by comparing with correct answers
  3. Update `exam_attempts.status = 'submitted'`
  4. Insert into `results` table
  5. Generate certificate if passing
- Returns: Result with certificate info

**GET /api/student/results**
- Requires: `role = 'student'`
- SQL: Filters by `candidate_id = session.user_id`
- Returns: Only authenticated student's results

**GET /api/student/certificates/[id]/download**
- Requires: `role = 'student'`
- Validates: Certificate belongs to authenticated student
- Returns: PDF file stream

#### Admin API Endpoints

**POST /api/admin/exams**
- Requires: `role = 'admin'`
- Body: Exam details + selected question IDs + new questions
- Transaction:
  1. Insert into `exams` table
  2. For each selected question: Insert into `exam_questions`
  3. For each new question: Insert into `questions` then `exam_questions`
- Returns: Created exam with questions

**POST /api/admin/exams/[id]/assign-courses**
- Requires: `role = 'admin'`
- Body: Array of course IDs
- Transaction: Insert into `exam_course_assignments` for each course
- Returns: Assignment confirmation

**GET /api/admin/questions**
- Requires: `role = 'admin'`
- Query params: subject_id, difficulty, question_type
- SQL: Filters question bank with optional parameters
- Returns: All matching questions

**GET /api/admin/courses/[id]/students**
- Requires: `role = 'admin'`
- SQL: Joins `course_enrollments` with `candidates`
- Returns: All students enrolled in course

**GET /api/admin/analytics**
- Requires: `role = 'admin'`
- SQL: Aggregate queries across all data
- Returns: System-wide statistics

### Service Layer Interfaces

#### CourseService
```typescript
interface CourseService {
  create(data: CreateCourseDto): Promise<Course>;
  findAll(filters: CourseFilters): Promise<Course[]>;
  findById(id: number): Promise<Course | null>;
  update(id: number, data: UpdateCourseDto): Promise<Course>;
  delete(id: number): Promise<void>;
  getEnrolledStudents(courseId: number): Promise<Candidate[]>;
}
```

#### EnrollmentService
```typescript
interface EnrollmentService {
  enroll(courseId: number, candidateId: number): Promise<CourseEnrollment>;
  unenroll(courseId: number, candidateId: number): Promise<void>;
  getStudentCourses(candidateId: number): Promise<Course[]>;
  getCourseStudents(courseId: number): Promise<Candidate[]>;
}
```

#### ExamAssignmentService
```typescript
interface ExamAssignmentService {
  assignToCourses(examId: number, courseIds: number[], assignedBy: number): Promise<void>;
  unassignFromCourse(examId: number, courseId: number): Promise<void>;
  getExamCourses(examId: number): Promise<Course[]>;
  getStudentExams(candidateId: number): Promise<Exam[]>;
}
```

#### QuestionBankService
```typescript
interface QuestionBankService {
  search(filters: QuestionFilters): Promise<Question[]>;
  addToExam(examId: number, questionIds: number[]): Promise<void>;
  createAndAddToExam(examId: number, questions: CreateQuestionDto[]): Promise<Question[]>;
  removeFromExam(examId: number, questionId: number): Promise<void>;
  reorderExamQuestions(examId: number, questionOrder: { questionId: number; order: number }[]): Promise<void>;
}
```

#### CertificateService (Updated)
```typescript
interface CertificateService {
  generate(resultId: number): Promise<Certification>;
  findByStudent(candidateId: number): Promise<Certification[]>;
  findById(id: number): Promise<Certification | null>;
  generatePDF(certification: Certification): Promise<string>; // Returns file path
  servePDF(certificationId: number, candidateId: number): Promise<Buffer>; // Validates ownership
}
```

## Data Models

### New TypeScript Interfaces

```typescript
interface Course {
  id: number;
  code: string;
  name: string;
  subjectId: number;
  semester: number;
  department: string;
  facultyId?: number;
  academicYear: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface CourseEnrollment {
  id: number;
  courseId: number;
  candidateId: number;
  enrollmentDate: Date;
  status: 'active' | 'dropped' | 'completed';
  createdAt: Date;
}

interface ExamCourseAssignment {
  id: number;
  examId: number;
  courseId: number;
  assignedBy: number;
  assignedAt: Date;
}

interface SessionUser {
  userId: number;
  role: 'admin' | 'student';
  email: string;
  candidateId?: number; // For students
}

interface QuestionFilters {
  subjectId?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  questionType?: 'mcq' | 'true_false' | 'short_answer';
  searchText?: string;
}

interface CreateExamWithQuestionsDto {
  title: string;
  subjectId: number;
  description?: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  scheduledDate?: Date;
  selectedQuestionIds: number[]; // From question bank
  newQuestions: CreateQuestionDto[]; // New questions to add
  courseIds: number[]; // Courses to assign to
}
```

## Error Handling

### Role-Based Error Responses

```typescript
// 401 Unauthorized - No valid session
{
  success: false,
  error: {
    code: 'UNAUTHORIZED',
    message: 'Please log in to access this resource'
  }
}

// 403 Forbidden - Wrong role
{
  success: false,
  error: {
    code: 'FORBIDDEN',
    message: 'You do not have permission to access this resource'
  }
}

// 403 Forbidden - Data ownership violation
{
  success: false,
  error: {
    code: 'ACCESS_DENIED',
    message: 'You can only access your own data'
  }
}
```

### Exam Submission Error Handling

```typescript
// Validation errors
{
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Please answer all required questions',
    details: {
      unansweredQuestions: [1, 5, 7]
    }
  }
}

// Transaction rollback on failure
try {
  db.transaction(() => {
    // Save answers
    // Calculate score
    // Update attempt
    // Create result
    // Generate certificate
  })();
} catch (error) {
  // All changes rolled back automatically
  return {
    success: false,
    error: {
      code: 'SUBMISSION_FAILED',
      message: 'Failed to submit exam. Please try again.'
    }
  };
}
```

## Testing Strategy

### Authentication Testing
- Test student login with student credentials
- Test admin login with admin credentials
- Test cross-role login rejection (student creds on admin endpoint)
- Test session expiration
- Test token validation

### Authorization Testing
- Test student accessing admin routes (should fail)
- Test admin accessing student routes (should fail)
- Test student accessing other student's data (should fail)
- Test admin accessing all data (should succeed)

### SQL Query Testing
- Test course enrollment filtering for exams
- Test result filtering by candidate_id
- Test question bank search with multiple filters
- Test exam assignment to multiple courses
- Test transaction rollback on submission failure

### Integration Testing
- Test complete exam creation flow with question bank
- Test exam assignment to courses
- Test student viewing only assigned exams
- Test exam submission with auto-grading
- Test certificate generation and download
- Test certificate access control

## UI/UX Design

### Visual Distinction

#### Student Interface
- **Color Theme**: Blue (#3B82F6 primary, #60A5FA secondary)
- **Logo**: Student icon with "Student Portal" text
- **Navigation**: Dashboard, My Exams, Results, Certificates
- **Header**: Shows student name and enrollment number

#### Admin Interface
- **Color Theme**: Purple/Indigo (#6366F1 primary, #818CF8 secondary)
- **Logo**: Admin icon with "Faculty Portal" text
- **Navigation**: Dashboard, Exams, Questions, Courses, Candidates, Analytics
- **Header**: Shows faculty name and role

### Landing Page
```
┌─────────────────────────────────────────┐
│     Exam Management System - VIT Pune   │
├─────────────────────────────────────────┤
│                                         │
│   Welcome to the Exam Portal           │
│                                         │
│   ┌──────────────┐  ┌──────────────┐  │
│   │   Student    │  │   Faculty    │  │
│   │   Login      │  │   Login      │  │
│   │   [Button]   │  │   [Button]   │  │
│   └──────────────┘  └──────────────┘  │
│                                         │
└─────────────────────────────────────────┘
```

### Exam Creation Interface (Admin)
```
┌─────────────────────────────────────────┐
│  Create New Exam                        │
├─────────────────────────────────────────┤
│  Basic Details:                         │
│  [Title] [Subject] [Duration] [Marks]   │
│                                         │
│  Assign to Courses:                     │
│  ☑ CS201 - DSA (Sem 3)                 │
│  ☑ CS201 - DSA (Sem 5)                 │
│  ☐ CS202 - DBMS (Sem 4)                │
│                                         │
│  Questions:                             │
│  ┌─────────────────────────────────┐   │
│  │ Question Bank  │ Selected (5)   │   │
│  ├─────────────────────────────────┤   │
│  │ [Search] [Filter by Subject]    │   │
│  │ ☐ Q1: What is...? (Easy, 2pts)  │   │
│  │ ☑ Q2: Explain... (Medium, 5pts) │   │
│  │ [+ Add New Question]            │   │
│  └─────────────────────────────────┘   │
│                                         │
│  [Save Draft] [Publish Exam]           │
└─────────────────────────────────────────┘
```

## Security Considerations

### SQL Injection Prevention
- Use parameterized queries for all user inputs
- Validate and sanitize all query parameters
- Use prepared statements with better-sqlite3

### Session Security
- Store JWT tokens in httpOnly cookies
- Set appropriate token expiration (24 hours)
- Invalidate tokens on logout
- Clean up expired sessions periodically

### Data Access Control
- Validate role at middleware level
- Validate data ownership at SQL query level
- Never trust client-side role information
- Log all authorization failures

### Certificate Security
- Store certificates outside public directory
- Validate ownership before serving files
- Use unique, non-guessable certificate numbers
- Include digital signature or hash for verification

## Performance Optimization

### Database Indexes
```sql
CREATE INDEX idx_course_enrollments_candidate ON course_enrollments(candidate_id);
CREATE INDEX idx_course_enrollments_course ON course_enrollments(course_id);
CREATE INDEX idx_exam_course_assignments_exam ON exam_course_assignments(exam_id);
CREATE INDEX idx_exam_course_assignments_course ON exam_course_assignments(course_id);
CREATE INDEX idx_sessions_role ON sessions(role);
```

### Query Optimization
- Use INNER JOIN instead of multiple queries
- Limit result sets with pagination
- Cache frequently accessed data (subjects, courses)
- Use transactions for multi-step operations

### File Storage
- Store certificates with organized directory structure: `/certificates/{year}/{month}/{certificate_id}.pdf`
- Implement lazy loading for certificate generation
- Cache generated PDFs to avoid regeneration

## Indian Context Implementation

### VIT Pune Courses (Sample Data)
```typescript
const sampleCourses = [
  { code: 'CS201-S3-2024', name: 'Data Structures and Algorithms', subject: 'CS201', semester: 3, department: 'CSE', academicYear: '2024-25' },
  { code: 'CS202-S4-2024', name: 'Database Management Systems', subject: 'CS202', semester: 4, department: 'CSE', academicYear: '2024-25' },
  { code: 'CS203-S3-2024', name: 'Object Oriented Programming', subject: 'CS203', semester: 3, department: 'CSE', academicYear: '2024-25' },
  { code: 'EC201-S3-2024', name: 'Logic Design', subject: 'EC201', semester: 3, department: 'ECE', academicYear: '2024-25' },
];
```

### Sample Enrollments
- Each student enrolled in 4-6 courses per semester
- Courses grouped by department and semester
- Faculty assigned as course instructors

### Certificate Format
```
╔════════════════════════════════════════╗
║     VISHWAKARMA INSTITUTE OF           ║
║          TECHNOLOGY, PUNE              ║
╠════════════════════════════════════════╣
║                                        ║
║        CERTIFICATE OF ACHIEVEMENT      ║
║                                        ║
║  This is to certify that               ║
║  [Student Name]                        ║
║  Enrollment No: [VITP2023CSE001]       ║
║                                        ║
║  has successfully completed            ║
║  [Exam Title]                          ║
║  Subject: [Subject Name]               ║
║                                        ║
║  Score: [85/100] (85%)                 ║
║  Grade: A                              ║
║                                        ║
║  Date: [DD/MM/YYYY]                    ║
║  Certificate No: [CERT-2024-001234]    ║
║                                        ║
║  [Digital Signature]                   ║
╚════════════════════════════════════════╝
```
