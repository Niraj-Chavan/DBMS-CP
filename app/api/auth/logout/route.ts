/**
 * Logout API endpoint
 * POST /api/auth/logout
 */

import { NextRequest, NextResponse } from 'next/server';
import { logout } from '@/lib/services/auth.service';
import { UnauthorizedError, AppError } from '@/lib/utils/errors';

export async function POST(request: NextRequest) {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Authorization token required');
    }
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Invalidate session
    await logout(token);
    
    return NextResponse.json(
      {
        success: true,
        message: 'Logged out successfully',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('POST /api/auth/logout error:', error);
    
    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
            code: error.constructor.name,
          },
        },
        { status: error.statusCode }
      );
    }
    
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Internal server error',
          code: 'InternalServerError',
        },
      },
      { status: 500 }
    );
  }
}
