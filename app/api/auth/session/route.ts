/**
 * Session verification API endpoint
 * GET /api/auth/session
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/lib/services/auth.service';
import { UnauthorizedError, AppError } from '@/lib/utils/errors';

export async function GET(request: NextRequest) {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Authorization token required');
    }
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Verify session
    const user = await verifySession(token);
    
    if (!user) {
      throw new UnauthorizedError('Invalid or expired session');
    }
    
    return NextResponse.json(
      {
        success: true,
        data: { user },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('GET /api/auth/session error:', error);
    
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
