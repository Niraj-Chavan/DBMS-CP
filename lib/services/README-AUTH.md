# Authentication Service Documentation

## Overview

The authentication service provides secure user authentication using bcrypt for password hashing and JWT for session management. Sessions are stored in the database for server-side validation.

## Test Credentials

After running the seed script, the following test users are available:

- **Admin**: `admin@vitpune.ac.in` / `admin123`
- **Faculty**: `faculty@vitpune.ac.in` / `faculty123`

## API Endpoints

### POST /api/auth/login

Login with email and password.

**Request:**
```json
{
  "email": "admin@vitpune.ac.in",
  "password": "admin123"
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 1,
      "email": "admin@vitpune.ac.in",
      "role": "admin",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": {
    "message": "Invalid credentials",
    "code": "AUTHENTICATION_ERROR"
  }
}
```

### POST /api/auth/logout

Logout and invalidate the current session.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### GET /api/auth/session

Verify the current session and get user information.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "admin@vitpune.ac.in",
      "role": "admin",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

## Using Authentication Middleware

### Protect a Route (Require Authentication)

```typescript
import { requireAuth } from '@/lib/middleware/auth.middleware';
import { NextRequest, NextResponse } from 'next/server';

export const GET = requireAuth(async (request: NextRequest, user) => {
  // user is automatically available here
  return NextResponse.json({
    success: true,
    data: { message: `Hello ${user.email}` }
  });
});
```

### Protect a Route (Require Specific Role)

```typescript
import { requireRole } from '@/lib/middleware/auth.middleware';
import { NextRequest, NextResponse } from 'next/server';

export const POST = requireRole(['admin', 'faculty'], async (request: NextRequest, user) => {
  // Only admin and faculty can access this endpoint
  return NextResponse.json({
    success: true,
    data: { message: 'Admin/Faculty only endpoint' }
  });
});
```

### Get User from Request (Optional Authentication)

```typescript
import { getUserFromRequest } from '@/lib/middleware/auth.middleware';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const user = await getUserFromRequest(request);
  
  if (user) {
    // User is authenticated
    return NextResponse.json({ message: `Hello ${user.email}` });
  } else {
    // User is not authenticated
    return NextResponse.json({ message: 'Hello guest' });
  }
}
```

## Service Functions

### hashPassword(password: string)

Hash a password using bcrypt.

```typescript
import { hashPassword } from '@/lib/services/auth.service';

const hash = await hashPassword('mypassword');
```

### comparePassword(password: string, hash: string)

Compare a plain text password with a hashed password.

```typescript
import { comparePassword } from '@/lib/services/auth.service';

const isValid = await comparePassword('mypassword', hash);
```

### login(email: string, password: string)

Authenticate a user and create a session.

```typescript
import { login } from '@/lib/services/auth.service';

const result = await login('admin@vitpune.ac.in', 'admin123');
console.log(result.token);
console.log(result.user);
```

### logout(token: string)

Invalidate a session.

```typescript
import { logout } from '@/lib/services/auth.service';

await logout(token);
```

### verifySession(token: string)

Verify a session token and return the user.

```typescript
import { verifySession } from '@/lib/services/auth.service';

const user = await verifySession(token);
if (user) {
  console.log('Valid session:', user.email);
} else {
  console.log('Invalid or expired session');
}
```

## Security Notes

1. **JWT Secret**: The JWT secret is currently hardcoded. In production, set the `JWT_SECRET` environment variable.

2. **Session Duration**: Sessions expire after 7 days. This can be adjusted by changing `SESSION_DURATION_DAYS` in the service.

3. **Password Requirements**: Currently, there are no password complexity requirements. Consider adding validation for production use.

4. **HTTPS**: Always use HTTPS in production to protect tokens in transit.

5. **Token Storage**: On the client side, store tokens securely (e.g., httpOnly cookies or secure localStorage).

## Testing

Run the authentication test script:

```bash
npx tsx scripts/test-auth.ts
```

This will test:
- Login with valid credentials
- Session verification
- Logout functionality
- Invalid credential handling
- Password hashing
