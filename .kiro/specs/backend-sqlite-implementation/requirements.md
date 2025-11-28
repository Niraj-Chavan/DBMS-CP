# Requirements Document

## Introduction

This document specifies the requirements for implementing a functional backend system for an Exam and Certification Management System using SQLite database. The system will serve VIT Pune university context with Indian subjects (DSA, DBMS, OOPS, Data Science, Logic Design, Microprocessor) and support complete DBMS operations including authentication, exam management, question banks, candidate management, results processing, and certification generation.

## Glossary

- **Backend System**: The server-side application that handles API requests, business logic, and database operations
- **SQLite Database**: A lightweight, file-based relational database management system used for data persistence
- **API Endpoint**: A specific URL path that accepts HTTP requests and returns responses
- **Authentication System**: The mechanism for verifying user identity and managing sessions
- **Exam Module**: The component responsible for creating, managing, and conducting examinations
- **Question Bank**: A repository of questions organized by subject and difficulty level
- **Candidate**: A student or user who takes examinations
- **Result System**: The component that processes exam submissions and calculates scores
- **Certification Generator**: The module that creates PDF certificates for successful candidates
- **Session Management**: The mechanism for maintaining user login state across requests

## Requirements

### Requirement 1

**User Story:** As a system administrator, I want a complete database schema with all necessary tables, so that the system can store and manage all exam-related data efficiently.

#### Acceptance Criteria

1. THE Backend System SHALL create a SQLite database file with tables for users, candidates, exams, questions, results, certifications, and subjects
2. THE Backend System SHALL define foreign key relationships between tables to maintain referential integrity
3. THE Backend System SHALL include indexes on frequently queried columns to optimize performance
4. THE Backend System SHALL use appropriate data types for each column based on the data being stored
5. THE Backend System SHALL include timestamp fields for tracking record creation and modification

### Requirement 2

**User Story:** As a user, I want to authenticate with email and password, so that I can securely access the system.

#### Acceptance Criteria

1. WHEN a user submits valid credentials, THE Authentication System SHALL verify the credentials against the database and return a session token
2. WHEN a user submits invalid credentials, THE Authentication System SHALL return an error message without revealing whether the email or password was incorrect
3. THE Authentication System SHALL hash passwords using bcrypt before storing them in the database
4. THE Authentication System SHALL create a session record in the database when authentication succeeds
5. WHEN a user logs out, THE Authentication System SHALL invalidate the session token

### Requirement 3

**User Story:** As an administrator, I want to manage candidates with Indian names and VIT Pune context, so that the system reflects the actual university environment.

#### Acceptance Criteria

1. THE Backend System SHALL provide API endpoints to create, read, update, and delete candidate records
2. THE Backend System SHALL store candidate information including name, email, enrollment number, department, and semester
3. THE Backend System SHALL validate that enrollment numbers follow VIT Pune format
4. THE Backend System SHALL support filtering candidates by department and semester
5. THE Backend System SHALL return paginated results when listing candidates

### Requirement 4

**User Story:** As an administrator, I want to manage subjects including DSA, DBMS, OOPS, Data Science, Logic Design, and Microprocessor, so that exams can be organized by subject.

#### Acceptance Criteria

1. THE Backend System SHALL provide API endpoints to create, read, update, and delete subject records
2. THE Backend System SHALL store subject information including subject code, name, credits, and department
3. THE Backend System SHALL seed the database with the six specified Indian subjects on initialization
4. THE Backend System SHALL prevent deletion of subjects that have associated questions or exams
5. THE Backend System SHALL return all subjects sorted by subject code

### Requirement 5

**User Story:** As an administrator, I want to create and manage a question bank, so that I can build exams from a pool of questions.

#### Acceptance Criteria

1. THE Backend System SHALL provide API endpoints to create, read, update, and delete question records
2. THE Backend System SHALL store questions with text, options, correct answer, difficulty level, marks, and subject association
3. THE Backend System SHALL support multiple question types including multiple choice, true/false, and short answer
4. THE Backend System SHALL validate that each question has at least one correct answer
5. THE Backend System SHALL allow filtering questions by subject and difficulty level

### Requirement 6

**User Story:** As an administrator, I want to create exams with questions from the question bank, so that candidates can take structured assessments.

#### Acceptance Criteria

1. THE Backend System SHALL provide API endpoints to create, read, update, and delete exam records
2. THE Backend System SHALL store exam information including title, subject, duration, total marks, passing marks, and scheduled date
3. THE Backend System SHALL associate multiple questions with each exam through a junction table
4. THE Backend System SHALL calculate total marks automatically based on selected questions
5. THE Backend System SHALL prevent modification of exams that have already been taken by candidates

### Requirement 7

**User Story:** As a candidate, I want to take exams and submit my answers, so that my knowledge can be assessed.

#### Acceptance Criteria

1. WHEN a candidate starts an exam, THE Backend System SHALL create an exam attempt record with start time
2. THE Backend System SHALL provide an API endpoint to retrieve exam questions without revealing correct answers
3. WHEN a candidate submits answers, THE Backend System SHALL store the responses in the database
4. THE Backend System SHALL validate that submission occurs within the exam duration
5. THE Backend System SHALL prevent multiple submissions for the same exam attempt

### Requirement 8

**User Story:** As a system, I want to automatically evaluate exam submissions, so that results are calculated accurately and immediately.

#### Acceptance Criteria

1. WHEN an exam is submitted, THE Result System SHALL compare submitted answers with correct answers
2. THE Result System SHALL calculate the total score based on marks assigned to each question
3. THE Result System SHALL determine pass/fail status based on the passing marks threshold
4. THE Result System SHALL store the result record with score, percentage, status, and timestamp
5. THE Result System SHALL provide an API endpoint to retrieve results for a specific candidate or exam

### Requirement 9

**User Story:** As a candidate, I want to receive a certificate when I pass an exam, so that I have proof of my achievement.

#### Acceptance Criteria

1. WHEN a candidate passes an exam, THE Certification Generator SHALL create a certificate record in the database
2. THE Certification Generator SHALL generate a unique certificate number for each certificate
3. THE Certification Generator SHALL create a PDF certificate with candidate name, exam title, score, date, and VIT Pune branding
4. THE Certification Generator SHALL store the certificate file path in the database
5. THE Backend System SHALL provide an API endpoint to download certificates by certificate number

### Requirement 10

**User Story:** As a developer, I want all API endpoints to follow RESTful conventions, so that the API is predictable and easy to use.

#### Acceptance Criteria

1. THE Backend System SHALL use HTTP GET method for retrieving data
2. THE Backend System SHALL use HTTP POST method for creating new records
3. THE Backend System SHALL use HTTP PUT or PATCH method for updating existing records
4. THE Backend System SHALL use HTTP DELETE method for removing records
5. THE Backend System SHALL return appropriate HTTP status codes for success and error responses

### Requirement 11

**User Story:** As a developer, I want comprehensive error handling, so that issues can be diagnosed and resolved quickly.

#### Acceptance Criteria

1. WHEN a database error occurs, THE Backend System SHALL log the error details and return a generic error message to the client
2. WHEN validation fails, THE Backend System SHALL return specific error messages indicating which fields are invalid
3. THE Backend System SHALL handle foreign key constraint violations gracefully
4. THE Backend System SHALL return 404 status code when requested resources are not found
5. THE Backend System SHALL return 401 status code when authentication is required but not provided

### Requirement 12

**User Story:** As a system administrator, I want the database to be seeded with sample data, so that the system can be tested immediately after setup.

#### Acceptance Criteria

1. THE Backend System SHALL provide a seed script that populates the database with sample data
2. THE Backend System SHALL create at least 20 candidates with Indian names from various departments
3. THE Backend System SHALL create at least 50 questions across all six subjects
4. THE Backend System SHALL create at least 6 exams covering different subjects
5. THE Backend System SHALL create sample results and certificates for demonstration purposes
