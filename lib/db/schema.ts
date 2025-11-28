/**
 * Database schema definitions for the Exam and Certification Management System
 * All tables are defined with proper constraints, foreign keys, and indexes
 */

export const SCHEMA = {
  users: `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'faculty', 'student')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `,

  candidates: `
    CREATE TABLE IF NOT EXISTS candidates (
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
  `,

  subjects: `
    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      credits INTEGER NOT NULL,
      department TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `,

  courses: `
    CREATE TABLE IF NOT EXISTS courses (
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
  `,

  course_enrollments: `
    CREATE TABLE IF NOT EXISTS course_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      candidate_id INTEGER NOT NULL,
      enrollment_date DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'dropped', 'completed')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
      UNIQUE(course_id, candidate_id)
    )
  `,

  exam_course_assignments: `
    CREATE TABLE IF NOT EXISTS exam_course_assignments (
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
  `,

  questions: `
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL,
      question_text TEXT NOT NULL,
      question_type TEXT NOT NULL CHECK(question_type IN ('mcq', 'true_false', 'short_answer')),
      options TEXT,
      correct_answer TEXT NOT NULL,
      difficulty TEXT NOT NULL CHECK(difficulty IN ('easy', 'medium', 'hard')),
      marks INTEGER NOT NULL DEFAULT 1,
      explanation TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
    )
  `,

  exams: `
    CREATE TABLE IF NOT EXISTS exams (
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
    )
  `,

  exam_questions: `
    CREATE TABLE IF NOT EXISTS exam_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      question_order INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
      UNIQUE(exam_id, question_id)
    )
  `,

  exam_attempts: `
    CREATE TABLE IF NOT EXISTS exam_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      candidate_id INTEGER NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME,
      status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress', 'submitted', 'completed', 'expired')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
    )
  `,

  answers: `
    CREATE TABLE IF NOT EXISTS answers (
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
    )
  `,

  results: `
    CREATE TABLE IF NOT EXISTS results (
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
    )
  `,

  certifications: `
    CREATE TABLE IF NOT EXISTS certifications (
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
    )
  `,

  sessions: `
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'student')),
      token TEXT UNIQUE NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `,
};

/**
 * Index definitions for optimizing queries
 */
export const INDEXES = {
  idx_candidates_department: `
    CREATE INDEX IF NOT EXISTS idx_candidates_department 
    ON candidates(department)
  `,
  
  idx_candidates_semester: `
    CREATE INDEX IF NOT EXISTS idx_candidates_semester 
    ON candidates(semester)
  `,
  
  idx_questions_subject: `
    CREATE INDEX IF NOT EXISTS idx_questions_subject 
    ON questions(subject_id)
  `,
  
  idx_questions_difficulty: `
    CREATE INDEX IF NOT EXISTS idx_questions_difficulty 
    ON questions(difficulty)
  `,
  
  idx_exams_subject: `
    CREATE INDEX IF NOT EXISTS idx_exams_subject 
    ON exams(subject_id)
  `,
  
  idx_exams_status: `
    CREATE INDEX IF NOT EXISTS idx_exams_status 
    ON exams(status)
  `,
  
  idx_exam_attempts_candidate: `
    CREATE INDEX IF NOT EXISTS idx_exam_attempts_candidate 
    ON exam_attempts(candidate_id)
  `,
  
  idx_exam_attempts_exam: `
    CREATE INDEX IF NOT EXISTS idx_exam_attempts_exam 
    ON exam_attempts(exam_id)
  `,
  
  idx_results_candidate: `
    CREATE INDEX IF NOT EXISTS idx_results_candidate 
    ON results(candidate_id)
  `,
  
  idx_results_exam: `
    CREATE INDEX IF NOT EXISTS idx_results_exam 
    ON results(exam_id)
  `,
  
  idx_sessions_token: `
    CREATE INDEX IF NOT EXISTS idx_sessions_token 
    ON sessions(token)
  `,
  
  idx_sessions_expires: `
    CREATE INDEX IF NOT EXISTS idx_sessions_expires 
    ON sessions(expires_at)
  `,
  
  idx_sessions_role: `
    CREATE INDEX IF NOT EXISTS idx_sessions_role 
    ON sessions(role)
  `,
  
  idx_courses_subject: `
    CREATE INDEX IF NOT EXISTS idx_courses_subject 
    ON courses(subject_id)
  `,
  
  idx_courses_semester: `
    CREATE INDEX IF NOT EXISTS idx_courses_semester 
    ON courses(semester)
  `,
  
  idx_courses_department: `
    CREATE INDEX IF NOT EXISTS idx_courses_department 
    ON courses(department)
  `,
  
  idx_course_enrollments_candidate: `
    CREATE INDEX IF NOT EXISTS idx_course_enrollments_candidate 
    ON course_enrollments(candidate_id)
  `,
  
  idx_course_enrollments_course: `
    CREATE INDEX IF NOT EXISTS idx_course_enrollments_course 
    ON course_enrollments(course_id)
  `,
  
  idx_course_enrollments_status: `
    CREATE INDEX IF NOT EXISTS idx_course_enrollments_status 
    ON course_enrollments(status)
  `,
  
  idx_exam_course_assignments_exam: `
    CREATE INDEX IF NOT EXISTS idx_exam_course_assignments_exam 
    ON exam_course_assignments(exam_id)
  `,
  
  idx_exam_course_assignments_course: `
    CREATE INDEX IF NOT EXISTS idx_exam_course_assignments_course 
    ON exam_course_assignments(course_id)
  `,
};

/**
 * Get all table names in order of creation (respecting foreign key dependencies)
 */
export function getTableNames(): string[] {
  return [
    'users',
    'candidates',
    'subjects',
    'courses',
    'course_enrollments',
    'questions',
    'exams',
    'exam_questions',
    'exam_course_assignments',
    'exam_attempts',
    'answers',
    'results',
    'certifications',
    'sessions',
  ];
}

/**
 * Get all index names
 */
export function getIndexNames(): string[] {
  return Object.keys(INDEXES);
}
