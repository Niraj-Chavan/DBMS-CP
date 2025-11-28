# Database Setup and Management

This directory contains all database-related code for the Exam and Certification Management System using SQLite.

## Quick Start

### Initialize Database (First Time Setup)

```bash
npm run db:init
```

This command will:
1. Run all database migrations to create tables and indexes
2. Seed the database with Indian context data (VIT Pune)
3. Verify that all tables are created and populated correctly

### Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Initialize | `npm run db:init` | Complete database setup (migrations + seed) |
| Migrate | `npm run db:migrate` | Run database migrations only |
| Seed | `npm run db:seed` | Seed database with sample data |
| Reset | `npm run db:reset` | Drop all tables, recreate, and reseed |
| Verify | `npm run db:verify` | Verify database contents |

## Database Structure

### Tables

The database consists of 11 tables:

1. **users** - System users (admin, faculty, students)
2. **candidates** - Students who take exams
3. **subjects** - Academic subjects (DSA, DBMS, OOPS, etc.)
4. **questions** - Question bank with multiple types
5. **exams** - Exam definitions
6. **exam_questions** - Junction table linking exams to questions
7. **exam_attempts** - Records of candidates taking exams
8. **answers** - Candidate answers to questions
9. **results** - Evaluated exam results
10. **certifications** - Generated certificates for passed exams
11. **sessions** - User authentication sessions

### Seeded Data

The database is seeded with VIT Pune context data:

#### Subjects (6 core subjects)
- **CS201** - Data Structures and Algorithms (4 credits)
- **CS202** - Database Management Systems (4 credits)
- **CS203** - Object Oriented Programming (4 credits)
- **CS204** - Data Science Fundamentals (3 credits)
- **EC201** - Logic Design (3 credits)
- **EC202** - Microprocessor and Interfacing (4 credits)

#### Candidates (20+ students)
- Indian names across 4 departments: CSE, ECE, MEC, CIV
- VIT Pune enrollment format: `VITPYYYYDDDNNN`
- Example: `VITP2023CSE001`

#### Questions (50+ questions)
- Multiple choice questions (MCQ)
- True/False questions
- Short answer questions
- Difficulty levels: easy, medium, hard
- Distributed across all subjects

#### Exams (6+ exams)
- Mid-term and final exams
- Quizzes
- Various subjects and difficulty levels

#### Sample Results and Certifications
- Mix of pass/fail results
- Generated certificates for passed exams
- Certificate format: `VITP-CERT-2024-XXXX`

## File Structure

```
lib/db/
├── README.md           # This file
├── index.ts           # Database connection and utilities
├── schema.ts          # Table definitions and indexes
├── migrations.ts      # Migration system
├── seed.ts           # Seed data script
└── init.ts           # Complete initialization script
```

## Usage Examples

### First Time Setup

```bash
# Clone the repository
git clone <repo-url>
cd exam-management-system

# Install dependencies
npm install

# Initialize database
npm run db:init
```

### Reset Database (Development)

If you need to start fresh:

```bash
npm run db:reset
```

This will:
1. Drop all existing tables
2. Run migrations to recreate schema
3. Reseed with fresh data

### Verify Database Contents

To check what's in the database:

```bash
npm run db:verify
```

This shows:
- Record counts for all tables
- Subject list
- Candidate distribution by department
- Question distribution by subject, type, and difficulty
- Exam list with details
- Results summary
- Sample certificates

## Database Connection

The database uses a singleton pattern to ensure only one connection exists:

```typescript
import { getDatabase } from '@/lib/db';

const db = getDatabase();
const users = db.prepare('SELECT * FROM users').all();
```

### Helper Functions

```typescript
import { query, queryOne, execute, transaction } from '@/lib/db';

// Query multiple rows
const users = query<User>('SELECT * FROM users WHERE role = ?', ['admin']);

// Query single row
const user = queryOne<User>('SELECT * FROM users WHERE id = ?', [1]);

// Execute insert/update/delete
const result = execute('INSERT INTO users (email, role) VALUES (?, ?)', 
  ['user@example.com', 'student']);

// Transaction
transaction(() => {
  execute('INSERT INTO users ...');
  execute('INSERT INTO candidates ...');
});
```

## Migration System

The migration system tracks which migrations have been executed:

- Migrations are idempotent (safe to run multiple times)
- Version tracking prevents duplicate execution
- All migrations run in transactions

### Adding New Migrations

1. Add new migration function in `migrations.ts`
2. Increment version number
3. Add to `runMigrations()` function
4. Run `npm run db:migrate`

## Seed Data Customization

To modify seed data, edit `lib/db/seed.ts`:

- Add more subjects
- Add more candidates with different names
- Add more questions
- Create additional exams

After editing, run:

```bash
npm run db:reset
```

## Database Location

The SQLite database file is located at:

```
data/database.db
```

Additional files:
- `data/database.db-shm` - Shared memory file (WAL mode)
- `data/database.db-wal` - Write-ahead log file (WAL mode)

## Requirements Fulfilled

This implementation fulfills the following requirements:

- **Requirement 1.1**: Complete database schema with all necessary tables
- **Requirement 12.1**: Seed script that populates the database
- **Requirement 12.2**: 20+ candidates with Indian names
- **Requirement 12.3**: 50+ questions across all subjects
- **Requirement 12.4**: 6+ exams covering different subjects
- **Requirement 12.5**: Sample results and certificates

## Troubleshooting

### Database Locked Error

If you get a "database is locked" error:

1. Stop all running processes accessing the database
2. Delete the WAL files: `data/database.db-shm` and `data/database.db-wal`
3. Run `npm run db:reset`

### Missing Tables

If tables are missing:

```bash
npm run db:migrate
```

### No Data

If tables exist but have no data:

```bash
npm run db:seed
```

### Complete Reset

For a complete fresh start:

```bash
# Delete database file
rm data/database.db*

# Reinitialize
npm run db:init
```

## Production Considerations

For production deployment:

1. **Backup**: Regularly backup `data/database.db`
2. **Migrations**: Run migrations before deployment
3. **Seed Data**: Don't run seed script in production (or use production-appropriate data)
4. **Connection Pooling**: SQLite doesn't support multiple connections well; consider PostgreSQL for high-traffic scenarios
5. **File Permissions**: Ensure proper permissions on database file and directory

## Next Steps

After database initialization:

1. Start the development server: `npm run dev`
2. Test API endpoints
3. Connect frontend to backend APIs
4. Implement authentication flow
5. Test exam taking and evaluation
6. Generate certificates

## Support

For issues or questions:
- Check the design document: `.kiro/specs/backend-sqlite-implementation/design.md`
- Check the requirements: `.kiro/specs/backend-sqlite-implementation/requirements.md`
- Review the tasks: `.kiro/specs/backend-sqlite-implementation/tasks.md`
