# Design Document

## Overview

This design document outlines the architecture for a Next.js backend implementation using SQLite database for an Exam and Certification Management System. The system will use Next.js API routes for RESTful endpoints, better-sqlite3 for database operations, and PDFKit for certificate generation. The implementation follows a layered architecture with clear separation between API routes, business logic, and data access layers.

## Architecture

### Technology Stack

- **Framework**: Next.js 16 with App Router API routes
- **Database**: SQLite with better-sqlite3 driver
- **Authentication**: bcrypt for password hashing, JWT for session tokens
- **PDF Generation**: PDFKit for certificate creation
- **Validation**: Zod for request/response validation
- **TypeScript**: For type safety across the application

### Project Structure

```
├── app/
│   └── api/
│       ├── auth/
│       │   ├── login/route.ts
│       │   ├── logout/route.ts
│       │   └── session/route.ts
│       ├── candidates/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── subjects/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── questions/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── exams/
│       │   ├── route.ts
│       │   ├── [id]/route.ts
│       │   └── [id]/start/route.ts
│       ├── submissions/
│       │   └── route.ts
│       ├── results/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       └── certifications/
│           ├── route.ts
│           └── [id]/download/route.ts
├── lib/
│   ├── db/
│   │   ├── index.ts (database connection)
│   │   ├── schema.ts (table definitions)
│   │   ├── seed.ts (sample data)
│   │   └── migrations.ts (schema setup)
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── candidate.service.ts
│   │   ├── subject.service.ts
│   │   ├── question.service.ts
│   │   ├── exam.service.ts
│   │   ├── result.service.ts
│   │   └── certification.service.ts
│   ├── utils/
│   │   ├── validation.ts
│   │   ├── errors.ts
│   │   └── pdf-generator.ts
│   └── middleware/
│       └── auth.middleware.ts
└── data/
    ├── database.db (SQLite file)
    └── certificates/ (generated PDFs)
```

### Layered Architecture

1. **API Layer** (app/api/*): Handles HTTP requests, validation, and responses
2. **Service Layer** (lib/services/*): Contains business logic and orchestrates data operations
3. **Data Access Layer** (lib/db/*): Manages database connections and queries
4. **Utility Layer** (lib/utils/*): Provides helper functions for validation, errors, and PDF generation

## Components and Interfaces

### Database Schema

#### Users Table
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'faculty', 'student')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Candidates Table
```sql
CREATE TABLE candidates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  enrollment_number TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL,
  phone TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
```

#### Subjects Table
```sql
CREATE TABLE subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  credits INTEGER NOT NULL,
  department TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Questions Table
```sql
CREATE TABLE questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK(question_type IN ('mcq', 'true_false', 'short_answer')),
  options TEXT, -- JSON array for MCQ options
  correct_answer TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK(difficulty IN ('easy', 'medium', 'hard')),
  marks INTEGER NOT NULL DEFAULT 1,
  explanation TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);
```

#### Exams Table
```sql
CREATE TABLE exams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  subject_id INTEGER NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL,
  total_marks INTEGER NOT NULL,
  passing_marks INTEGER NOT NULL,
  scheduled_date DATETIME,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'archived')),
  created_by INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);
```

#### Exam Questions Junction Table
```sql
CREATE TABLE exam_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exam_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  question_order INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  UNIQUE(exam_id, question_id)
);
```

#### Exam Attempts Table
```sql
CREATE TABLE exam_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exam_id INTEGER NOT NULL,
  candidate_id INTEGER NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress', 'submitted', 'expired')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
);
```

#### Answers Table
```sql
CREATE TABLE answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  answer_text TEXT NOT NULL,
  is_correct BOOLEAN,
  marks_obtained INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  UNIQUE(attempt_id, question_id)
);
```

#### Results Table
```sql
CREATE TABLE results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER UNIQUE NOT NULL,
  candidate_id INTEGER NOT NULL,
  exam_id INTEGER NOT NULL,
  total_marks INTEGER NOT NULL,
  marks_obtained INTEGER NOT NULL,
  percentage REAL NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pass', 'fail')),
  grade TEXT,
  evaluated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);
```

#### Certifications Table
```sql
CREATE TABLE certifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  result_id INTEGER UNIQUE NOT NULL,
  candidate_id INTEGER NOT NULL,
  exam_id INTEGER NOT NULL,
  certificate_number TEXT UNIQUE NOT NULL,
  issue_date DATE NOT NULL,
  file_path TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (result_id) REFERENCES results(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);
```

#### Sessions Table
```sql
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### API Endpoints

#### Authentication
- `POST /api/auth/login` - Authenticate user and create session
- `POST /api/auth/logout` - Invalidate session
- `GET /api/auth/session` - Verify current session

#### Candidates
- `GET /api/candidates` - List all candidates (with pagination and filters)
- `POST /api/candidates` - Create new candidate
- `GET /api/candidates/[id]` - Get candidate details
- `PUT /api/candidates/[id]` - Update candidate
- `DELETE /api/candidates/[id]` - Delete candidate

#### Subjects
- `GET /api/subjects` - List all subjects
- `POST /api/subjects` - Create new subject
- `GET /api/subjects/[id]` - Get subject details
- `PUT /api/subjects/[id]` - Update subject
- `DELETE /api/subjects/[id]` - Delete subject

#### Questions
- `GET /api/questions` - List questions (with filters for subject, difficulty)
- `POST /api/questions` - Create new question
- `GET /api/questions/[id]` - Get question details
- `PUT /api/questions/[id]` - Update question
- `DELETE /api/questions/[id]` - Delete question

#### Exams
- `GET /api/exams` - List all exams
- `POST /api/exams` - Create new exam
- `GET /api/exams/[id]` - Get exam details
- `PUT /api/exams/[id]` - Update exam
- `DELETE /api/exams/[id]` - Delete exam
- `POST /api/exams/[id]/start` - Start exam attempt for candidate

#### Submissions
- `POST /api/submissions` - Submit exam answers

#### Results
- `GET /api/results` - List results (with filters)
- `GET /api/results/[id]` - Get specific result

#### Certifications
- `GET /api/certifications` - List certifications
- `GET /api/certifications/[id]/download` - Download certificate PDF

### Service Layer Interfaces

#### AuthService
```typescript
interface AuthService {
  login(email: string, password: string): Promise<{ token: string; user: User }>;
  logout(token: string): Promise<void>;
  verifySession(token: string): Promise<User | null>;
  hashPassword(password: string): Promise<string>;
  comparePassword(password: string, hash: string): Promise<boolean>;
}
```

#### CandidateService
```typescript
interface CandidateService {
  create(data: CreateCandidateDto): Promise<Candidate>;
  findAll(filters: CandidateFilters, pagination: Pagination): Promise<PaginatedResult<Candidate>>;
  findById(id: number): Promise<Candidate | null>;
  update(id: number, data: UpdateCandidateDto): Promise<Candidate>;
  delete(id: number): Promise<void>;
}
```

#### ExamService
```typescript
interface ExamService {
  create(data: CreateExamDto): Promise<Exam>;
  findAll(filters: ExamFilters): Promise<Exam[]>;
  findById(id: number): Promise<Exam | null>;
  update(id: number, data: UpdateExamDto): Promise<Exam>;
  delete(id: number): Promise<void>;
  startAttempt(examId: number, candidateId: number): Promise<ExamAttempt>;
  getExamQuestions(examId: number): Promise<Question[]>;
}
```

#### ResultService
```typescript
interface ResultService {
  evaluateSubmission(attemptId: number, answers: Answer[]): Promise<Result>;
  findByCandidate(candidateId: number): Promise<Result[]>;
  findByExam(examId: number): Promise<Result[]>;
  findById(id: number): Promise<Result | null>;
}
```

#### CertificationService
```typescript
interface CertificationService {
  generate(resultId: number): Promise<Certification>;
  findById(id: number): Promise<Certification | null>;
  generatePDF(certification: Certification): Promise<string>;
}
```

## Data Models

### TypeScript Interfaces

```typescript
interface User {
  id: number;
  email: string;
  role: 'admin' | 'faculty' | 'student';
  createdAt: Date;
  updatedAt: Date;
}

interface Candidate {
  id: number;
  userId?: number;
  name: string;
  email: string;
  enrollmentNumber: string;
  department: string;
  semester: number;
  phone?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Subject {
  id: number;
  code: string;
  name: string;
  credits: number;
  department: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Question {
  id: number;
  subjectId: number;
  questionText: string;
  questionType: 'mcq' | 'true_false' | 'short_answer';
  options?: string[];
  correctAnswer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  explanation?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Exam {
  id: number;
  title: string;
  subjectId: number;
  description?: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  scheduledDate?: Date;
  status: 'draft' | 'published' | 'archived';
  createdBy?: number;
  createdAt: Date;
  updatedAt: Date;
}

interface ExamAttempt {
  id: number;
  examId: number;
  candidateId: number;
  startTime: Date;
  endTime?: Date;
  status: 'in_progress' | 'submitted' | 'expired';
  createdAt: Date;
}

interface Answer {
  id: number;
  attemptId: number;
  questionId: number;
  answerText: string;
  isCorrect?: boolean;
  marksObtained?: number;
  createdAt: Date;
}

interface Result {
  id: number;
  attemptId: number;
  candidateId: number;
  examId: number;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  status: 'pass' | 'fail';
  grade?: string;
  evaluatedAt: Date;
}

interface Certification {
  id: number;
  resultId: number;
  candidateId: number;
  examId: number;
  certificateNumber: string;
  issueDate: Date;
  filePath: string;
  createdAt: Date;
}
```

## Error Handling

### Error Types

```typescript
class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational: boolean = true
  ) {
    super(message);
  }
}

class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`);
  }
}

class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(401, message);
  }
}

class DatabaseError extends AppError {
  constructor(message: string) {
    super(500, message, false);
  }
}
```

### Error Handling Middleware

All API routes will use try-catch blocks and return consistent error responses:

```typescript
{
  success: false,
  error: {
    message: string,
    code?: string,
    details?: any
  }
}
```

## Testing Strategy

### Unit Testing
- Test service layer functions with mocked database
- Test utility functions (validation, PDF generation)
- Test authentication logic

### Integration Testing
- Test API endpoints with test database
- Test database operations with actual SQLite
- Test end-to-end flows (exam creation → taking → evaluation → certification)

### Test Data
- Use seed data for consistent testing
- Create separate test database file
- Reset database between test suites

### Testing Tools
- Jest for unit tests
- Supertest for API testing
- better-sqlite3 in-memory mode for fast tests

## Indian Context Implementation

### VIT Pune Subjects
The system will be seeded with these subjects:
1. **CS201** - Data Structures and Algorithms (DSA) - 4 credits
2. **CS202** - Database Management Systems (DBMS) - 4 credits
3. **CS203** - Object Oriented Programming (OOPS) - 4 credits
4. **CS204** - Data Science Fundamentals - 3 credits
5. **EC201** - Logic Design - 3 credits
6. **EC202** - Microprocessor and Interfacing - 4 credits

### Indian Names Dataset
Sample candidates will use authentic Indian names:
- Male: Aarav Sharma, Arjun Patel, Rohan Gupta, Vivek Kumar, Aditya Singh, Karthik Reddy, Rahul Verma, Siddharth Joshi, Vikram Nair, Ankit Desai
- Female: Priya Iyer, Ananya Mehta, Diya Kapoor, Ishita Rao, Kavya Pillai, Neha Agarwal, Riya Malhotra, Sneha Kulkarni, Tanvi Shah, Pooja Menon

### Enrollment Number Format
VIT Pune format: `VITPYYYYDDDNNN`
- VITP: VIT Pune prefix
- YYYY: Year of admission
- DDD: Department code (CSE, ECE, MEC, CIV)
- NNN: Sequential number

Example: `VITP2023CSE001`

### Departments
- Computer Science and Engineering (CSE)
- Electronics and Communication Engineering (ECE)
- Mechanical Engineering (MEC)
- Civil Engineering (CIV)

### Certificate Design
Certificates will include:
- VIT Pune logo and header
- Certificate number
- Candidate name and enrollment number
- Exam title and subject
- Score and percentage
- Issue date
- Digital signature placeholder
- University seal
