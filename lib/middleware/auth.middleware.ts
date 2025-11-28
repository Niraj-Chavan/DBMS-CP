/**
 * Authentication Middleware
 * Provides utilities to verify tokens and extract user information from requests
 * Includes role-based access control and session validation
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifySession, User } from '../services/auth.service';
import { getDatabase } from '../db';
import { getCandidateIdForUser } from './sql-filter';

/**
 * Extract token from Authorization header
 */
export function extractToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  return authHeader.substring(7); // Remove 'Bearer ' prefix
}

/**
 * Verify authentication and return user
 * Returns null if authentication fails
 */
export async function authenticateRequest(request: NextRequest): Promise<User | null> {
  const token = extractToken(request);
  
  if (!token) {
    return null;
  }
  
  return verifySession(token);
}

/**
 * Middleware wrapper that requires authentication
 * Use this to protect API routes
 */
export function requireAuth(
  handler: (request: NextRequest, user: User) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const user = await authenticateRequest(request);
    
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Authentication required',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    return handler(request, user);
  };
}

/**
 * Middleware wrapper that requires specific role(s)
 * Use this to protect API routes that need specific permissions
 */
export function requireRole(
  roles: Array<'admin' | 'faculty' | 'student'>,
  handler: (request: NextRequest, user: User) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const user = await authenticateRequest(request);
    
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Authentication required',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    if (!roles.includes(user.role)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Insufficient permissions',
            code: 'FORBIDDEN',
          },
        },
        { status: 403 }
      );
    }
    
    return handler(request, user);
  };
}

/**
 * Helper to get user from request (for use in route handlers)
 * Returns null if not authenticated
 */
export async function getUserFromRequest(request: NextRequest): Promise<User | null> {
  return authenticateRequest(request);
}

/**
 * Extended session user interface with candidate information
 */
export interface SessionUser extends User {
  candidateId?: number;
}

/**
 * Get session user with candidate ID for students
 * This is useful for applying SQL filters based on student data access
 * 
 * @param request - The Next.js request object
 * @returns SessionUser with candidateId for students, or null if not authenticated
 */
export async function getSessionUser(request: NextRequest): Promise<SessionUser | null> {
  const user = await authenticateRequest(request);
  
  if (!user) {
    return null;
  }
  
  // If user is a student, get their candidate ID
  if (user.role === 'student') {
    const db = getDatabase();
    const candidateId = getCandidateIdForUser(db, user.id);
    
    return {
      ...user,
      candidateId: candidateId ?? undefined,
    };
  }
  
  return user;
}

/**
 * Validate session and return session user with role information
 * This function validates the token and checks session expiration
 * 
 * @param token - JWT token from Authorization header
 * @returns SessionUser or null if validation fails
 */
export async function validateSessionWithRole(token: string): Promise<SessionUser | null> {
  const user = await verifySession(token);
  
  if (!user) {
    return null;
  }
  
  const db = getDatabase();
  
  // Verify session exists with role information
  const session = db
    .prepare(
      `
      SELECT s.user_id, s.role, s.expires_at
      FROM sessions s
      WHERE s.token = ? AND s.expires_at > datetime('now')
    `
    )
    .get(token) as { user_id: number; role: string; expires_at: string } | undefined;
  
  if (!session) {
    return null;
  }
  
  // For students, get candidate ID
  if (session.role === 'student') {
    const candidateId = getCandidateIdForUser(db, session.user_id);
    
    return {
      ...user,
      candidateId: candidateId ?? undefined,
    };
  }
  
  return user;
}

/**
 * Middleware to require authentication and return session user with candidate info
 * Use this for routes that need to apply SQL filters based on user role
 */
export function requireAuthWithSession(
  handler: (request: NextRequest, user: SessionUser) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const token = extractToken(request);
    
    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Authentication required',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    const user = await validateSessionWithRole(token);
    
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid or expired session',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    return handler(request, user);
  };
}

/**
 * Middleware to require specific role with session information
 * Use this for role-protected routes that need candidate ID for SQL filtering
 */
export function requireRoleWithSession(
  roles: Array<'admin' | 'faculty' | 'student'>,
  handler: (request: NextRequest, user: SessionUser) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const token = extractToken(request);
    
    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Authentication required',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    const user = await validateSessionWithRole(token);
    
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid or expired session',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    if (!roles.includes(user.role)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'You do not have permission to access this resource',
            code: 'FORBIDDEN',
          },
        },
        { status: 403 }
      );
    }
    
    return handler(request, user);
  };
}
