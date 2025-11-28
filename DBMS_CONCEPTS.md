# Database Management System Concepts

## Overview

This document explains the database design, relationships, and DBMS concepts used in the Exam Management System.

## Database Technology

**SQLite** with **better-sqlite3** driver
- Lightweight, serverless database
- ACID compliant
- Perfect for embedded applications
- No separate server process needed

## Schema Design

### Entity-Relationship Model

```
Users (1) ──────── (1) Candidates
  │                      │
  │                      │
  │                      └──── (M) Course Enrollments ──── (1) Courses
  │                                                              │
  │                                                              │
  └──── (M) Sessions                                            │
                                                                 │
Subjects (1) ──── (M) Questions                                 │
    │                   │                                        │
    │                   │                                        │
    └──── (M) Courses ──┴──── (M) Exam Questions ──── (1) Exams ┘
                                                          │
                                                          │
                                                          └──── (M) Exam Attempts ──── (1) Results ──── (1) Certifications
```

## Tables

### 1. Users
**Purpose**: Authentication and role management

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'faculty', 'student')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

**Concepts**:
- Primary Key: `id` (auto-increment)
- Unique Constraint: `email`
- Check Constraint: `role` must be one of three values
- Default Values: Timestamps

### 2. Candidates
**Purpose**: Student information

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
)
```

**Concepts**:
- Foreign Key: `user_id` references `users(id)`
- ON DELETE SET NULL: If user deleted, candidate remains but user_id becomes NULL
- Multiple Unique Constraints: `email` and `enrollment_number`

### 3. Subjects
**Purpose**: Academic subjects/courses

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
)
```

**Concepts**:
- Natural Key: `code` (unique identifier)
- Surrogate Key: `id` (system-generated)

### 4. Courses
**Purpose**: Course offerings per semester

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
)
```

**Concepts**:
- Multiple Foreign Keys
- ON DELETE CASCADE: If subject deleted, courses are deleted
- ON DELETE SET NULL: If faculty deleted, course remains

### 5. Course Enrollments
**Purpose**: Student-course relationships

```sql
CREATE TABLE course_enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL,
  candidate_id INTEGER NOT NULL,
  enrollment_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' 
    CHECK(status IN ('active', 'dropped', 'completed')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  UNIQUE(course_id, candidate_id)
)
```

**Concepts**:
- Junction Table (Many-to-Many relationship)
- Composite Unique Constraint: `(course_id, candidate_id)`
- Prevents duplicate enrollments

### 6. Questions
**Purpose**: Question bank

```sql
CREATE TABLE questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL 
    CHECK(question_type IN ('mcq', 'true_false', 'short_answer')),
  options TEXT,  -- JSON array for MCQ options
  correct_answer TEXT NOT NULL,
  difficulty TEXT NOT NULL 
    CHECK(difficulty IN ('easy', 'medium', 'hard')),
  marks INTEGER NOT NULL DEFAULT 1,
  explanation TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
)
```

**Concepts**:
- JSON Storage: `options` field stores JSON array
- Multiple Check Constraints
- Default Value: `marks = 1`

### 7. Exams
**Purpose**: Exam definitions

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
  status TEXT NOT NULL DEFAULT 'draft' 
    CHECK(status IN ('draft', 'published', 'archived')),
  created_by INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
)
```

**Concepts**:
- Audit Fields: `created_by`, `created_at`, `updated_at`
- Status Management: Draft → Published → Archived

### 8. Exam Questions
**Purpose**: Questions in each exam

```sql
CREATE TABLE exam_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exam_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  question_order INTEGER NOT NULL,
  marks INTEGER NOT NULL,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  UNIQUE(exam_id, question_id),
  UNIQUE(exam_id, question_order)
)
```

**Concepts**:
- Junction Table with Additional Attributes
- Multiple Unique Constraints
- Ordering: `question_order` for display sequence

### 9. Exam Course Assignments
**Purpose**: Assign exams to courses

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
)
```

**Concepts**:
- Many-to-Many with Audit Trail
- Tracks who assigned and when

### 10. Exam Attempts
**Purpose**: Student exam sessions

```sql
CREATE TABLE exam_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exam_id INTEGER NOT NULL,
  candidate_id INTEGER NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME,
  status TEXT NOT NULL DEFAULT 'in_progress' 
    CHECK(status IN ('in_progress', 'submitted', 'timed_out')),
  answers TEXT,  -- JSON object
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
)
```

**Concepts**:
- Session Management
- JSON Storage: `answers` field
- Time Tracking: `start_time`, `end_time`
- Status Transitions: in_progress → submitted/timed_out

### 11. Results
**Purpose**: Exam results and grades

```sql
CREATE TABLE results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER UNIQUE NOT NULL,
  marks_obtained REAL NOT NULL,
  total_marks INTEGER NOT NULL,
  percentage REAL NOT NULL,
  grade TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pass', 'fail')),
  evaluated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE
)
```

**Concepts**:
- One-to-One Relationship: `attempt_id` is UNIQUE
- Calculated Fields: `percentage`, `grade`
- Immutable: Results don't change after creation

### 12. Certifications
**Purpose**: Generated certificates

```sql
CREATE TABLE certifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  result_id INTEGER UNIQUE NOT NULL,
  certificate_number TEXT UNIQUE NOT NULL,
  issued_date DATE NOT NULL,
  pdf_path TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (result_id) REFERENCES results(id) ON DELETE CASCADE
)
```

**Concepts**:
- One-to-One Relationship with Results
- Unique Certificate Numbers
- File Path Storage

### 13. Sessions
**Purpose**: User authentication sessions

```sql
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
)
```

**Concepts**:
- Session Management
- Token-based Authentication
- Expiration Tracking

## Relationships

### One-to-One (1:1)
- `users` ↔ `candidates`
- `exam_attempts` ↔ `results`
- `results` ↔ `certifications`

### One-to-Many (1:M)
- `subjects` → `courses`
- `subjects` → `questions`
- `courses` → `course_enrollments`
- `candidates` → `course_enrollments`
- `exams` → `exam_attempts`
- `candidates` → `exam_attempts`

### Many-to-Many (M:N)
- `courses` ↔ `candidates` (via `course_enrollments`)
- `exams` ↔ `questions` (via `exam_questions`)
- `exams` ↔ `courses` (via `exam_course_assignments`)

## DBMS Concepts Applied

### 1. Normalization
**3rd Normal Form (3NF)**
- No transitive dependencies
- All non-key attributes depend on primary key
- Minimal data redundancy

### 2. Referential Integrity
- Foreign Key Constraints
- ON DELETE CASCADE: Child records deleted with parent
- ON DELETE SET NULL: Reference nullified, record remains

### 3. Data Integrity
- **Entity Integrity**: Primary keys (NOT NULL, UNIQUE)
- **Domain Integrity**: CHECK constraints, data types
- **Referential Integrity**: Foreign keys
- **User-defined Integrity**: Business rules in constraints

### 4. Constraints

**Primary Key**
```sql
id INTEGER PRIMARY KEY AUTOINCREMENT
```

**Foreign Key**
```sql
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
```

**Unique**
```sql
email TEXT UNIQUE NOT NULL
```

**Check**
```sql
CHECK(role IN ('admin', 'faculty', 'student'))
```

**Default**
```sql
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
```

**Not Null**
```sql
name TEXT NOT NULL
```

### 5. Indexing
Automatic indexes on:
- Primary Keys
- Unique Constraints
- Foreign Keys

### 6. Transactions
All database operations use transactions:
```typescript
db.transaction(() => {
  // Multiple operations
  // All succeed or all fail
})();
```

### 7. ACID Properties

**Atomicity**: Transactions are all-or-nothing
**Consistency**: Database remains in valid state
**Isolation**: Concurrent transactions don't interfere
**Durability**: Committed changes persist

## Query Patterns

### Simple Select
```sql
SELECT * FROM users WHERE email = ?
```

### Join Query
```sql
SELECT c.name, co.code
FROM candidates c
INNER JOIN course_enrollments ce ON c.id = ce.candidate_id
INNER JOIN courses co ON ce.course_id = co.id
WHERE c.id = ?
```

### Aggregate Query
```sql
SELECT 
  department,
  COUNT(*) as student_count,
  AVG(semester) as avg_semester
FROM candidates
GROUP BY department
```

### Subquery
```sql
SELECT * FROM exams
WHERE id IN (
  SELECT exam_id FROM exam_course_assignments
  WHERE course_id = ?
)
```

## Performance Optimization

### 1. Prepared Statements
```typescript
const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
const user = stmt.get(userId);
```

### 2. Batch Operations
```typescript
const insert = db.prepare('INSERT INTO ... VALUES (?, ?)');
for (const item of items) {
  insert.run(item.a, item.b);
}
```

### 3. Transactions for Bulk Operations
```typescript
db.transaction(() => {
  for (const item of items) {
    insert.run(item.a, item.b);
  }
})();
```

## Security

### 1. SQL Injection Prevention
✅ **Use Parameterized Queries**
```typescript
db.prepare('SELECT * FROM users WHERE email = ?').get(email);
```

❌ **Never Concatenate**
```typescript
// DANGEROUS!
db.prepare(`SELECT * FROM users WHERE email = '${email}'`);
```

### 2. Password Security
- Passwords hashed with bcrypt
- Never stored in plain text
- Salt automatically generated

### 3. Access Control
- Role-based permissions
- Middleware checks on all routes
- JWT token validation

## Backup and Recovery

### Backup
```bash
sqlite3 data/exam-system.db ".backup backup.db"
```

### Restore
```bash
sqlite3 data/exam-system.db ".restore backup.db"
```

## Database Migrations

For schema changes:
1. Create migration script
2. Test on development database
3. Backup production database
4. Apply migration
5. Verify data integrity

## Conclusion

This database design follows DBMS best practices:
- ✅ Normalized to 3NF
- ✅ Referential integrity enforced
- ✅ ACID compliance
- ✅ Secure against SQL injection
- ✅ Optimized for performance
- ✅ Scalable architecture

The schema supports all system requirements while maintaining data integrity and security.
