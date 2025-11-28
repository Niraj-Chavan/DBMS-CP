# Candidate Management Module

This module provides complete CRUD operations for managing candidates in the VIT Pune Exam Management System.

## Files Created

### 1. Error Utilities (`lib/utils/errors.ts`)
Custom error classes for structured error handling:
- `AppError` - Base error class with HTTP status codes
- `ValidationError` - For request validation failures (400)
- `NotFoundError` - For missing resources (404)
- `UnauthorizedError` - For authentication failures (401)
- `DatabaseError` - For database operation failures (500)
- `ConflictError` - For duplicate/conflict errors (409)

### 2. Validation Utilities (`lib/utils/validation.ts`)
Zod schemas for request/response validation:
- **Enrollment Number Validation**: VIT Pune format `VITPYYYYDDDNNN`
  - VITP: VIT Pune prefix
  - YYYY: 4-digit year
  - DDD: Department code (CSE, ECE, MEC, CIV)
  - NNN: 3-digit sequential number
- **Department Validation**: Enum of CSE, ECE, MEC, CIV
- **Semester Validation**: Integer 1-8
- **Phone Validation**: 10-digit Indian mobile format
- **Pagination Schema**: Page and limit parameters
- **Filter Schema**: Department, semester, and search filters
- **Create/Update Schemas**: Complete candidate data validation

### 3. Candidate Service (`lib/services/candidate.service.ts`)
Business logic layer with the following methods:

#### CRUD Operations
- `create(data)` - Create new candidate with duplicate checking
- `findAll(filters, pagination)` - List candidates with filtering and pagination
- `findById(id)` - Get candidate by ID
- `findByEnrollmentNumber(enrollmentNumber)` - Get candidate by enrollment number
- `update(id, data)` - Update candidate with conflict checking
- `delete(id)` - Delete candidate (prevents deletion if exam attempts exist)

#### Additional Features
- `getStatsByDepartment()` - Get candidate count by department
- Automatic duplicate detection for email and enrollment number
- Pagination support with total count and page calculation
- Search functionality across name, email, and enrollment number
- Filter by department and semester

### 4. API Endpoints

#### `GET /api/candidates`
List all candidates with optional filtering and pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)
- `department` (optional): Filter by department (CSE, ECE, MEC, CIV)
- `semester` (optional): Filter by semester (1-8)
- `search` (optional): Search in name, email, or enrollment number

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "userId": null,
      "name": "Aarav Sharma",
      "email": "aarav.sharma@vitpune.ac.in",
      "enrollmentNumber": "VITP2023CSE001",
      "department": "CSE",
      "semester": 5,
      "phone": "+91-9876543210",
      "createdAt": "2024-11-28T10:00:00.000Z",
      "updatedAt": "2024-11-28T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 20,
    "totalPages": 2
  }
}
```

#### `POST /api/candidates`
Create a new candidate.

**Request Body:**
```json
{
  "name": "Test Student",
  "email": "test.student@vitpune.ac.in",
  "enrollmentNumber": "VITP2024CSE999",
  "department": "CSE",
  "semester": 1,
  "phone": "9876543299"
}
```

**Response:** (201 Created)
```json
{
  "success": true,
  "data": { /* candidate object */ },
  "message": "Candidate created successfully"
}
```

#### `GET /api/candidates/[id]`
Get a specific candidate by ID.

**Response:**
```json
{
  "success": true,
  "data": { /* candidate object */ }
}
```

#### `PUT /api/candidates/[id]`
Update a candidate (all fields optional).

**Request Body:**
```json
{
  "semester": 2,
  "phone": "9876543300"
}
```

**Response:**
```json
{
  "success": true,
  "data": { /* updated candidate object */ },
  "message": "Candidate updated successfully"
}
```

#### `DELETE /api/candidates/[id]`
Delete a candidate.

**Response:**
```json
{
  "success": true,
  "message": "Candidate deleted successfully"
}
```

**Note:** Deletion is prevented if the candidate has existing exam attempts.

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": {
    "message": "Error message",
    "details": { /* optional validation details */ }
  }
}
```

## Testing

Run the test script to verify functionality:
```bash
npx tsx scripts/test-candidate-api.ts
```

The test script validates:
- Listing candidates with pagination
- Filtering by department and semester
- Searching candidates
- Getting candidate by ID and enrollment number
- Creating, updating, and deleting candidates
- Enrollment number format validation
- Department statistics

## Requirements Satisfied

This implementation satisfies the following requirements from the specification:

- **3.1**: API endpoints for CRUD operations
- **3.2**: Storage of candidate information (name, email, enrollment, department, semester, phone)
- **3.3**: VIT Pune enrollment number format validation
- **3.4**: Filtering by department and semester
- **3.5**: Paginated results for candidate listing
- **10.1-10.5**: RESTful API conventions (GET, POST, PUT, DELETE with appropriate status codes)

## VIT Pune Context

The module is specifically designed for VIT Pune with:
- Enrollment number format: `VITPYYYYDDDNNN`
- Departments: CSE, ECE, MEC, CIV
- Indian phone number validation (10 digits starting with 6-9)
- Email domain: @vitpune.ac.in
- Semester range: 1-8
