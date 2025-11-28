# Student API Endpoints

This directory contains all API endpoints for student-specific functionality with role-based access control and SQL filtering.

## Authentication

All endpoints require:
- Valid JWT token in `Authorization: Bearer <token>` header
- User role must be `student`
- Token obtained from `/api/auth/student/login`

## Endpoints

### GET /api/student/exams
Lists all exams available to the authenticated student based on course enrollments.

**SQL Filtering:** Uses INNER JOIN with course enrollments to filter exams.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "Data Structures Midterm",
      "durationMinutes": 90,
      "totalMarks": 100,
      "passingMarks": 40,
      "subjectName": "Data Structures and Algorithms",
      "courseName": "Data Structures - Sem 3"
    }
  ]
}
```

---

### POST /api/student/exams/[id]/start
Starts an exam attempt for the authenticated student.

**Request Body:** None (empty object)

**Response:**
```json
{
  "success": true,
  "data": {
    "attempt": {
      "id": 1,
      "examId": 1,
      "startTime": "2024-03-15T09:00:00.000Z",
      "status": "in_progress"
    },
    "exam": {
      "id": 1,
      "title": "Data Structures Midterm",
      "durationMinutes": 90
    },
    "questions": [...]
  }
}
```

---

### POST /api/student/exams/[id]/submit
Submits exam answers with transaction-based processing.

**Request Body:**
```json
{
  "attemptId": 1,
  "answers": [
    {
      "questionId": 1,
      "answerText": "O(log n)"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "attemptId": 1,
    "examId": 1,
    "result": {
      "id": 1,
      "totalMarks": 100,
      "marksObtained": 85,
      "percentage": 85.0,
      "status": "pass",
      "grade": "A"
    },
    "certificate": {
      "id": 1,
      "certificateNumber": "VITP-CERT-2024-123456"
    }
  }
}
```

---

### GET /api/student/results
Lists all results for the authenticated student.

**SQL Filtering:** Filters by `candidate_id` matching the authenticated user.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "marksObtained": 85,
      "totalMarks": 100,
      "percentage": 85.0,
      "status": "pass",
      "grade": "A",
      "examTitle": "Data Structures Midterm",
      "certificateNumber": "VITP-CERT-2024-123456"
    }
  ]
}
```

---

### GET /api/student/certificates/[id]/download
Downloads certificate PDF for the authenticated student.

**Response:** PDF file with appropriate headers

**Headers:**
- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="<certificate_number>.pdf"`

---

## Security

### Role-Based Access Control
- All endpoints require `student` role
- Admin users cannot access student endpoints (403 Forbidden)
- Unauthenticated requests return 401 Unauthorized

### SQL-Based Filtering
- Exams filtered by course enrollment
- Results filtered by candidate_id
- Attempts validated for ownership
- Certificates validated for ownership

### Data Ownership
- Students can only access their own data
- Cross-student access blocked at SQL level
- Ownership validated before any operation

## Error Responses

### 401 Unauthorized
```json
{
  "success": false,
  "error": {
    "message": "Authentication required",
    "code": "UNAUTHORIZED"
  }
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": {
    "message": "You do not have permission to access this resource",
    "code": "FORBIDDEN"
  }
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": {
    "message": "Resource not found",
    "code": "NOT_FOUND"
  }
}
```

### 400 Validation Error
```json
{
  "success": false,
  "error": {
    "message": "Invalid request data",
    "code": "VALIDATION_ERROR"
  }
}
```

## Testing

See `scripts/test-student-endpoints-manual.md` for comprehensive testing guide.

Run automated tests:
```bash
npx tsx scripts/test-student-api.ts
```

## Implementation Details

- **Transaction Safety:** Exam submission uses database transactions
- **Automatic Grading:** Scores calculated by comparing answers with correct answers
- **Certificate Generation:** Automatic for passing exams
- **Parameterized Queries:** All SQL queries use parameters to prevent injection
- **Error Handling:** Comprehensive error handling with proper HTTP status codes
