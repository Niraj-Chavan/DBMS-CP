# Admin API Endpoints

This directory contains all admin-specific API endpoints that require admin role authentication.

## Authentication

All endpoints require:
- Valid JWT token in `Authorization` header: `Bearer <token>`
- User role must be `admin`

## Endpoints

### 1. POST /api/admin/exams

Create a new exam with question selection from question bank and new questions.

**Request Body:**
```json
{
  "title": "Midterm Exam",
  "subjectId": 1,
  "description": "Midterm examination for Data Structures",
  "durationMinutes": 90,
  "passingMarks": 40,
  "scheduledDate": "2024-12-15T10:00:00Z",
  "status": "draft",
  "selectedQuestionIds": [1, 2, 3],
  "newQuestions": [
    {
      "questionText": "What is a binary tree?",
      "questionType": "short_answer",
      "correctAnswer": "A tree data structure where each node has at most two children",
      "difficulty": "medium",
      "marks": 5,
      "explanation": "Binary trees are fundamental data structures"
    }
  ],
  "courseIds": [1, 2]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "Midterm Exam",
    "totalMarks": 15,
    "questions": [...]
  },
  "message": "Exam created successfully"
}
```

**Features:**
- Automatically calculates total marks from selected and new questions
- Validates passing marks against total marks
- Creates new questions and adds them to question bank
- Associates questions with exam in correct order
- Assigns exam to specified courses
- All operations in a single transaction

---

### 2. POST /api/admin/exams/[id]/assign-courses

Assign an exam to one or more courses.

**Request Body:**
```json
{
  "courseIds": [1, 2, 3]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "examId": 1,
    "assignments": [
      {
        "id": 1,
        "code": "CS201-S3-2024",
        "name": "Data Structures - Sem 3",
        "semester": 3,
        "department": "CSE",
        "enrolled_students": 25
      }
    ]
  },
  "message": "Exam assigned to courses successfully"
}
```

**Features:**
- Validates exam and courses exist
- Uses INSERT OR IGNORE to prevent duplicate assignments
- Returns course details with enrollment counts
- Transaction-based for data consistency

---

### 3. GET /api/admin/questions

Get question bank with search and filter options.

**Query Parameters:**
- `subjectId` (optional): Filter by subject ID
- `difficulty` (optional): Filter by difficulty (easy, medium, hard)
- `questionType` (optional): Filter by type (mcq, true_false, short_answer)
- `search` (optional): Search in question text and explanation
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 20, max: 100): Items per page

**Example Request:**
```
GET /api/admin/questions?subjectId=1&difficulty=medium&page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "subjectId": 1,
      "subjectName": "Data Structures",
      "subjectCode": "CS201",
      "questionText": "What is the time complexity of binary search?",
      "questionType": "mcq",
      "options": ["O(n)", "O(log n)", "O(n^2)", "O(1)"],
      "correctAnswer": "O(log n)",
      "difficulty": "medium",
      "marks": 2,
      "explanation": "Binary search divides the search space in half each iteration",
      "createdAt": "2024-01-15T10:00:00Z",
      "updatedAt": "2024-01-15T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}
```

**Features:**
- Comprehensive filtering options
- Full-text search in question text and explanation
- Pagination support
- Includes subject information with each question
- Sorted by creation date (newest first)

---

### 4. GET /api/admin/courses/[id]/students

Get all students enrolled in a specific course.

**Example Request:**
```
GET /api/admin/courses/1/students
```

**Response:**
```json
{
  "success": true,
  "data": {
    "course": {
      "id": 1,
      "code": "CS201-S3-2024",
      "name": "Data Structures and Algorithms - Sem 3",
      "semester": 3,
      "department": "CSE",
      "academicYear": "2024-25",
      "subjectName": "Data Structures",
      "subjectCode": "CS201"
    },
    "students": [
      {
        "id": 1,
        "name": "Rahul Sharma",
        "email": "rahul.sharma@vit.edu",
        "enrollmentNumber": "VITP2023CSE001",
        "department": "CSE",
        "semester": 3,
        "phone": "+91-9876543210",
        "enrollmentDate": "2024-08-01",
        "status": "active",
        "enrolledAt": "2024-08-01T10:00:00Z"
      }
    ],
    "statistics": {
      "totalEnrolled": 25,
      "activeEnrolled": 23,
      "droppedEnrolled": 1,
      "completedEnrolled": 1
    }
  }
}
```

**Features:**
- Returns complete course information
- Lists all enrolled students with enrollment details
- Provides enrollment statistics by status
- Sorted by student name

---

### 5. GET /api/admin/analytics

Get comprehensive system-wide analytics and statistics.

**Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalCandidates": 150,
      "totalExams": 25,
      "publishedExams": 18,
      "totalQuestions": 500,
      "totalCourses": 12,
      "totalAttempts": 450,
      "completedAttempts": 420,
      "totalResults": 420,
      "passedResults": 380,
      "totalCertificates": 380
    },
    "examsByStatus": [
      { "status": "draft", "count": 5 },
      { "status": "published", "count": 18 },
      { "status": "archived", "count": 2 }
    ],
    "examsBySubject": [
      {
        "subjectId": 1,
        "subjectName": "Data Structures",
        "subjectCode": "CS201",
        "examCount": 8,
        "attemptCount": 120,
        "avgPercentage": 75.5
      }
    ],
    "performanceByDepartment": [
      {
        "department": "CSE",
        "studentCount": 80,
        "totalAttempts": 240,
        "totalResults": 230,
        "avgPercentage": 76.2,
        "passCount": 210,
        "failCount": 20
      }
    ],
    "performanceBySemester": [
      {
        "semester": 3,
        "studentCount": 50,
        "totalAttempts": 150,
        "totalResults": 145,
        "avgPercentage": 74.8,
        "passCount": 130,
        "failCount": 15
      }
    ],
    "questionStats": [
      { "difficulty": "easy", "count": 150, "avgMarks": 1.5 },
      { "difficulty": "medium", "count": 250, "avgMarks": 2.8 },
      { "difficulty": "hard", "count": 100, "avgMarks": 4.2 }
    ],
    "recentActivity": [
      {
        "attemptId": 450,
        "examTitle": "Final Exam - Data Structures",
        "candidateName": "Priya Patel",
        "enrollmentNumber": "VITP2023CSE045",
        "startTime": "2024-12-10T14:00:00Z",
        "endTime": "2024-12-10T15:30:00Z",
        "status": "submitted",
        "percentage": 85.5,
        "resultStatus": "pass"
      }
    ],
    "courseEnrollmentStats": [
      {
        "courseId": 1,
        "courseCode": "CS201-S3-2024",
        "courseName": "Data Structures - Sem 3",
        "semester": 3,
        "department": "CSE",
        "totalEnrollments": 25,
        "activeEnrollments": 23,
        "assignedExams": 5
      }
    ],
    "topPerformers": [
      {
        "candidateId": 15,
        "name": "Amit Kumar",
        "enrollmentNumber": "VITP2023CSE015",
        "department": "CSE",
        "semester": 3,
        "examsCompleted": 8,
        "avgPercentage": 92.5,
        "passCount": 8,
        "certificatesEarned": 8
      }
    ],
    "passFailRates": [
      {
        "date": "2024-12-10",
        "totalResults": 15,
        "passCount": 13,
        "failCount": 2,
        "avgPercentage": 76.8
      }
    ]
  }
}
```

**Features:**
- Comprehensive system overview statistics
- Exam distribution by status and subject
- Student performance by department and semester
- Question bank statistics by difficulty
- Recent exam activity (last 10 attempts)
- Top 10 courses by enrollment
- Top 10 performing students
- Pass/fail rate trends (last 30 days)
- All data aggregated using SQL queries for performance

---

## Error Responses

All endpoints return consistent error responses:

**401 Unauthorized:**
```json
{
  "success": false,
  "error": {
    "message": "Authentication required",
    "code": "UNAUTHORIZED"
  }
}
```

**403 Forbidden:**
```json
{
  "success": false,
  "error": {
    "message": "You do not have permission to access this resource",
    "code": "FORBIDDEN"
  }
}
```

**400 Bad Request:**
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [...]
  }
}
```

**404 Not Found:**
```json
{
  "success": false,
  "error": {
    "message": "Resource not found"
  }
}
```

**500 Internal Server Error:**
```json
{
  "success": false,
  "error": {
    "message": "Internal server error"
  }
}
```

## Requirements Mapping

These endpoints fulfill the following requirements from the spec:

- **Requirement 8.1, 8.2**: Admin can view and manage all system data
- **Requirement 11.1, 11.5**: Faculty can create exams and assign to courses
- **Requirement 12.1, 12.2**: Faculty can build exams from question bank
- **Requirement 15.1, 15.2, 15.3**: SQL-based queries for faculty data access

## Testing

Run the test script to verify all endpoints:

```bash
npx tsx scripts/test-admin-api.ts
```

The test script will:
1. Authenticate as admin
2. Test question bank retrieval with filters
3. Create an exam with selected and new questions
4. Assign exam to courses
5. Get course students
6. Retrieve system analytics

All tests should pass with proper authentication and data setup.
