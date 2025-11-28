/**
 * Authentication Service
 * Handles user authentication, session management, and password operations
 */

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDatabase } from '../db';

// JWT secret - in production, this should be in environment variables
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d'; // Token expires in 7 days
const SESSION_DURATION_DAYS = 7;

export interface User {
  id: number;
  email: string;
  role: 'admin' | 'faculty' | 'student';
  createdAt: string;
  updatedAt: string;
}

export interface LoginResult {
  token: string;
  user: User;
}

export interface JWTPayload {
  userId: number;
  email: string;
  role: string;
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Compare a plain text password with a hashed password
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a JWT token for a user
 */
function generateToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify and decode a JWT token
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Login a user with email and password
 */
export async function login(email: string, password: string): Promise<LoginResult> {
  const db = getDatabase();
  
  // Find user by email
  const user = db.prepare(`
    SELECT id, email, password_hash, role, created_at, updated_at
    FROM users
    WHERE email = ?
  `).get(email) as any;
  
  if (!user) {
    throw new Error('Invalid credentials');
  }
  
  // Verify password
  const isPasswordValid = await comparePassword(password, user.password_hash);
  
  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }
  
  // Generate JWT token
  const userObj: User = {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
  
  const token = generateToken(userObj);
  
  // Create session in database with role
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_DURATION_DAYS);
  
  db.prepare(`
    INSERT INTO sessions (user_id, role, token, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(user.id, user.role, token, expiresAt.toISOString());
  
  return {
    token,
    user: userObj,
  };
}

/**
 * Logout a user by invalidating their session
 */
export async function logout(token: string): Promise<void> {
  const db = getDatabase();
  
  // Delete session from database
  db.prepare(`
    DELETE FROM sessions
    WHERE token = ?
  `).run(token);
}

/**
 * Verify a session token and return the user
 */
export async function verifySession(token: string): Promise<User | null> {
  const db = getDatabase();
  
  // Verify JWT token first
  const payload = verifyToken(token);
  
  if (!payload) {
    return null;
  }
  
  // Check if session exists and is not expired
  const session = db.prepare(`
    SELECT s.id, s.role, s.expires_at, u.id as user_id, u.email, u.created_at, u.updated_at
    FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token = ? AND s.expires_at > datetime('now')
  `).get(token) as any;
  
  if (!session) {
    return null;
  }
  
  return {
    id: session.user_id,
    email: session.email,
    role: session.role,
    createdAt: session.created_at,
    updatedAt: session.updated_at,
  };
}

/**
 * Clean up expired sessions
 */
export async function cleanupExpiredSessions(): Promise<number> {
  const db = getDatabase();
  
  const result = db.prepare(`
    DELETE FROM sessions
    WHERE expires_at <= datetime('now')
  `).run();
  
  return result.changes;
}
