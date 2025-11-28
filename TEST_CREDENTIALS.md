# Test Login Credentials

## Quick Reference

### 👨‍💼 Admin/Faculty Login
**Portal:** http://localhost:3000/admin/login

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@vitpune.ac.in` | `admin123` |
| Faculty | `faculty@vitpune.ac.in` | `faculty123` |

### 👨‍🎓 Student Login
**Portal:** http://localhost:3000/student/login

**All students use the same password:** `student123`

| Name | Email | Enrollment | Department | Semester |
|------|-------|------------|------------|----------|
| Aarav Sharma | `aarav.sharma@vitpune.ac.in` | VITP2023CSE001 | CSE | 5 |
| Priya Iyer | `priya.iyer@vitpune.ac.in` | VITP2023CSE002 | CSE | 5 |
| Arjun Patel | `arjun.patel@vitpune.ac.in` | VITP2023CSE003 | CSE | 5 |
| Ananya Mehta | `ananya.mehta@vitpune.ac.in` | VITP2023CSE004 | CSE | 5 |
| Rohan Gupta | `rohan.gupta@vitpune.ac.in` | VITP2023ECE001 | ECE | 5 |
| Diya Kapoor | `diya.kapoor@vitpune.ac.in` | VITP2023ECE002 | ECE | 5 |
| Vivek Kumar | `vivek.kumar@vitpune.ac.in` | VITP2023ECE003 | ECE | 5 |
| Ishita Rao | `ishita.rao@vitpune.ac.in` | VITP2023MEC001 | MEC | 5 |
| Aditya Singh | `aditya.singh@vitpune.ac.in` | VITP2023MEC002 | MEC | 5 |
| Kavya Pillai | `kavya.pillai@vitpune.ac.in` | VITP2023MEC003 | MEC | 5 |
| Karthik Reddy | `karthik.reddy@vitpune.ac.in` | VITP2023CIV001 | CIV | 5 |
| Neha Agarwal | `neha.agarwal@vitpune.ac.in` | VITP2023CIV002 | CIV | 5 |
| Rahul Verma | `rahul.verma@vitpune.ac.in` | VITP2022CSE005 | CSE | 7 |
| Riya Malhotra | `riya.malhotra@vitpune.ac.in` | VITP2022CSE006 | CSE | 7 |
| Siddharth Joshi | `siddharth.joshi@vitpune.ac.in` | VITP2022ECE004 | ECE | 7 |
| Sneha Kulkarni | `sneha.kulkarni@vitpune.ac.in` | VITP2022ECE005 | ECE | 7 |
| Vikram Nair | `vikram.nair@vitpune.ac.in` | VITP2024CSE007 | CSE | 3 |
| Tanvi Shah | `tanvi.shah@vitpune.ac.in` | VITP2024CSE008 | CSE | 3 |
| Ankit Desai | `ankit.desai@vitpune.ac.in` | VITP2024ECE006 | ECE | 3 |
| Pooja Menon | `pooja.menon@vitpune.ac.in` | VITP2024ECE007 | ECE | 3 |

## Quick Test Accounts

### For Testing Admin Features
```
Email: admin@vitpune.ac.in
Password: admin123
Portal: /admin/login
```

### For Testing Student Features
```
Email: aarav.sharma@vitpune.ac.in
Password: student123
Portal: /student/login
```

## Login URLs

### Development Server
- **Landing Page:** http://localhost:3000/
- **Student Login:** http://localhost:3000/student/login
- **Admin/Faculty Login:** http://localhost:3000/admin/login

### After Login Redirects
- **Student Dashboard:** http://localhost:3000/student/dashboard
- **Admin Dashboard:** http://localhost:3000/admin/dashboard

## Testing Route Protection

### Test Scenario 1: Student Access
1. Login as student: `aarav.sharma@vitpune.ac.in` / `student123`
2. ✅ Can access: `/student/dashboard`, `/student/exams`, `/student/results`
3. ❌ Cannot access: `/admin/dashboard` (redirects to `/student/dashboard`)

### Test Scenario 2: Admin Access
1. Login as admin: `admin@vitpune.ac.in` / `admin123`
2. ✅ Can access: `/admin/dashboard`, `/admin/exams`, `/admin/questions`
3. ❌ Cannot access: `/student/dashboard` (redirects to `/admin/dashboard`)

### Test Scenario 3: Unauthenticated Access
1. Open browser in incognito mode
2. Try to access `/student/dashboard`
3. ❌ Redirects to `/student/login`
4. Try to access `/admin/dashboard`
5. ❌ Redirects to `/admin/login`

## API Testing

### Admin Login API
```bash
curl -X POST http://localhost:3000/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@vitpune.ac.in",
    "password": "admin123"
  }'
```

### Student Login API
```bash
curl -X POST http://localhost:3000/api/auth/student/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "aarav.sharma@vitpune.ac.in",
    "password": "student123"
  }'
```

## Password Summary

| Role | Password |
|------|----------|
| Admin | `admin123` |
| Faculty | `faculty123` |
| All Students | `student123` |

## Database Verification

To verify the database is properly seeded:

```bash
# Run verification script
npm run db:verify

# Expected output:
# ✓ Users: 22 (2 admin/faculty + 20 students)
# ✓ Candidates: 20
# ✓ Subjects: 6
# ✓ Courses: 12
# ✓ Questions: 50+
# ✓ Exams: 6+
```

## Reset Database

If you need to reset and reseed the database:

```bash
npm run db:reset
```

This will:
1. Drop all tables
2. Recreate schema
3. Seed with test data
4. Verify seeding was successful

## Security Notes

⚠️ **IMPORTANT - Development Only**

These credentials are for **development and testing only**:

- ✅ Use for local development
- ✅ Use for testing features
- ✅ Use for demonstrations
- ❌ **NEVER** use in production
- ❌ **NEVER** commit to public repositories
- ❌ **NEVER** share publicly

### For Production

Before deploying to production:

1. ✅ Change all default passwords
2. ✅ Use strong, unique passwords (min 12 characters)
3. ✅ Implement password reset functionality
4. ✅ Enable two-factor authentication
5. ✅ Use environment variables for sensitive data
6. ✅ Implement rate limiting on login endpoints
7. ✅ Add CAPTCHA for login forms
8. ✅ Enable audit logging for authentication events

## Troubleshooting

### "Invalid credentials" error

**Check 1: Database is seeded**
```bash
npm run db:verify
```

**Check 2: Correct email format**
- Must include `@vitpune.ac.in`
- Example: `aarav.sharma@vitpune.ac.in` (not `aarav.sharma@vit.ac.in`)

**Check 3: Correct password**
- Passwords are case-sensitive
- Student password: `student123` (all lowercase)
- Admin password: `admin123` (all lowercase)

**Check 4: Reset database**
```bash
npm run db:reset
```

### Cannot access protected routes

**Check 1: Logged in successfully**
- Check browser console for errors
- Verify token is stored in localStorage and cookies

**Check 2: Correct role**
- Students can only access `/student/*` routes
- Admins can only access `/admin/*` routes

**Check 3: Clear browser data**
- Clear cookies and localStorage
- Try logging in again

### Session expires immediately

**Check 1: Cookie settings**
- Cookies should have 7-day expiration
- Check browser DevTools > Application > Cookies

**Check 2: Server time**
- Ensure server time is correct
- JWT tokens use timestamps for validation

## Additional Resources

- **Database Schema:** See `lib/db/schema.ts`
- **Seed Data:** See `lib/db/seed.ts`
- **Route Protection:** See `middleware.ts`
- **Auth Service:** See `lib/services/auth.service.ts`
- **Login APIs:** See `app/api/auth/*/login/route.ts`

## Quick Copy-Paste Credentials

### Student (Most Common)
```
aarav.sharma@vitpune.ac.in
student123
```

### Admin
```
admin@vitpune.ac.in
admin123
```

### Faculty
```
faculty@vitpune.ac.in
faculty123
```

---

**Last Updated:** After Task 11 - Route Protection Implementation
**System Status:** ✅ All authentication and route protection features working
