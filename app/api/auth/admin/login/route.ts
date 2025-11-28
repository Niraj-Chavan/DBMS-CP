/**
 * Admin Login API endpoint
 * POST /api/auth/admin/login
 * 
 * Authenticates admin/faculty users and creates a session with role "admin"
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { comparePassword } from '@/lib/services/auth.service';
import { loginSchema } from '@/lib/utils/validation';
import { ValidationError, UnauthorizedError, AppError } from '@/lib/utils/errors';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';
const SESSION_DURATION_DAYS = 7;

interface User {
  id: number;
  email: string;
  role: 'admin' | 'faculty' | 'student';
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body using Zod schema
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      throw new ValidationError('Invalid login data', validationResult.error.errors);
    }
    
    const { email, password } = validationResult.data;
    
    const db = getDatabase();
    
    // Find user by email and verify role is 'admin' or 'faculty'
    const user = db.prepare(`
      SELECT id, email, password_hash, role, created_at, updated_at
      FROM users
      WHERE email = ? AND role IN ('admin', 'faculty')
    `).get(email) as User | undefined;
    
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid credentials or not an admin account',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    // Verify password
    const isPasswordValid = await comparePassword(password, user.password_hash);
    
    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid credentials',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      );
    }
    
    // Generate JWT token with role
    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    
    // Create session in database with role 'admin' (normalize faculty to admin for session)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + SESSION_DURATION_DAYS);
    
    db.prepare(`
      INSERT INTO sessions (user_id, role, token, expires_at)
      VALUES (?, ?, ?, ?)
    `).run(user.id, 'admin', token, expiresAt.toISOString());
    
    // Return user data without password hash
    const userData = {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    };
    
    return NextResponse.json(
      {
        success: true,
        data: {
          token,
          user: userData,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('POST /api/auth/admin/login error:', error);
    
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
          code: 'INTERNAL_SERVER_ERROR',
        },
      },
      { status: 500 }
    );
  }
}
