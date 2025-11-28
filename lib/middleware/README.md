# Authentication Middleware

This directory contains authentication and authorization middleware for the exam management system.

## Overview

The authentication middleware provides:
- Session validation with JWT tokens
- Role-based access control (RBAC)
- SQL filter helpers for student data access
- Secure session management with role information

## Files

### `auth.middleware.ts`
Core authentication middleware with session validation and role guards.

### `sql-filter.ts`
SQL query helpers for implementing role-based data access at the database level.

## Usage

### Basic Authentication

Protect a route that requires any authenticated user:

```typescript
import { requireAuth } from '@/lib/middleware/auth.middleware';

export const GET = requireAuth(async (request, user) => {
  // user is guaranteed to be authenticated
  return NextResponse.json({ userId: user.id, role: user.role });
});
```

### Role-Based Access Control

Protect a route that requires specific roles:

```typescript
import { requireRole } from '@/lib/middleware/auth.middleware';

// Admin-only endpoint
export const GET = requireRole(['admin'], async (request, user) => {
  // user is guaranteed to be authenticated and have admin role
  return NextResponse.json({ message: 'Admin access granted' });
});

// Student-only endpoint
export const GET = requireRole(['student'], async (request, user) => {
  // user is guaranteed to be authenticated and have student role
  return NextResponse.json({ message: 'Student access granted' });
});
```

### Session with Candidate Information

For routes that need to apply SQL filters based on student data:

```typescript
import { requireRoleWithSession } from '@/lib/middleware/auth.middleware';
import { buildStudentExamFilter } from '@/lib/middleware/sql-filter';
import { getDatabase } from '@/lib/db';

export const GET = requireRoleWithSession(['student'], async (request, user) => {
  const db = getDatabase();
  
  // user.candidateId is available for students
  if (!user.candidateId) {
    return NextResponse.json(
      { success: false, error: 'Candidate record not found' },
      { status: 404 }
    );
  }
  
  // Apply SQL filter to show only student's exams
  const filter = buildStudentExamFilter(user.candidateId);
  const query = `
    SELECT DISTINCT e.id, e.title, e.description
    FROM exams e
    ${filter.joins}
    WHERE ${filter.where}
  `;
  
  const exams = db.prepare(query).all();
  return NextResponse.json({ success: true, data: exams });
});
```

### SQL Filter Helpers

#### Student Exam Filter
Filter exams based on course enrollment:

```typescript
import { buildStudentExamFilter } from '@/lib/middleware/sql-filter';

const filter = buildStudentExamFilter(candidateId);
const query = `
  SELECT DISTINCT e.id, e.title
  FROM exams e
  ${filter.joins}
  WHERE ${filter.where}
`;
```

#### Student Result Filter
Filter results to show only student's own results:

```typescript
import { buildStudentResultFilter } from '@/lib/middleware/sql-filter';

const whereClause = buildStudentResultFilter(candidateId);
const query = `
  SELECT r.id, r.marks_obtained, r.percentage
  FROM results r
  WHERE ${whereClause}
`;
```

#### Student Attempt Filter
Filter exam attempts to show only student's attempts:

```typescript
import { buildStudentAttemptFilter } from '@/lib/middleware/sql-filter';

const whereClause = buildStudentAttemptFilter(candidateId);
const query = `
  SELECT ea.id, ea.start_time, ea.status
  FROM exam_attempts ea
  WHERE ${whereClause}
`;
```

#### Student Certificate Filter
Filter certificates to show only student's certificates:

```typescript
import { buildStudentCertificateFilter } from '@/lib/middleware/sql-filter';

const whereClause = buildStudentCertificateFilter(candidateId);
const query = `
  SELECT cert.id, cert.certificate_number
  FROM certifications cert
  WHERE ${whereClause}
`;
```

#### Student Course Filter
Filter courses to show only enrolled courses:

```typescript
import { buildStudentCourseFilter } from '@/lib/middleware/sql-filter';

const filter = buildStudentCourseFilter(candidateId);
const query = `
  SELECT c.id, c.name, c.code
  FROM courses c
  ${filter.joins}
  WHERE ${filter.where}
`;
```

### Parameterized Queries

For better security, use parameterized query builders:

```typescript
import { buildStudentExamFilterParameterized } from '@/lib/middleware/sql-filter';

const filter = buildStudentExamFilterParameterized();
const query = `
  SELECT DISTINCT e.id, e.title
  FROM exams e
  ${filter.joins}
  WHERE ${filter.where}
`;

const exams = db.prepare(query).all(candidateId);
```

### Validation Helpers

#### Validate Candidate Ownership
Ensure a candidate record belongs to a user:

```typescript
import { validateCandidateOwnership } from '@/lib/middleware/sql-filter';
import { getDatabase } from '@/lib/db';

const db = getDatabase();
const isOwner = validateCandidateOwnership(db, userId, candidateId);

if (!isOwner) {
  return NextResponse.json(
    { success: false, error: 'Access denied' },
    { status: 403 }
  );
}
```

#### Get Candidate ID for User
Retrieve the candidate ID for a student user:

```typescript
import { getCandidateIdForUser } from '@/lib/middleware/sql-filter';
import { getDatabase } from '@/lib/db';

const db = getDatabase();
const candidateId = getCandidateIdForUser(db, userId);

if (!candidateId) {
  return NextResponse.json(
    { success: false, error: 'Candidate record not found' },
    { status: 404 }
  );
}
```

### Role Checking

Check user roles:

```typescript
import { isAdmin, isStudent } from '@/lib/middleware/sql-filter';

if (isAdmin(user.role)) {
  // Admin has unrestricted access
  const query = 'SELECT * FROM exams';
} else if (isStudent(user.role)) {
  // Student has filtered access
  const filter = buildStudentExamFilter(user.candidateId);
  const query = `SELECT * FROM exams e ${filter.joins} WHERE ${filter.where}`;
}
```

## Security Considerations

### SQL Injection Prevention
- Always use parameterized queries when possible
- The filter helpers use parameterized versions for better security
- Validate all user inputs before using in queries

### Session Security
- JWT tokens are stored in the sessions table with expiration
- Sessions include role information for validation
- Expired sessions are automatically rejected

### Data Access Control
- Students can only access their own data through SQL filters
- Admins have unrestricted access to all data
- Candidate ownership is validated at the database level

## Error Responses

### 401 Unauthorized
No valid session or token:
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

### 403 Forbidden
Wrong role or data ownership violation:
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to access this resource"
  }
}
```

## Testing

Run the authentication middleware tests:

```bash
npx tsx scripts/test-auth-middleware.ts
```

This will verify:
- Session validation with role information
- SQL filter generation
- Candidate ownership validation
- Role checking functions
- Parameterized query builders

## Requirements Covered

This implementation satisfies the following requirements:

- **6.1**: Session validation middleware function
- **6.2**: Role guard middleware (requireRole)
- **6.3**: Utility functions for session management
- **16.5**: SQL-based data access validation

## Next Steps

After implementing the authentication middleware, you can:
1. Create separate login APIs for students and admins (Task 4)
2. Implement student API endpoints with SQL filtering (Task 5)
3. Create admin API endpoints (Task 6)
4. Build student and admin UI pages (Tasks 9-10)
5. Add route protection (Task 11)
