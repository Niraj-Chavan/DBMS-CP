/**
 * Login API endpoint
 * POST /api/auth/login
 */

import { NextRequest, NextResponse } from 'next/server';
import { login } from '@/lib/services/auth.service';
import { loginSchema } from '@/lib/utils/validation';
import { ValidationError, UnauthorizedError, AppError } from '@/lib/utils/errors';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body using Zod schema
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid login data', validationResult.error.errors);
    }
    
    const { email, password } = validationResult.data;
    
    // Attempt login
    const result = await login(email, password);
    
    return NextResponse.json(
      {
        success: true,
        data: result,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('POST /api/auth/login error:', error);
    
    // Don't reveal whether email or password was wrong
    if (error.message === 'Invalid credentials') {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid credentials',
            code: 'UnauthorizedError',
          },
        },
        { status: 401 }
      );
    }
    
    if (error instanceof AppError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: error.message,
            code: error.constructor.name,
            details: error instanceof ValidationError ? error.details : undefined,
          },
        },
        { status: error.statusCode }
      );
    }
    
    // Generic error for other issues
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
