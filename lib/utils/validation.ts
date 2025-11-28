import { z } from 'zod';

/**
 * VIT Pune enrollment number format: VITPYYYYDDDNNN
 * - VITP: VIT Pune prefix
 * - YYYY: Year of admission (4 digits)
 * - DDD: Department code (CSE, ECE, MEC, CIV)
 * - NNN: Sequential number (3 digits)
 */
const enrollmentNumberRegex = /^VITP\d{4}(CSE|ECE|MEC|CIV)\d{3}$/;

/**
 * Validates VIT Pune enrollment number format
 */
export const enrollmentNumberSchema = z
  .string()
  .regex(enrollmentNumberRegex, 'Invalid enrollment number format. Expected: VITPYYYYDDDNNN (e.g., VITP2023CSE001)');

/**
 * Validates email format
 */
export const emailSchema = z
  .string()
  .email('Invalid email format')
  .min(1, 'Email is required');

/**
 * Validates phone number (Indian format)
 */
export const phoneSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, 'Invalid phone number. Must be 10 digits starting with 6-9')
  .optional();

/**
 * Validates department codes
 */
export const departmentSchema = z.enum(['CSE', 'ECE', 'MEC', 'CIV'], {
  errorMap: () => ({ message: 'Department must be one of: CSE, ECE, MEC, CIV' }),
});

/**
 * Validates semester (1-8)
 */
export const semesterSchema = z
  .number()
  .int('Semester must be an integer')
  .min(1, 'Semester must be at least 1')
  .max(8, 'Semester must be at most 8');

/**
 * Validates question difficulty levels
 */
export const difficultySchema = z.enum(['easy', 'medium', 'hard'], {
  errorMap: () => ({ message: 'Difficulty must be one of: easy, medium, hard' }),
});

/**
 * Validates question types
 */
export const questionTypeSchema = z.enum(['mcq', 'true_false', 'short_answer'], {
  errorMap: () => ({ message: 'Question type must be one of: mcq, true_false, short_answer' }),
});

/**
 * Validates user roles
 */
export const roleSchema = z.enum(['admin', 'faculty', 'student'], {
  errorMap: () => ({ message: 'Role must be one of: admin, faculty, student' }),
});

/**
 * Validates exam status
 */
export const examStatusSchema = z.enum(['draft', 'published', 'archived'], {
  errorMap: () => ({ message: 'Status must be one of: draft, published, archived' }),
});

/**
 * Validates attempt status
 */
export const attemptStatusSchema = z.enum(['in_progress', 'submitted', 'expired'], {
  errorMap: () => ({ message: 'Status must be one of: in_progress, submitted, expired' }),
});

/**
 * Validates result status
 */
export const resultStatusSchema = z.enum(['pass', 'fail'], {
  errorMap: () => ({ message: 'Status must be one of: pass, fail' }),
});

/**
 * Candidate DTOs
 */
export const createCandidateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name is too long'),
  email: emailSchema,
  enrollmentNumber: enrollmentNumberSchema,
  department: departmentSchema,
  semester: semesterSchema,
  phone: phoneSchema,
});

export const updateCandidateSchema = createCandidateSchema.partial();

export const candidateFiltersSchema = z.object({
  department: departmentSchema.optional(),
  semester: semesterSchema.optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(20),
});

export const candidateFilterSchema = z.object({
  department: departmentSchema.optional(),
  semester: semesterSchema.optional(),
  search: z.string().optional(),
});

/**
 * Subject DTOs
 */
export const createSubjectSchema = z.object({
  code: z.string().min(1, 'Subject code is required').max(20, 'Subject code is too long'),
  name: z.string().min(1, 'Subject name is required').max(255, 'Subject name is too long'),
  credits: z.number().int().positive('Credits must be positive').max(10, 'Credits cannot exceed 10'),
  department: departmentSchema,
  description: z.string().max(1000, 'Description is too long').optional(),
});

export const updateSubjectSchema = createSubjectSchema.partial();

/**
 * Question DTOs
 */
const baseQuestionSchema = z.object({
  subjectId: z.number().int().positive('Subject ID must be positive'),
  questionText: z.string().min(1, 'Question text is required').max(2000, 'Question text is too long'),
  questionType: questionTypeSchema,
  options: z.array(z.string()).min(2, 'At least 2 options required for MCQ').optional(),
  correctAnswer: z.string().min(1, 'Correct answer is required'),
  difficulty: difficultySchema,
  marks: z.number().int().positive('Marks must be positive').max(100, 'Marks cannot exceed 100').default(1),
  explanation: z.string().max(1000, 'Explanation is too long').optional(),
});

export const createQuestionSchema = baseQuestionSchema.refine(
  (data) => {
    // MCQ questions must have options
    if (data.questionType === 'mcq' && (!data.options || data.options.length < 2)) {
      return false;
    }
    return true;
  },
  {
    message: 'MCQ questions must have at least 2 options',
    path: ['options'],
  }
);

export const updateQuestionSchema = baseQuestionSchema.partial();

export const questionFiltersSchema = z.object({
  subjectId: z.number().int().positive().optional(),
  difficulty: difficultySchema.optional(),
  questionType: questionTypeSchema.optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(20),
});

export const questionFilterSchema = z.object({
  subjectId: z.number().int().positive().optional(),
  difficulty: difficultySchema.optional(),
  questionType: questionTypeSchema.optional(),
  search: z.string().optional(),
});

/**
 * Exam DTOs
 */
const baseExamSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title is too long'),
  subjectId: z.number().int().positive('Subject ID must be positive'),
  description: z.string().max(1000, 'Description is too long').optional(),
  durationMinutes: z.number().int().positive('Duration must be positive').max(300, 'Duration cannot exceed 300 minutes'),
  passingMarks: z.number().int().positive('Passing marks must be positive'),
  scheduledDate: z.string().datetime().optional(),
  status: examStatusSchema.optional().default('draft'),
  questionIds: z.array(z.number().int().positive()).optional(),
});

export const createExamSchema = baseExamSchema;

export const updateExamSchema = baseExamSchema.partial();

export const examFiltersSchema = z.object({
  subjectId: z.number().int().positive().optional(),
  status: examStatusSchema.optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(20),
});

export const examFilterSchema = z.object({
  subjectId: z.number().int().positive().optional(),
  status: examStatusSchema.optional(),
  search: z.string().optional(),
});

/**
 * Exam attempt DTOs
 */
export const startExamAttemptSchema = z.object({
  candidateId: z.number().int().positive('Candidate ID must be positive'),
});

/**
 * Submission DTOs
 */
export const submitExamSchema = z.object({
  attemptId: z.number().int().positive('Attempt ID must be positive'),
  answers: z.array(
    z.object({
      questionId: z.number().int().positive('Question ID must be positive'),
      answerText: z.string().min(1, 'Answer text is required'),
    })
  ).min(1, 'At least one answer is required'),
});

export const submitExamAnswersSchema = submitExamSchema;

/**
 * Result DTOs
 */
export const resultFiltersSchema = z.object({
  candidateId: z.number().int().positive().optional(),
  examId: z.number().int().positive().optional(),
  status: resultStatusSchema.optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(20),
});

export const resultFilterSchema = z.object({
  candidateId: z.number().int().positive().optional(),
  examId: z.number().int().positive().optional(),
  status: resultStatusSchema.optional(),
});

/**
 * Authentication DTOs
 */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, 'Password must be at least 8 characters').max(100, 'Password is too long'),
  role: roleSchema,
});

/**
 * Pagination schema
 */
export const paginationSchema = z.object({
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(20),
});

/**
 * ID parameter schema
 */
export const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, 'ID must be a positive integer').transform(Number),
});

/**
 * Helper function to validate data against a schema
 */
export function validate<T>(schema: z.ZodSchema<T>, data: unknown): T {
  return schema.parse(data);
}

/**
 * Helper function to safely validate data and return errors
 */
export function safeValidate<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: z.ZodError } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, errors: result.error };
}

// Export types
export type CreateCandidateDto = z.infer<typeof createCandidateSchema>;
export type UpdateCandidateDto = z.infer<typeof updateCandidateSchema>;
export type CandidateFilters = z.infer<typeof candidateFilterSchema>;

export type CreateSubjectDto = z.infer<typeof createSubjectSchema>;
export type UpdateSubjectDto = z.infer<typeof updateSubjectSchema>;

export type CreateQuestionDto = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionDto = z.infer<typeof updateQuestionSchema>;
export type QuestionFilters = z.infer<typeof questionFilterSchema>;

export type CreateExamDto = z.infer<typeof createExamSchema>;
export type UpdateExamDto = z.infer<typeof updateExamSchema>;
export type ExamFilters = z.infer<typeof examFiltersSchema>;

export type StartExamAttemptDto = z.infer<typeof startExamAttemptSchema>;
export type SubmitExamDto = z.infer<typeof submitExamSchema>;

export type ResultFilters = z.infer<typeof resultFiltersSchema>;

export type LoginDto = z.infer<typeof loginSchema>;
export type RegisterDto = z.infer<typeof registerSchema>;

export type Pagination = z.infer<typeof paginationSchema>;
export type IdParam = z.infer<typeof idParamSchema>;
