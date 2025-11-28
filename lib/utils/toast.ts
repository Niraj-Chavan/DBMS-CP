/**
 * Toast notification utilities
 * Uses sonner for toast notifications with Indian context messages
 */

import { toast as sonnerToast } from 'sonner';

export const toast = {
  success: (message: string, description?: string) => {
    sonnerToast.success(message, {
      description,
      duration: 3000,
    });
  },

  error: (message: string, description?: string) => {
    sonnerToast.error(message, {
      description,
      duration: 4000,
    });
  },

  info: (message: string, description?: string) => {
    sonnerToast.info(message, {
      description,
      duration: 3000,
    });
  },

  warning: (message: string, description?: string) => {
    sonnerToast.warning(message, {
      description,
      duration: 3500,
    });
  },

  loading: (message: string) => {
    return sonnerToast.loading(message);
  },

  promise: <T,>(
    promise: Promise<T>,
    {
      loading,
      success,
      error,
    }: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: any) => string);
    }
  ) => {
    return sonnerToast.promise(promise, {
      loading,
      success,
      error,
    });
  },
};

// Indian context specific toast messages
export const indianToast = {
  // Authentication
  loginSuccess: () => toast.success('स्वागत है! Welcome!', 'Login successful'),
  loginError: () => toast.error('Invalid credentials', 'Please check your email and password'),
  logoutSuccess: () => toast.success('Logged out successfully', 'See you soon!'),

  // Questions
  questionCreated: () => toast.success('Question created', 'New question added to question bank'),
  questionUpdated: () => toast.success('Question updated', 'Changes saved successfully'),
  questionDeleted: () => toast.success('Question deleted', 'Question removed from question bank'),
  questionDeleteError: (reason?: string) => 
    toast.error('Cannot delete question', reason || 'Question is used in active exams'),

  // Exams
  examCreated: () => toast.success('Exam created', 'Exam scheduled successfully'),
  examUpdated: () => toast.success('Exam updated', 'Changes saved successfully'),
  examDeleted: () => toast.success('Exam deleted', 'Exam removed successfully'),
  examPublished: () => toast.success('Exam published', 'Students can now take this exam'),
  examStarted: () => toast.info('Exam started', 'Good luck! शुभकामनाएं!'),
  examSubmitted: () => toast.success('Exam submitted', 'Your answers have been recorded'),

  // Candidates
  candidateRegistered: () => toast.success('Candidate registered', 'New student added successfully'),
  candidateUpdated: () => toast.success('Profile updated', 'Changes saved successfully'),
  candidateDeleted: () => toast.success('Candidate removed', 'Student record deleted'),

  // Results
  resultPublished: () => toast.success('Result published', 'Students can now view their results'),
  certificateGenerated: () => toast.success('Certificate generated', 'Certificate is ready for download'),
  
  // Subjects
  subjectCreated: () => toast.success('Subject created', 'New subject added to curriculum'),
  subjectUpdated: () => toast.success('Subject updated', 'Changes saved successfully'),
  subjectDeleted: () => toast.success('Subject deleted', 'Subject removed from curriculum'),

  // Bulk operations
  bulkImportSuccess: (count: number) => 
    toast.success(`${count} items imported`, 'Bulk import completed successfully'),
  bulkImportError: () => toast.error('Import failed', 'Please check the file format'),

  // General
  saveSuccess: () => toast.success('Saved', 'Changes saved successfully'),
  saveError: () => toast.error('Save failed', 'Please try again'),
  loadError: () => toast.error('Loading failed', 'Unable to fetch data'),
  networkError: () => toast.error('Network error', 'Please check your internet connection'),
  permissionDenied: () => toast.error('Permission denied', 'You don\'t have access to this resource'),
  
  // Validation
  validationError: (field: string) => toast.error('Validation error', `Please check ${field}`),
  requiredField: (field: string) => toast.warning('Required field', `${field} is required`),
};

export default toast;
