import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Route Protection Middleware
 * Protects /student/* and /admin/* routes with role-based access control
 * Redirects unauthorized users to appropriate login pages
 */

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Get token from cookie or Authorization header
  const token = request.cookies.get('authToken')?.value || 
                request.headers.get('authorization')?.replace('Bearer ', '')
  
  // Get user data from cookie
  const userCookie = request.cookies.get('user')?.value
  let user = null
  
  if (userCookie) {
    try {
      // Decode URL-encoded cookie value
      const decodedCookie = decodeURIComponent(userCookie)
      user = JSON.parse(decodedCookie)
    } catch (e) {
      // Invalid user cookie - try without decoding
      try {
        user = JSON.parse(userCookie)
      } catch (e2) {
        user = null
      }
    }
  }
  
  // Debug logging (remove in production)
  if (pathname.startsWith('/admin') || pathname.startsWith('/student') || pathname === '/') {
    console.log('[Middleware]', {
      pathname,
      hasToken: !!token,
      hasUser: !!user,
      userRole: user?.role,
      userEmail: user?.email,
      cookieRaw: userCookie?.substring(0, 100)
    })
  }
  
  // Protect /student/* routes
  if (pathname.startsWith('/student') && !pathname.startsWith('/student/login')) {
    // Check if user is authenticated
    if (!token || !user) {
      const loginUrl = new URL('/student/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    
    // Check if user has student role
    if (user.role !== 'student') {
      // Redirect to appropriate dashboard based on role
      if (user.role === 'admin' || user.role === 'faculty') {
        return NextResponse.redirect(new URL('/admin/dashboard', request.url))
      }
      // If role is unknown, redirect to login
      return NextResponse.redirect(new URL('/student/login', request.url))
    }
  }
  
  // Protect /admin/* routes
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    // Check if user is authenticated
    if (!token || !user) {
      const loginUrl = new URL('/admin/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    
    // Check if user has admin/faculty role
    if (user.role !== 'admin' && user.role !== 'faculty') {
      // Redirect to appropriate dashboard based on role
      if (user.role === 'student') {
        return NextResponse.redirect(new URL('/student/dashboard', request.url))
      }
      // If role is unknown, redirect to login
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
  }
  
  // Redirect authenticated users from login pages to their dashboards
  if (pathname === '/student/login' && token && user?.role === 'student') {
    return NextResponse.redirect(new URL('/student/dashboard', request.url))
  }
  
  if (pathname === '/admin/login' && token && user && (user.role === 'admin' || user.role === 'faculty')) {
    return NextResponse.redirect(new URL('/admin/dashboard', request.url))
  }
  
  // Redirect root path based on authentication (DISABLED - causing issues)
  // Users can manually navigate to their dashboards
  // if (pathname === '/' && token && user) {
  //   if (user.role === 'student') {
  //     return NextResponse.redirect(new URL('/student/dashboard', request.url))
  //   } else if (user.role === 'admin' || user.role === 'faculty') {
  //     return NextResponse.redirect(new URL('/admin/dashboard', request.url))
  //   }
  // }
  
  return NextResponse.next()
}

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
