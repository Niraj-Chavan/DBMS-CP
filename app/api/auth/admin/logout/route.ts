/**
 * Admin Logout API endpoint
 * POST /api/auth/admin/logout
 * 
 * Invalidates admin session
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { extractToken } from '@/lib/middleware/auth.middleware';

export async function POST(request: NextRequest) {
  try {
    const token = extractToken(request);
    
    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'No token provided',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    const db = getDatabase();
    
    // Delete session from database (only if role is admin)
    const result = db.prepare(`
      DELETE FROM sessions
      WHERE token = ? AND role = 'admin'
    `).run(token);
    
    if (result.changes === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Session not found or not an admin session',
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      {
        success: true,
        message: 'Logged out successfully',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('POST /api/auth/admin/logout error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Internal server error',
          code: 'INTERNAL_SERVER_ERROR',
        },
      },
      { status: 500 }
    );
  }
}
