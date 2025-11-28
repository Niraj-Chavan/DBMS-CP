# Requirements Document

## Introduction

This feature implements a complete separation between student and admin (faculty) user experiences in the exam management system. The system will have two distinct authentication flows, separate interfaces, and role-specific functionality. Students will access exam-taking features while admins will manage exams, questions, and view analytics.

## Glossary

- **System**: The exam management application
- **Student**: A user with the role "student" who takes exams and views their results
- **Admin**: A user with the role "admin" (faculty) who creates and manages exams, questions, and views analytics
- **Auth Flow**: The authentication and authorization process including login, session management, and access control
- **Student Interface**: The frontend pages and APIs accessible only to students
- **Admin Interface**: The frontend pages and APIs accessible only to admins
- **Role-Based Access Control (RBAC)**: The mechanism that restricts system access based on user roles
- **Session**: An authenticated user's active connection to the system
- **Protected Route**: A page or API endpoint that requires authentication and specific role permissions
- **Course**: An academic course that groups students and exams together
- **Question Bank**: A repository of questions that faculty can reuse across multiple exams
- **Exam Assignment**: The process of linking an exam to specific students through course enrollment
- **Certificate**: A PDF document generated upon exam completion showing student performance
- **SQL Access Control**: Database-level queries that filter data based on user roles and relationships

## Requirements

### Requirement 1

**User Story:** As a student, I want to log in through a student-specific authentication flow, so that I can access only student-relevant features without seeing admin functionality

#### Acceptance Criteria

1. WHEN a user navigates to the student login page, THE System SHALL display a student-specific login form with email and password fields
2. WHEN a student submits valid credentials, THE System SHALL authenticate the user and create a session with role "student"
3. WHEN a student attempts to access an admin route, THE System SHALL redirect the user to the student dashboard with an error message
4. THE System SHALL store the user role in the session and validate it on every protected request
5. WHEN a student logs out, THE System SHALL destroy the session and redirect to the student login page

### Requirement 2

**User Story:** As an admin (faculty member), I want to log in through an admin-specific authentication flow, so that I can access administrative features without interference from student functionality

#### Acceptance Criteria

1. WHEN a user navigates to the admin login page, THE System SHALL display an admin-specific login form with email and password fields
2. WHEN an admin submits valid credentials, THE System SHALL authenticate the user and create a session with role "admin"
3. WHEN an admin attempts to access a student route, THE System SHALL redirect the user to the admin dashboard with an error message
4. THE System SHALL store the user role in the session and validate it on every protected request
5. WHEN an admin logs out, THE System SHALL destroy the session and redirect to the admin login page

### Requirement 3

**User Story:** As a student, I want to access a student-specific interface, so that I can view available exams, take exams, and see my results without confusion from admin features

#### Acceptance Criteria

1. THE System SHALL provide a student dashboard at "/student/dashboard" that displays available exams and recent results
2. THE System SHALL provide student-specific routes for exam taking at "/student/exams/[id]/take"
3. THE System SHALL provide a student results page at "/student/results" showing only the logged-in student's results
4. THE System SHALL display student-appropriate navigation with links to dashboard, exams, and results
5. WHEN a student accesses any student route, THE System SHALL verify the user has role "student" before rendering the page

### Requirement 4

**User Story:** As an admin, I want to access an admin-specific interface, so that I can manage exams, questions, candidates, and view system-wide analytics

#### Acceptance Criteria

1. THE System SHALL provide an admin dashboard at "/admin/dashboard" that displays system statistics and management options
2. THE System SHALL provide admin-specific routes for exam management at "/admin/exams"
3. THE System SHALL provide admin-specific routes for question management at "/admin/questions"
4. THE System SHALL provide admin-specific routes for candidate management at "/admin/candidates"
5. THE System SHALL provide an analytics page at "/admin/analytics" showing system-wide performance metrics
6. WHEN an admin accesses any admin route, THE System SHALL verify the user has role "admin" before rendering the page

### Requirement 5

**User Story:** As a system administrator, I want API endpoints to be protected by role-based access control, so that students and admins can only access data appropriate to their roles

#### Acceptance Criteria

1. THE System SHALL protect all student-specific API endpoints with middleware that verifies role "student"
2. THE System SHALL protect all admin-specific API endpoints with middleware that verifies role "admin"
3. WHEN an unauthorized user attempts to access a protected API endpoint, THE System SHALL return HTTP status 403 with an error message
4. THE System SHALL allow students to access only their own exam attempts and results through APIs
5. THE System SHALL allow admins to access all exam attempts, results, and management APIs

### Requirement 6

**User Story:** As a developer, I want reusable authentication middleware, so that role-based access control can be consistently applied across all routes

#### Acceptance Criteria

1. THE System SHALL provide a middleware function that validates user authentication status
2. THE System SHALL provide a middleware function that validates user role matches required role
3. THE System SHALL provide utility functions to get the current user session with role information
4. THE System SHALL provide a consistent error response format for authentication and authorization failures
5. THE System SHALL log authentication and authorization failures for security monitoring

### Requirement 7

**User Story:** As a student, I want to see only my own data, so that my exam attempts and results remain private

#### Acceptance Criteria

1. WHEN a student requests their exam attempts, THE System SHALL return only attempts where the candidate_id matches the logged-in student
2. WHEN a student requests their results, THE System SHALL return only results where the candidate_id matches the logged-in student
3. THE System SHALL prevent students from accessing other students' data through API manipulation
4. THE System SHALL validate candidate_id against the session user_id on all student data requests
5. WHEN a student attempts to access another student's data, THE System SHALL return HTTP status 403

### Requirement 8

**User Story:** As an admin, I want to view and manage all system data, so that I can perform administrative tasks and generate reports

#### Acceptance Criteria

1. WHEN an admin requests exam data, THE System SHALL return all exams in the system
2. WHEN an admin requests candidate data, THE System SHALL return all candidates with their exam statistics
3. WHEN an admin requests results data, THE System SHALL return all results with filtering options
4. THE System SHALL allow admins to create, update, and delete exams, questions, and candidates
5. THE System SHALL provide admins with analytics endpoints that aggregate data across all users

### Requirement 9

**User Story:** As a user, I want clear visual distinction between student and admin interfaces, so that I immediately understand which system I am using

#### Acceptance Criteria

1. THE System SHALL use distinct color schemes for student interface (blue theme) and admin interface (purple/indigo theme)
2. THE System SHALL display different logos or branding elements for student and admin interfaces
3. THE System SHALL show role-specific navigation menus with appropriate links
4. THE System SHALL display the current user's name and role in the interface header
5. THE System SHALL use different page titles and headings that clearly indicate student vs admin context

### Requirement 10

**User Story:** As a system administrator, I want the root path to redirect users appropriately, so that users land on the correct interface based on their authentication status

#### Acceptance Criteria

1. WHEN an unauthenticated user visits the root path "/", THE System SHALL display a landing page with options to login as student or admin
2. WHEN an authenticated student visits the root path "/", THE System SHALL redirect to "/student/dashboard"
3. WHEN an authenticated admin visits the root path "/", THE System SHALL redirect to "/admin/dashboard"
4. THE System SHALL provide clear call-to-action buttons on the landing page for both login types
5. THE System SHALL include a brief description of the system purpose on the landing page

### Requirement 11

**User Story:** As a faculty member, I want to create exams and assign them to students enrolled in specific courses, so that only relevant students can access and take the exam

#### Acceptance Criteria

1. WHEN a faculty member creates an exam, THE System SHALL allow selection of one or more courses to assign the exam to
2. THE System SHALL use SQL JOIN queries to retrieve only students enrolled in the selected courses
3. WHEN a student views available exams, THE System SHALL use SQL queries with course enrollment filters to show only exams assigned to their courses
4. THE System SHALL store exam-course relationships in a junction table for many-to-many associations
5. WHEN a faculty member views exam assignments, THE System SHALL display the list of courses and enrolled student count for each exam

### Requirement 12

**User Story:** As a faculty member, I want to build exams by selecting questions from a question bank and adding new questions, so that I can efficiently create comprehensive exams

#### Acceptance Criteria

1. WHEN a faculty member creates or edits an exam, THE System SHALL display a question bank interface showing all available questions with search and filter options
2. THE System SHALL allow faculty to select multiple existing questions from the question bank to add to the exam
3. THE System SHALL allow faculty to create new questions directly within the exam creation interface
4. THE System SHALL save newly created questions to both the exam and the question bank for future reuse
5. THE System SHALL display selected questions with options to reorder, edit, or remove them from the exam

### Requirement 13

**User Story:** As a student, I want to successfully submit my completed exam, so that my answers are saved and graded

#### Acceptance Criteria

1. WHEN a student clicks the submit button, THE System SHALL validate that all required questions have been answered
2. WHEN a student submits an exam, THE System SHALL save all answers to the database with a transaction to ensure data integrity
3. WHEN exam submission is successful, THE System SHALL calculate the score by comparing answers with correct answers
4. WHEN exam submission is successful, THE System SHALL update the exam attempt status to "completed" and store the final score
5. WHEN exam submission fails, THE System SHALL display a clear error message and allow the student to retry submission

### Requirement 14

**User Story:** As a student, I want to download my exam certificate after completion, so that I have proof of my achievement

#### Acceptance Criteria

1. WHEN a student completes an exam, THE System SHALL automatically generate a PDF certificate with student name, exam title, score, and completion date
2. WHEN a student views their results, THE System SHALL display a download button for each completed exam certificate
3. WHEN a student clicks the download button, THE System SHALL serve the PDF certificate file with appropriate headers for download
4. THE System SHALL store generated certificates in a secure location accessible only to the certificate owner
5. THE System SHALL include institution branding and digital signature elements on the certificate

### Requirement 15

**User Story:** As a faculty member, I want to access all system data through SQL-based queries, so that I can view comprehensive analytics and manage all resources

#### Acceptance Criteria

1. WHEN a faculty member requests exam data, THE System SHALL use SQL queries without student-specific filters to return all exams
2. WHEN a faculty member requests student performance data, THE System SHALL use SQL JOIN queries across candidates, exam_attempts, and results tables
3. THE System SHALL use SQL aggregate functions (COUNT, AVG, SUM) to calculate system-wide statistics for faculty dashboards
4. THE System SHALL allow faculty to filter and sort data using SQL WHERE and ORDER BY clauses through API query parameters
5. THE System SHALL use SQL transactions when faculty performs create, update, or delete operations to maintain data consistency

### Requirement 16

**User Story:** As a student, I want to access only my relevant course exams and personal data through SQL-based filtering, so that I see a personalized and secure experience

#### Acceptance Criteria

1. WHEN a student requests available exams, THE System SHALL use SQL queries with INNER JOIN on course enrollments to filter exams
2. WHEN a student requests their results, THE System SHALL use SQL WHERE clauses filtering by candidate_id matching the session user
3. THE System SHALL use SQL JOIN queries to retrieve student's course information and associated exams in a single query
4. THE System SHALL prevent SQL injection by using parameterized queries for all student data access
5. WHEN a student attempts to access data, THE System SHALL validate ownership at the SQL query level before returning results
