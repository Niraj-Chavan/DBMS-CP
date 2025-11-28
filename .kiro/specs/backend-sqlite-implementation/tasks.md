# Implementation Plan

- [x] 1. Install dependencies and setup database infrastructure





  - Install better-sqlite3, bcrypt, jsonwebtoken, pdfkit, and zod packages
  - Create database directory structure and initialization files
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_






- [ ] 2. Create database schema and connection utilities

  - [x] 2.1 Implement database connection module with better-sqlite3

    - Create lib/db/index.ts with singleton database connection

    - Add connection pooling and error handling
    - _Requirements: 1.1_

  
  - [x] 2.2 Define complete database schema with all tables






    - Create lib/db/schema.ts with SQL CREATE TABLE statements for all 11 tables
    - Include foreign keys, indexes, and constraints

    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  
  - [ ] 2.3 Implement database migration system
    - Create lib/db/migrations.ts to execute schema creation
    - Add version tracking and idempotent migrations

    - _Requirements: 1.1_

- [ ] 3. Create seed data with Indian context

  - [x] 3.1 Implement seed script for VIT Pune subjects

    - Create lib/db/seed.ts with 6 Indian subjects (DSA, DBMS, OOPS, Data Science, Logic Design, Microprocessor)
    - Use proper subject codes and credit hours
    - _Requirements: 4.3, 12.1, 12.4_
  






  - [ ] 3.2 Generate seed data for candidates with Indian names
    - Add 20+ candidates with authentic Indian names
    - Use VIT Pune enrollment number format (VITPYYYYDDDNNN)


    - Distribute across CSE, ECE, MEC, CIV departments
    - _Requirements: 12.1, 12.2_
  
  - [x] 3.3 Create question bank seed data

    - Add 50+ questions across all 6 subjects



    - Include MCQ, true/false, and short answer types
    - Vary difficulty levels (easy, medium, hard)


    - _Requirements: 5.1, 5.2, 5.3, 12.1, 12.3_
  
  - [ ] 3.4 Generate sample exams, attempts, and results
    - Create 6+ exams covering different subjects


    - Add sample exam attempts and results
    - Generate sample certifications for passed exams



    - _Requirements: 12.1, 12.4, 12.5_



- [ ] 4. Implement authentication service and API



  - [x] 4.1 Create authentication service with bcrypt and JWT


    - Implement lib/services/auth.service.ts with login, logout, session verification
    - Add password hashing and comparison functions


    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  
  - [ ] 4.2 Build authentication API endpoints
    - Create app/api/auth/login/route.ts for user login


    - Create app/api/auth/logout/route.ts for session invalidation
    - Create app/api/auth/session/route.ts for session verification



    - _Requirements: 2.1, 2.2, 2.5_


  
  - [ ] 4.3 Implement authentication middleware
    - Create lib/middleware/auth.middleware.ts to verify tokens
    - Add helper to extract user from request
    - _Requirements: 2.1, 11.5_



- [ ] 5. Build candidate management module



  - [ ] 5.1 Create candidate service layer
    - Implement lib/services/candidate.service.ts with CRUD operations



    - Add pagination and filtering by department/semester


    - Validate VIT Pune enrollment number format
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  
  - [ ] 5.2 Implement candidate API endpoints
    - Create app/api/candidates/route.ts for list and create operations


    - Create app/api/candidates/[id]/route.ts for get, update, delete operations
    - Add request validation with Zod schemas
    - _Requirements: 3.1, 3.5, 10.1, 10.2, 10.3, 10.4, 10.5_

- [ ] 6. Implement subject management module



  - [x] 6.1 Create subject service layer



    - Implement lib/services/subject.service.ts with CRUD operations


    - Add validation to prevent deletion of subjects with dependencies
    - _Requirements: 4.1, 4.2, 4.4, 4.5_
  
  - [x] 6.2 Build subject API endpoints


    - Create app/api/subjects/route.ts for list and create operations
    - Create app/api/subjects/[id]/route.ts for get, update, delete operations
    - _Requirements: 4.1, 4.5, 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 7. Create question bank management module





  - [ ] 7.1 Implement question service layer
    - Create lib/services/question.service.ts with CRUD operations


    - Add filtering by subject and difficulty level
    - Validate question structure and correct answers
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_


  
  - [ ] 7.2 Build question API endpoints
    - Create app/api/questions/route.ts for list and create operations


    - Create app/api/questions/[id]/route.ts for get, update, delete operations
    - Handle JSON options for MCQ questions



    - _Requirements: 5.1, 5.5, 10.1, 10.2, 10.3, 10.4, 10.5_



- [ ] 8. Develop exam management module

  - [x] 8.1 Create exam service layer


    - Implement lib/services/exam.service.ts with CRUD operations
    - Add logic to associate questions with exams via junction table
    - Calculate total marks automatically from selected questions


    - Prevent modification of exams with attempts
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 8.2 Implement exam API endpoints


    - Create app/api/exams/route.ts for list and create operations
    - Create app/api/exams/[id]/route.ts for get, update, delete operations
    - _Requirements: 6.1, 10.1, 10.2, 10.3, 10.4, 10.5_


  
  - [ ] 8.3 Build exam attempt functionality
    - Create app/api/exams/[id]/start/route.ts to initiate exam attempts


    - Return exam questions without revealing correct answers
    - Create exam attempt record with start time
    - _Requirements: 7.1, 7.2_







- [ ] 9. Implement exam submission and evaluation system

  - [ ] 9.1 Create submission API endpoint
    - Build app/api/submissions/route.ts to accept exam answers
    - Validate submission is within exam duration
    - Prevent duplicate submissions for same attempt
    - Store answers in database
    - _Requirements: 7.3, 7.4, 7.5_
  
  - [ ] 9.2 Implement result service with auto-evaluation
    - Create lib/services/result.service.ts with evaluation logic
    - Compare submitted answers with correct answers
    - Calculate total score and percentage
    - Determine pass/fail status based on passing marks
    - Store result record in database
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_
  
  - [ ] 9.3 Build result API endpoints
    - Create app/api/results/route.ts for listing results with filters
    - Create app/api/results/[id]/route.ts for specific result retrieval
    - _Requirements: 8.5, 10.1, 10.5_

- [ ] 10. Create certification generation module

  - [ ] 10.1 Implement PDF generation utility
    - Create lib/utils/pdf-generator.ts using PDFKit
    - Design certificate template with VIT Pune branding
    - Include candidate name, exam title, score, date, certificate number
    - _Requirements: 9.3_
  
  - [ ] 10.2 Build certification service
    - Create lib/services/certification.service.ts
    - Generate unique certificate numbers
    - Trigger certificate creation for passed exams
    - Store certificate records and file paths
    - _Requirements: 9.1, 9.2, 9.4, 9.5_
  
  - [ ] 10.3 Implement certification API endpoints
    - Create app/api/certifications/route.ts for listing certifications
    - Create app/api/certifications/[id]/download/route.ts for PDF download
    - _Requirements: 9.5, 10.1, 10.5_

- [ ] 11. Add error handling and validation

  - [ ] 11.1 Create error utility classes
    - Implement lib/utils/errors.ts with custom error types
    - Add AppError, ValidationError, NotFoundError, UnauthorizedError, DatabaseError
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_
  
  - [ ] 11.2 Implement validation schemas
    - Create lib/utils/validation.ts with Zod schemas for all DTOs
    - Add validation for enrollment numbers, emails, dates
    - _Requirements: 11.2_
  
  - [ ] 11.3 Add error handling to all API routes
    - Wrap route handlers in try-catch blocks
    - Return consistent error response format
    - Log errors appropriately
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [ ] 12. Connect frontend to backend APIs

  - [ ] 12.1 Update login page to call authentication API
    - Modify app/page.tsx to POST credentials to /api/auth/login
    - Store session token in localStorage or cookies
    - Handle authentication errors
    - _Requirements: 2.1, 2.2_
  
  - [ ] 12.2 Update dashboard to fetch real data
    - Modify app/dashboard/page.tsx to fetch statistics from APIs
    - Display real candidate count, exam count, results
    - _Requirements: 3.5, 6.1, 8.5_
  
  - [ ] 12.3 Connect candidates page to backend
    - Update app/candidates/page.tsx to fetch from /api/candidates
    - Implement pagination and filtering
    - Add create, update, delete functionality
    - _Requirements: 3.1, 3.5_
  
  - [ ] 12.4 Connect exams page to backend
    - Update app/exams/page.tsx to fetch from /api/exams
    - Add exam creation and management
    - _Requirements: 6.1_
  
  - [ ] 12.5 Connect questions page to backend
    - Update app/questions/page.tsx to fetch from /api/questions
    - Add question creation with subject filtering
    - _Requirements: 5.1, 5.5_
  
  - [ ] 12.6 Connect results page to backend
    - Update app/results/page.tsx to fetch from /api/results
    - Display real exam results with candidate details
    - _Requirements: 8.5_
  
  - [ ] 12.7 Connect certifications page to backend
    - Update app/certifications/page.tsx to fetch from /api/certifications
    - Add certificate download functionality
    - _Requirements: 9.5_

- [ ] 13. Initialize database and run seed script

  - Create npm script to run migrations and seed data
  - Execute database setup to populate with Indian context data
  - Verify all tables are created and seeded correctly
  - _Requirements: 1.1, 12.1, 12.2, 12.3, 12.4, 12.5_
