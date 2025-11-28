/**
 * Error Handling Utilities
 * 
 * This module provides custom error classes and utilities for consistent error handling
 * across the application. All API routes should use these error classes and the
 * formatErrorResponse function to ensure consistent error responses.
 * 
 * Usage in API routes:
 * ```typescript
 * try {
 *   // Your code here
 * } catch (error: any) {
 *   console.error('Route error:', error);
 *   
 *   if (error instanceof AppError) {
 *     return NextResponse.json(
 *       formatErrorResponse(error),
 *       { status: error.statusCode }
 *     );
 *   }
 *   
 *   return NextResponse.json(
 *     formatErrorResponse(new Error('Internal server error')),
 *     { status: 500 }
 *   );
 * }
 * ```
 */

/**
 * Base application error class
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    
    // Maintains proper stack trace for where our error was thrown
    Error.captureStackTrace(this, this.constructor);
    
    // Set the prototype explicitly
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * Validation error - 400 Bad Request
 * Used when request data fails validation
 */
export class ValidationError extends AppError {
  constructor(message: string, public details?: any) {
    super(400, message);
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

/**
 * Not found error - 404 Not Found
 * Used when a requested resource doesn't exist
 */
export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`);
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

/**
 * Unauthorized error - 401 Unauthorized
 * Used when authentication is required but not provided or invalid
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized access') {
    super(401, message);
    Object.setPrototypeOf(this, UnauthorizedError.prototype);
  }
}

/**
 * Database error - 500 Internal Server Error
 * Used when database operations fail
 * Marked as non-operational to indicate system-level issue
 */
export class DatabaseError extends AppError {
  constructor(message: string, public originalError?: any) {
    super(500, message, false);
    Object.setPrototypeOf(this, DatabaseError.prototype);
  }
}

/**
 * Forbidden error - 403 Forbidden
 * Used when user is authenticated but doesn't have permission
 */
export class ForbiddenError extends AppError {
  constructor(message: string = 'Access forbidden') {
    super(403, message);
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

/**
 * Conflict error - 409 Conflict
 * Used when request conflicts with current state (e.g., duplicate records)
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
    Object.setPrototypeOf(this, ConflictError.prototype);
  }
}

/**
 * Error response format for API responses
 */
export interface ErrorResponse {
  success: false;
  error: {
    message: string;
    code?: string;
    details?: any;
  };
}

/**
 * Formats an error into a consistent API response
 */
export function formatErrorResponse(error: Error): ErrorResponse {
  if (error instanceof AppError) {
    return {
      success: false,
      error: {
        message: error.message,
        code: error.constructor.name,
        details: error instanceof ValidationError ? error.details : undefined,
      },
    };
  }

  // For unknown errors, return generic message
  return {
    success: false,
    error: {
      message: 'An unexpected error occurred',
      code: 'InternalServerError',
    },
  };
}

/**
 * Checks if an error is operational (expected) or programming error
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}
