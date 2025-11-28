# Implementation Plan

- [x] 1. Database schema updates




  - Add courses, course_enrollments, exam_course_assignments tables
  - Update sessions table with role column
  - Add indexes for performance
  - _Requirements: 11.4, 15.5, 16.4_



- [x] 2. Update seed data with courses and enrollments


  - Create sample courses for each subject
  - Enroll students in courses based on department/semester
  - Link existing users to candidates table
  - _Requirements: 11.1, 16.1_





- [x] 3. Create authentication middleware





  - Build session validation function



  - Build role guard middleware (requireRole)
  - Add SQL filter helpers for student data access
  - _Requirements: 6.1, 6.2, 6.3, 16.5_


- [ ] 4. Implement separate login APIs




  - Create /api/auth/student/login endpoint
  - Create /api/auth/admin/login endpoint
  - Store role in session on login
  - _Requirements: 1.2, 2.2, 6.4_

- [x] 5. Create student API endpoints with SQL filtering


  - GET /api/student/exams (course-filtered)
  - POST /api/student/exams/[id]/start
  - POST /api/student/exams/[id]/submit (with transaction)
  - GET /api/student/results (candidate-filtered)
  - GET /api/student/certificates/[id]/download
  - _Requirements: 3.1, 7.1, 7.2, 13.2, 13.3, 14.3, 16.1, 16.2_

- [x] 6. Create admin API endpoints







  - POST /api/admin/exams (with question selection)
  - POST /api/admin/exams/[id]/assign-courses
  - GET /api/admin/questions (question bank with filters)
  - GET /api/admin/courses/[id]/students
  - GET /api/admin/analytics (aggregate queries)
  - _Requirements: 8.1, 8.2, 11.1, 11.5, 12.1, 12.2, 15.1, 15.2, 15.3_

- [x] 7. Fix exam submission logic






  - Implement transaction-based submission
  - Add answer validation
  - Auto-calculate score
  - Update attempt status
  - Create result record
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_




- [ ] 8. Implement certificate generation and download



  - Auto-generate PDF on exam completion
  - Store certificate file path



  - Create download endpoint with ownership validation

  - _Requirements: 14.1, 14.2, 14.3, 14.4_

- [ ] 9. Create student UI pages







  - Landing page with login options
  - Student login page
  - Student dashboard (available exams)
  - Exam taking page
  - Results page with certificate download
  - _Requirements: 3.1, 3.2, 3.3, 9.1, 9.3, 10.1, 10.2_




- [ ] 10. Create admin UI pages



  - Admin login page
  - Admin dashboard
  - Exam creation page with question bank
  - Course assignment interface
  - Analytics page
  - _Requirements: 4.1, 4.2, 4.3, 9.2, 9.3, 10.3, 12.1, 12.3_

- [ ] 11. Add route protection

  - Protect /student/* routes with student role check
  - Protect /admin/* routes with admin role check
  - Add redirects for unauthorized access
  - _Requirements: 1.3, 2.3, 3.5, 4.6, 5.3_
