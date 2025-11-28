import { getDatabase } from './index';
import bcrypt from 'bcrypt';

/**
 * Seed the database with initial data for VIT Pune context
 */
export async function seedDatabase(): Promise<void> {
  console.log('Starting database seeding...');
  
  const db = getDatabase();

  try {
    // Check if data already exists
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    if (userCount.count > 0) {
      console.log('Database already seeded, skipping...');
      return;
    }

    // Hash passwords outside of transaction (async operation)
    console.log('Preparing user credentials...');
    const adminPassword = await bcrypt.hash('admin123', 10);
    const facultyPassword = await bcrypt.hash('faculty123', 10);
    const studentPassword = await bcrypt.hash('student123', 10);

    const seed = db.transaction(() => {
      // Seed users
      console.log('Seeding users...');
      
      const adminResult = db.prepare(`
        INSERT INTO users (email, password_hash, role)
        VALUES (?, ?, ?)
      `).run('admin@vitpune.ac.in', adminPassword, 'admin');
      
      const facultyResult = db.prepare(`
        INSERT INTO users (email, password_hash, role)
        VALUES (?, ?, ?)
      `).run('faculty@vitpune.ac.in', facultyPassword, 'faculty');
      
      console.log(`  ✓ Created ${2} users`);

      // Seed subjects (VIT Pune Indian context)
      console.log('Seeding subjects...');
      const subjects = [
        { code: 'CS201', name: 'Data Structures and Algorithms', credits: 4, department: 'CSE', description: 'Fundamental data structures and algorithmic techniques' },
        { code: 'CS202', name: 'Database Management Systems', credits: 4, department: 'CSE', description: 'Relational databases, SQL, and database design' },
        { code: 'CS203', name: 'Object Oriented Programming', credits: 4, department: 'CSE', description: 'OOP concepts using Java and C++' },
        { code: 'CS204', name: 'Data Science Fundamentals', credits: 3, department: 'CSE', description: 'Introduction to data analysis and machine learning' },
        { code: 'EC201', name: 'Logic Design', credits: 3, department: 'ECE', description: 'Digital logic circuits and Boolean algebra' },
        { code: 'EC202', name: 'Microprocessor and Interfacing', credits: 4, department: 'ECE', description: '8086 microprocessor architecture and programming' },
      ];

      const subjectIds: number[] = [];
      for (const subject of subjects) {
        const result = db.prepare(`
          INSERT INTO subjects (code, name, credits, department, description)
          VALUES (?, ?, ?, ?, ?)
        `).run(subject.code, subject.name, subject.credits, subject.department, subject.description);
        subjectIds.push(result.lastInsertRowid as number);
      }
      console.log(`  ✓ Created ${subjects.length} subjects`);

      // Seed courses for each subject
      console.log('Seeding courses...');
      const courses = [
        // CS201 - DSA courses
        { code: 'CS201-S3-2024', name: 'Data Structures and Algorithms - Sem 3', subjectId: subjectIds[0], semester: 3, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'DSA course for 3rd semester CSE students' },
        { code: 'CS201-S5-2024', name: 'Data Structures and Algorithms - Sem 5', subjectId: subjectIds[0], semester: 5, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'DSA course for 5th semester CSE students' },
        
        // CS202 - DBMS courses
        { code: 'CS202-S5-2024', name: 'Database Management Systems - Sem 5', subjectId: subjectIds[1], semester: 5, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'DBMS course for 5th semester CSE students' },
        { code: 'CS202-S7-2024', name: 'Database Management Systems - Sem 7', subjectId: subjectIds[1], semester: 7, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'DBMS course for 7th semester CSE students' },
        
        // CS203 - OOPS courses
        { code: 'CS203-S3-2024', name: 'Object Oriented Programming - Sem 3', subjectId: subjectIds[2], semester: 3, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'OOPS course for 3rd semester CSE students' },
        { code: 'CS203-S5-2024', name: 'Object Oriented Programming - Sem 5', subjectId: subjectIds[2], semester: 5, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'OOPS course for 5th semester CSE students' },
        
        // CS204 - Data Science courses
        { code: 'CS204-S5-2024', name: 'Data Science Fundamentals - Sem 5', subjectId: subjectIds[3], semester: 5, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'Data Science course for 5th semester CSE students' },
        { code: 'CS204-S7-2024', name: 'Data Science Fundamentals - Sem 7', subjectId: subjectIds[3], semester: 7, department: 'CSE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'Data Science course for 7th semester CSE students' },
        
        // EC201 - Logic Design courses
        { code: 'EC201-S3-2024', name: 'Logic Design - Sem 3', subjectId: subjectIds[4], semester: 3, department: 'ECE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'Logic Design course for 3rd semester ECE students' },
        { code: 'EC201-S5-2024', name: 'Logic Design - Sem 5', subjectId: subjectIds[4], semester: 5, department: 'ECE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'Logic Design course for 5th semester ECE students' },
        
        // EC202 - Microprocessor courses
        { code: 'EC202-S5-2024', name: 'Microprocessor and Interfacing - Sem 5', subjectId: subjectIds[5], semester: 5, department: 'ECE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'Microprocessor course for 5th semester ECE students' },
        { code: 'EC202-S7-2024', name: 'Microprocessor and Interfacing - Sem 7', subjectId: subjectIds[5], semester: 7, department: 'ECE', facultyId: facultyResult.lastInsertRowid, academicYear: '2024-25', description: 'Microprocessor course for 7th semester ECE students' },
      ];

      const courseIds: number[] = [];
      for (const course of courses) {
        const result = db.prepare(`
          INSERT INTO courses (code, name, subject_id, semester, department, faculty_id, academic_year, description)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(course.code, course.name, course.subjectId, course.semester, course.department, course.facultyId, course.academicYear, course.description);
        courseIds.push(result.lastInsertRowid as number);
      }
      console.log(`  ✓ Created ${courses.length} courses`);

      // Seed candidates with Indian names
      console.log('Seeding candidates...');
      const candidates = [
        { name: 'Aarav Sharma', email: 'aarav.sharma@vitpune.ac.in', enrollment: 'VITP2023CSE001', department: 'CSE', semester: 5, phone: '+91-9876543210' },
        { name: 'Priya Iyer', email: 'priya.iyer@vitpune.ac.in', enrollment: 'VITP2023CSE002', department: 'CSE', semester: 5, phone: '+91-9876543211' },
        { name: 'Arjun Patel', email: 'arjun.patel@vitpune.ac.in', enrollment: 'VITP2023CSE003', department: 'CSE', semester: 5, phone: '+91-9876543212' },
        { name: 'Ananya Mehta', email: 'ananya.mehta@vitpune.ac.in', enrollment: 'VITP2023CSE004', department: 'CSE', semester: 5, phone: '+91-9876543213' },
        { name: 'Rohan Gupta', email: 'rohan.gupta@vitpune.ac.in', enrollment: 'VITP2023ECE001', department: 'ECE', semester: 5, phone: '+91-9876543214' },
        { name: 'Diya Kapoor', email: 'diya.kapoor@vitpune.ac.in', enrollment: 'VITP2023ECE002', department: 'ECE', semester: 5, phone: '+91-9876543215' },
        { name: 'Vivek Kumar', email: 'vivek.kumar@vitpune.ac.in', enrollment: 'VITP2023ECE003', department: 'ECE', semester: 5, phone: '+91-9876543216' },
        { name: 'Ishita Rao', email: 'ishita.rao@vitpune.ac.in', enrollment: 'VITP2023MEC001', department: 'MEC', semester: 5, phone: '+91-9876543217' },
        { name: 'Aditya Singh', email: 'aditya.singh@vitpune.ac.in', enrollment: 'VITP2023MEC002', department: 'MEC', semester: 5, phone: '+91-9876543218' },
        { name: 'Kavya Pillai', email: 'kavya.pillai@vitpune.ac.in', enrollment: 'VITP2023MEC003', department: 'MEC', semester: 5, phone: '+91-9876543219' },
        { name: 'Karthik Reddy', email: 'karthik.reddy@vitpune.ac.in', enrollment: 'VITP2023CIV001', department: 'CIV', semester: 5, phone: '+91-9876543220' },
        { name: 'Neha Agarwal', email: 'neha.agarwal@vitpune.ac.in', enrollment: 'VITP2023CIV002', department: 'CIV', semester: 5, phone: '+91-9876543221' },
        { name: 'Rahul Verma', email: 'rahul.verma@vitpune.ac.in', enrollment: 'VITP2022CSE005', department: 'CSE', semester: 7, phone: '+91-9876543222' },
        { name: 'Riya Malhotra', email: 'riya.malhotra@vitpune.ac.in', enrollment: 'VITP2022CSE006', department: 'CSE', semester: 7, phone: '+91-9876543223' },
        { name: 'Siddharth Joshi', email: 'siddharth.joshi@vitpune.ac.in', enrollment: 'VITP2022ECE004', department: 'ECE', semester: 7, phone: '+91-9876543224' },
        { name: 'Sneha Kulkarni', email: 'sneha.kulkarni@vitpune.ac.in', enrollment: 'VITP2022ECE005', department: 'ECE', semester: 7, phone: '+91-9876543225' },
        { name: 'Vikram Nair', email: 'vikram.nair@vitpune.ac.in', enrollment: 'VITP2024CSE007', department: 'CSE', semester: 3, phone: '+91-9876543226' },
        { name: 'Tanvi Shah', email: 'tanvi.shah@vitpune.ac.in', enrollment: 'VITP2024CSE008', department: 'CSE', semester: 3, phone: '+91-9876543227' },
        { name: 'Ankit Desai', email: 'ankit.desai@vitpune.ac.in', enrollment: 'VITP2024ECE006', department: 'ECE', semester: 3, phone: '+91-9876543228' },
        { name: 'Pooja Menon', email: 'pooja.menon@vitpune.ac.in', enrollment: 'VITP2024ECE007', department: 'ECE', semester: 3, phone: '+91-9876543229' },
      ];

      // Create student users for each candidate
      console.log('Creating student user accounts...');
      const studentUserIds: number[] = [];
      
      for (const candidate of candidates) {
        const userResult = db.prepare(`
          INSERT INTO users (email, password_hash, role)
          VALUES (?, ?, ?)
        `).run(candidate.email, studentPassword, 'student');
        studentUserIds.push(userResult.lastInsertRowid as number);
      }
      console.log(`  ✓ Created ${studentUserIds.length} student user accounts`);

      // Now create candidates linked to users
      const candidateIds: number[] = [];
      for (let i = 0; i < candidates.length; i++) {
        const candidate = candidates[i];
        const result = db.prepare(`
          INSERT INTO candidates (user_id, name, email, enrollment_number, department, semester, phone)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(studentUserIds[i], candidate.name, candidate.email, candidate.enrollment, candidate.department, candidate.semester, candidate.phone);
        candidateIds.push(result.lastInsertRowid as number);
      }
      console.log(`  ✓ Created ${candidates.length} candidates`);

      // Seed course enrollments based on department and semester
      console.log('Seeding course enrollments...');
      const enrollments = [];
      const enrollmentDate = '2024-08-01';
      
      // Helper function to find course IDs by department and semester
      const findCourseIds = (dept: string, sem: number) => {
        return courses
          .map((course, index) => ({ course, index }))
          .filter(({ course }) => course.department === dept && course.semester === sem)
          .map(({ index }) => courseIds[index]);
      };

      // Enroll each candidate in courses matching their department and semester
      for (let i = 0; i < candidates.length; i++) {
        const candidate = candidates[i];
        const candidateId = candidateIds[i];
        const matchingCourseIds = findCourseIds(candidate.department, candidate.semester);
        
        for (const courseId of matchingCourseIds) {
          enrollments.push({
            courseId,
            candidateId,
            enrollmentDate,
            status: 'active'
          });
        }
      }

      // Insert all enrollments
      for (const enrollment of enrollments) {
        db.prepare(`
          INSERT INTO course_enrollments (course_id, candidate_id, enrollment_date, status)
          VALUES (?, ?, ?, ?)
        `).run(enrollment.courseId, enrollment.candidateId, enrollment.enrollmentDate, enrollment.status);
      }
      console.log(`  ✓ Created ${enrollments.length} course enrollments`);

      // Seed questions for each subject
      console.log('Seeding questions...');
      let questionCount = 0;

      // DSA Questions (CS201)
      const dsaQuestions = [
        { text: 'What is the time complexity of binary search?', type: 'mcq', options: JSON.stringify(['O(n)', 'O(log n)', 'O(n^2)', 'O(1)']), answer: 'O(log n)', difficulty: 'easy', marks: 2 },
        { text: 'Which data structure uses LIFO principle?', type: 'mcq', options: JSON.stringify(['Queue', 'Stack', 'Tree', 'Graph']), answer: 'Stack', difficulty: 'easy', marks: 2 },
        { text: 'What is the worst-case time complexity of QuickSort?', type: 'mcq', options: JSON.stringify(['O(n log n)', 'O(n^2)', 'O(n)', 'O(log n)']), answer: 'O(n^2)', difficulty: 'medium', marks: 3 },
        { text: 'In a binary search tree, the left child is always smaller than the parent node.', type: 'true_false', options: null, answer: 'true', difficulty: 'easy', marks: 1 },
        { text: 'What is the space complexity of merge sort?', type: 'mcq', options: JSON.stringify(['O(1)', 'O(log n)', 'O(n)', 'O(n^2)']), answer: 'O(n)', difficulty: 'medium', marks: 3 },
        { text: 'Which traversal of binary tree visits root node first?', type: 'mcq', options: JSON.stringify(['Inorder', 'Preorder', 'Postorder', 'Level order']), answer: 'Preorder', difficulty: 'easy', marks: 2 },
        { text: 'Hash tables provide O(1) average case lookup time.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
        { text: 'What is the maximum number of nodes in a binary tree of height h?', type: 'mcq', options: JSON.stringify(['2^h', '2^h - 1', '2^(h+1) - 1', '2^(h-1)']), answer: '2^(h+1) - 1', difficulty: 'hard', marks: 4 },
      ];

      for (const q of dsaQuestions) {
        db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(subjectIds[0], q.text, q.type, q.options, q.answer, q.difficulty, q.marks);
        questionCount++;
      }

      // DBMS Questions (CS202)
      const dbmsQuestions = [
        { text: 'What does ACID stand for in database transactions?', type: 'mcq', options: JSON.stringify(['Atomicity, Consistency, Isolation, Durability', 'Accuracy, Consistency, Integrity, Durability', 'Atomicity, Correctness, Isolation, Dependency', 'Accuracy, Correctness, Integrity, Dependency']), answer: 'Atomicity, Consistency, Isolation, Durability', difficulty: 'easy', marks: 2 },
        { text: 'Which normal form eliminates transitive dependencies?', type: 'mcq', options: JSON.stringify(['1NF', '2NF', '3NF', 'BCNF']), answer: '3NF', difficulty: 'medium', marks: 3 },
        { text: 'A foreign key can contain NULL values.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
        { text: 'What is the purpose of indexing in databases?', type: 'mcq', options: JSON.stringify(['To speed up queries', 'To save storage', 'To enforce constraints', 'To backup data']), answer: 'To speed up queries', difficulty: 'easy', marks: 2 },
        { text: 'Which SQL command is used to remove a table?', type: 'mcq', options: JSON.stringify(['DELETE', 'REMOVE', 'DROP', 'TRUNCATE']), answer: 'DROP', difficulty: 'easy', marks: 2 },
        { text: 'A primary key can have duplicate values.', type: 'true_false', options: null, answer: 'false', difficulty: 'easy', marks: 1 },
        { text: 'What is a deadlock in database systems?', type: 'short_answer', options: null, answer: 'A situation where two or more transactions are waiting for each other to release locks', difficulty: 'hard', marks: 4 },
        { text: 'Which join returns all rows from both tables?', type: 'mcq', options: JSON.stringify(['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL OUTER JOIN']), answer: 'FULL OUTER JOIN', difficulty: 'medium', marks: 3 },
      ];

      for (const q of dbmsQuestions) {
        db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(subjectIds[1], q.text, q.type, q.options, q.answer, q.difficulty, q.marks);
        questionCount++;
      }

      // OOPS Questions (CS203)
      const oopsQuestions = [
        { text: 'What are the four pillars of OOP?', type: 'mcq', options: JSON.stringify(['Encapsulation, Inheritance, Polymorphism, Abstraction', 'Classes, Objects, Methods, Variables', 'Public, Private, Protected, Static', 'Constructor, Destructor, Methods, Properties']), answer: 'Encapsulation, Inheritance, Polymorphism, Abstraction', difficulty: 'easy', marks: 2 },
        { text: 'Method overloading is an example of compile-time polymorphism.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
        { text: 'Which keyword is used to inherit a class in Java?', type: 'mcq', options: JSON.stringify(['inherits', 'extends', 'implements', 'super']), answer: 'extends', difficulty: 'easy', marks: 2 },
        { text: 'An abstract class can be instantiated.', type: 'true_false', options: null, answer: 'false', difficulty: 'easy', marks: 1 },
        { text: 'What is the purpose of a constructor?', type: 'mcq', options: JSON.stringify(['To destroy objects', 'To initialize objects', 'To copy objects', 'To compare objects']), answer: 'To initialize objects', difficulty: 'easy', marks: 2 },
        { text: 'Multiple inheritance is supported in Java through classes.', type: 'true_false', options: null, answer: 'false', difficulty: 'medium', marks: 2 },
        { text: 'What is method overriding?', type: 'short_answer', options: null, answer: 'Redefining a parent class method in a child class with the same signature', difficulty: 'medium', marks: 3 },
        { text: 'Which access modifier makes a member accessible only within the same class?', type: 'mcq', options: JSON.stringify(['public', 'private', 'protected', 'default']), answer: 'private', difficulty: 'easy', marks: 2 },
      ];

      for (const q of oopsQuestions) {
        db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(subjectIds[2], q.text, q.type, q.options, q.answer, q.difficulty, q.marks);
        questionCount++;
      }

      // Data Science Questions (CS204)
      const dsQuestions = [
        { text: 'What is the purpose of data normalization?', type: 'mcq', options: JSON.stringify(['To scale features to similar ranges', 'To remove outliers', 'To add more features', 'To delete data']), answer: 'To scale features to similar ranges', difficulty: 'medium', marks: 3 },
        { text: 'Machine learning is a subset of artificial intelligence.', type: 'true_false', options: null, answer: 'true', difficulty: 'easy', marks: 1 },
        { text: 'Which algorithm is used for classification?', type: 'mcq', options: JSON.stringify(['Linear Regression', 'K-Means', 'Decision Tree', 'PCA']), answer: 'Decision Tree', difficulty: 'medium', marks: 3 },
        { text: 'What does CSV stand for?', type: 'mcq', options: JSON.stringify(['Comma Separated Values', 'Character Separated Values', 'Column Separated Values', 'Cell Separated Values']), answer: 'Comma Separated Values', difficulty: 'easy', marks: 2 },
        { text: 'Overfitting occurs when a model performs well on training data but poorly on test data.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
        { text: 'Which library is commonly used for data manipulation in Python?', type: 'mcq', options: JSON.stringify(['NumPy', 'Pandas', 'Matplotlib', 'Scikit-learn']), answer: 'Pandas', difficulty: 'easy', marks: 2 },
        { text: 'What is the purpose of cross-validation?', type: 'short_answer', options: null, answer: 'To assess model performance and prevent overfitting by testing on multiple data splits', difficulty: 'hard', marks: 4 },
        { text: 'Supervised learning requires labeled data.', type: 'true_false', options: null, answer: 'true', difficulty: 'easy', marks: 1 },
      ];

      for (const q of dsQuestions) {
        db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(subjectIds[3], q.text, q.type, q.options, q.answer, q.difficulty, q.marks);
        questionCount++;
      }

      // Logic Design Questions (EC201)
      const ldQuestions = [
        { text: 'What is a truth table?', type: 'mcq', options: JSON.stringify(['A table showing all possible input combinations and outputs', 'A table of boolean values', 'A table of logic gates', 'A table of circuit diagrams']), answer: 'A table showing all possible input combinations and outputs', difficulty: 'easy', marks: 2 },
        { text: 'De Morgan\'s theorem states that NOT(A AND B) = NOT(A) OR NOT(B).', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
        { text: 'How many input combinations are possible for a 3-input logic gate?', type: 'mcq', options: JSON.stringify(['3', '6', '8', '9']), answer: '8', difficulty: 'easy', marks: 2 },
        { text: 'Which gate produces output 1 only when all inputs are 1?', type: 'mcq', options: JSON.stringify(['OR', 'AND', 'NAND', 'XOR']), answer: 'AND', difficulty: 'easy', marks: 2 },
        { text: 'A flip-flop is a sequential circuit.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
        { text: 'What is the output of XOR gate when both inputs are same?', type: 'mcq', options: JSON.stringify(['0', '1', 'Undefined', 'High impedance']), answer: '0', difficulty: 'easy', marks: 2 },
        { text: 'What is a Karnaugh map used for?', type: 'short_answer', options: null, answer: 'Simplifying boolean expressions and minimizing logic circuits', difficulty: 'hard', marks: 4 },
        { text: 'NAND and NOR gates are universal gates.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
      ];

      for (const q of ldQuestions) {
        db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(subjectIds[4], q.text, q.type, q.options, q.answer, q.difficulty, q.marks);
        questionCount++;
      }

      // Microprocessor Questions (EC202)
      const mpQuestions = [
        { text: 'What is the data bus width of 8086 microprocessor?', type: 'mcq', options: JSON.stringify(['8 bits', '16 bits', '32 bits', '64 bits']), answer: '16 bits', difficulty: 'easy', marks: 2 },
        { text: 'The 8086 microprocessor has a 20-bit address bus.', type: 'true_false', options: null, answer: 'true', difficulty: 'easy', marks: 1 },
        { text: 'Which register is used as a stack pointer in 8086?', type: 'mcq', options: JSON.stringify(['AX', 'BX', 'SP', 'BP']), answer: 'SP', difficulty: 'medium', marks: 3 },
        { text: 'What does MOV instruction do?', type: 'mcq', options: JSON.stringify(['Moves data between registers/memory', 'Multiplies two numbers', 'Modifies flags', 'Moves the program counter']), answer: 'Moves data between registers/memory', difficulty: 'easy', marks: 2 },
        { text: 'Interrupts can be disabled in 8086.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
        { text: 'How many general purpose registers are there in 8086?', type: 'mcq', options: JSON.stringify(['4', '6', '8', '16']), answer: '8', difficulty: 'medium', marks: 3 },
        { text: 'What is the purpose of the instruction pointer (IP)?', type: 'short_answer', options: null, answer: 'To hold the offset address of the next instruction to be executed', difficulty: 'hard', marks: 4 },
        { text: 'The 8086 operates in minimum and maximum modes.', type: 'true_false', options: null, answer: 'true', difficulty: 'medium', marks: 2 },
      ];

      for (const q of mpQuestions) {
        db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(subjectIds[5], q.text, q.type, q.options, q.answer, q.difficulty, q.marks);
        questionCount++;
      }

      // Additional questions to reach 50+
      const additionalQuestions = [
        { subjectId: subjectIds[0], text: 'What is the best case time complexity of insertion sort?', type: 'mcq', options: JSON.stringify(['O(n)', 'O(n log n)', 'O(n^2)', 'O(1)']), answer: 'O(n)', difficulty: 'medium', marks: 3 },
        { subjectId: subjectIds[1], text: 'Normalization helps in reducing data redundancy.', type: 'true_false', options: null, answer: 'true', difficulty: 'easy', marks: 1 },
      ];

      for (const q of additionalQuestions) {
        db.prepare(`
          INSERT INTO questions (subject_id, question_text, question_type, options, correct_answer, difficulty, marks)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(q.subjectId, q.text, q.type, q.options, q.answer, q.difficulty, q.marks);
        questionCount++;
      }

      console.log(`  ✓ Created ${questionCount} questions`);

      // Seed exams
      console.log('Seeding exams...');
      const exams = [
        { title: 'DSA Mid-Term Exam', subjectId: subjectIds[0], description: 'Mid-semester examination for Data Structures and Algorithms', duration: 90, totalMarks: 50, passingMarks: 25, scheduledDate: '2024-10-15 10:00:00', status: 'published' },
        { title: 'DBMS Final Exam', subjectId: subjectIds[1], description: 'Final examination for Database Management Systems', duration: 120, totalMarks: 100, passingMarks: 40, scheduledDate: '2024-11-20 14:00:00', status: 'published' },
        { title: 'OOPS Quiz 1', subjectId: subjectIds[2], description: 'First quiz on Object Oriented Programming concepts', duration: 30, totalMarks: 20, passingMarks: 10, scheduledDate: '2024-09-25 11:00:00', status: 'published' },
        { title: 'Data Science Mid-Term', subjectId: subjectIds[3], description: 'Mid-semester exam covering data analysis and ML basics', duration: 90, totalMarks: 60, passingMarks: 30, scheduledDate: '2024-10-18 09:00:00', status: 'published' },
        { title: 'Logic Design Final Exam', subjectId: subjectIds[4], description: 'Comprehensive exam on digital logic and circuits', duration: 120, totalMarks: 80, passingMarks: 32, scheduledDate: '2024-11-25 10:00:00', status: 'published' },
        { title: 'Microprocessor Mid-Term', subjectId: subjectIds[5], description: '8086 architecture and programming exam', duration: 90, totalMarks: 50, passingMarks: 25, scheduledDate: '2024-10-22 14:00:00', status: 'published' },
      ];

      const examIds: number[] = [];
      for (const exam of exams) {
        const result = db.prepare(`
          INSERT INTO exams (title, subject_id, description, duration_minutes, total_marks, passing_marks, scheduled_date, status, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(exam.title, exam.subjectId, exam.description, exam.duration, exam.totalMarks, exam.passingMarks, exam.scheduledDate, exam.status, adminResult.lastInsertRowid);
        examIds.push(result.lastInsertRowid as number);
      }
      console.log(`  ✓ Created ${exams.length} exams`);

      // Assign exams to courses
      console.log('Assigning exams to courses...');
      const examAssignments = [
        // DSA Mid-Term to DSA courses (Sem 3 and 5)
        { examId: examIds[0], courseId: courseIds[0] }, // CS201-S3-2024
        { examId: examIds[0], courseId: courseIds[1] }, // CS201-S5-2024
        
        // DBMS Final to DBMS courses (Sem 5 and 7)
        { examId: examIds[1], courseId: courseIds[2] }, // CS202-S5-2024
        { examId: examIds[1], courseId: courseIds[3] }, // CS202-S7-2024
        
        // OOPS Quiz to OOPS courses (Sem 3 and 5)
        { examId: examIds[2], courseId: courseIds[4] }, // CS203-S3-2024
        { examId: examIds[2], courseId: courseIds[5] }, // CS203-S5-2024
        
        // Data Science Mid-Term to DS courses (Sem 5 and 7)
        { examId: examIds[3], courseId: courseIds[6] }, // CS204-S5-2024
        { examId: examIds[3], courseId: courseIds[7] }, // CS204-S7-2024
        
        // Logic Design Final to LD courses (Sem 3 and 5)
        { examId: examIds[4], courseId: courseIds[8] }, // EC201-S3-2024
        { examId: examIds[4], courseId: courseIds[9] }, // EC201-S5-2024
        
        // Microprocessor Mid-Term to MP courses (Sem 5 and 7)
        { examId: examIds[5], courseId: courseIds[10] }, // EC202-S5-2024
        { examId: examIds[5], courseId: courseIds[11] }, // EC202-S7-2024
      ];

      for (const assignment of examAssignments) {
        db.prepare(`
          INSERT INTO exam_course_assignments (exam_id, course_id, assigned_by)
          VALUES (?, ?, ?)
        `).run(assignment.examId, assignment.courseId, adminResult.lastInsertRowid);
      }
      console.log(`  ✓ Created ${examAssignments.length} exam-course assignments`);

      // Associate questions with exams
      console.log('Associating questions with exams...');
      const questionIds = db.prepare('SELECT id, subject_id FROM questions ORDER BY id').all() as Array<{ id: number; subject_id: number }>;
      
      let examQuestionCount = 0;
      for (let i = 0; i < examIds.length; i++) {
        const examId = examIds[i];
        const subjectId = subjectIds[i];
        
        // Get questions for this subject
        const subjectQuestions = questionIds.filter(q => q.subject_id === subjectId);
        
        // Add questions to exam (use all questions for the subject)
        subjectQuestions.forEach((q, index) => {
          db.prepare(`
            INSERT INTO exam_questions (exam_id, question_id, question_order)
            VALUES (?, ?, ?)
          `).run(examId, q.id, index + 1);
          examQuestionCount++;
        });
      }
      console.log(`  ✓ Associated ${examQuestionCount} questions with exams`);

      // Seed exam attempts and results
      console.log('Seeding exam attempts and results...');
      const attempts = [
        // DSA Mid-Term attempts
        { examId: examIds[0], candidateId: candidateIds[0], startTime: '2024-10-15 10:00:00', endTime: '2024-10-15 11:25:00', status: 'submitted' },
        { examId: examIds[0], candidateId: candidateIds[1], startTime: '2024-10-15 10:00:00', endTime: '2024-10-15 11:30:00', status: 'submitted' },
        { examId: examIds[0], candidateId: candidateIds[2], startTime: '2024-10-15 10:00:00', endTime: '2024-10-15 11:20:00', status: 'submitted' },
        // DBMS Final attempts
        { examId: examIds[1], candidateId: candidateIds[0], startTime: '2024-11-20 14:00:00', endTime: '2024-11-20 15:55:00', status: 'submitted' },
        { examId: examIds[1], candidateId: candidateIds[1], startTime: '2024-11-20 14:00:00', endTime: '2024-11-20 16:00:00', status: 'submitted' },
        // OOPS Quiz attempts
        { examId: examIds[2], candidateId: candidateIds[0], startTime: '2024-09-25 11:00:00', endTime: '2024-09-25 11:28:00', status: 'submitted' },
        { examId: examIds[2], candidateId: candidateIds[3], startTime: '2024-09-25 11:00:00', endTime: '2024-09-25 11:25:00', status: 'submitted' },
        // Data Science attempts
        { examId: examIds[3], candidateId: candidateIds[0], startTime: '2024-10-18 09:00:00', endTime: '2024-10-18 10:25:00', status: 'submitted' },
        // Logic Design attempts
        { examId: examIds[4], candidateId: candidateIds[4], startTime: '2024-11-25 10:00:00', endTime: '2024-11-25 11:50:00', status: 'submitted' },
        { examId: examIds[4], candidateId: candidateIds[5], startTime: '2024-11-25 10:00:00', endTime: '2024-11-25 11:55:00', status: 'submitted' },
        // Microprocessor attempts
        { examId: examIds[5], candidateId: candidateIds[4], startTime: '2024-10-22 14:00:00', endTime: '2024-10-22 15:20:00', status: 'submitted' },
        { examId: examIds[5], candidateId: candidateIds[6], startTime: '2024-10-22 14:00:00', endTime: '2024-10-22 15:25:00', status: 'submitted' },
      ];

      const attemptIds: number[] = [];
      for (const attempt of attempts) {
        const result = db.prepare(`
          INSERT INTO exam_attempts (exam_id, candidate_id, start_time, end_time, status)
          VALUES (?, ?, ?, ?, ?)
        `).run(attempt.examId, attempt.candidateId, attempt.startTime, attempt.endTime, attempt.status);
        attemptIds.push(result.lastInsertRowid as number);
      }
      console.log(`  ✓ Created ${attempts.length} exam attempts`);

      // Seed results (mix of pass and fail)
      console.log('Seeding results...');
      const results = [
        // DSA Mid-Term results
        { attemptId: attemptIds[0], candidateId: candidateIds[0], examId: examIds[0], totalMarks: 50, marksObtained: 42, percentage: 84.0, status: 'pass', grade: 'A' },
        { attemptId: attemptIds[1], candidateId: candidateIds[1], examId: examIds[0], totalMarks: 50, marksObtained: 38, percentage: 76.0, status: 'pass', grade: 'B+' },
        { attemptId: attemptIds[2], candidateId: candidateIds[2], examId: examIds[0], totalMarks: 50, marksObtained: 22, percentage: 44.0, status: 'fail', grade: 'F' },
        // DBMS Final results
        { attemptId: attemptIds[3], candidateId: candidateIds[0], examId: examIds[1], totalMarks: 100, marksObtained: 85, percentage: 85.0, status: 'pass', grade: 'A' },
        { attemptId: attemptIds[4], candidateId: candidateIds[1], examId: examIds[1], totalMarks: 100, marksObtained: 72, percentage: 72.0, status: 'pass', grade: 'B' },
        // OOPS Quiz results
        { attemptId: attemptIds[5], candidateId: candidateIds[0], examId: examIds[2], totalMarks: 20, marksObtained: 18, percentage: 90.0, status: 'pass', grade: 'A+' },
        { attemptId: attemptIds[6], candidateId: candidateIds[3], examId: examIds[2], totalMarks: 20, marksObtained: 16, percentage: 80.0, status: 'pass', grade: 'A' },
        // Data Science results
        { attemptId: attemptIds[7], candidateId: candidateIds[0], examId: examIds[3], totalMarks: 60, marksObtained: 52, percentage: 86.67, status: 'pass', grade: 'A' },
        // Logic Design results
        { attemptId: attemptIds[8], candidateId: candidateIds[4], examId: examIds[4], totalMarks: 80, marksObtained: 68, percentage: 85.0, status: 'pass', grade: 'A' },
        { attemptId: attemptIds[9], candidateId: candidateIds[5], examId: examIds[4], totalMarks: 80, marksObtained: 45, percentage: 56.25, status: 'pass', grade: 'C' },
        // Microprocessor results
        { attemptId: attemptIds[10], candidateId: candidateIds[4], examId: examIds[5], totalMarks: 50, marksObtained: 44, percentage: 88.0, status: 'pass', grade: 'A' },
        { attemptId: attemptIds[11], candidateId: candidateIds[6], examId: examIds[5], totalMarks: 50, marksObtained: 35, percentage: 70.0, status: 'pass', grade: 'B' },
      ];

      const resultIds: number[] = [];
      for (const result of results) {
        const res = db.prepare(`
          INSERT INTO results (attempt_id, candidate_id, exam_id, total_marks, marks_obtained, percentage, status, grade)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(result.attemptId, result.candidateId, result.examId, result.totalMarks, result.marksObtained, result.percentage, result.status, result.grade);
        resultIds.push(res.lastInsertRowid as number);
      }
      console.log(`  ✓ Created ${results.length} results`);

      // Seed certifications (only for passed exams)
      console.log('Seeding certifications...');
      const certifications = [];
      
      // Generate certificates for passed results
      for (let i = 0; i < results.length; i++) {
        if (results[i].status === 'pass') {
          const certNumber = `VITP-CERT-2024-${String(i + 1).padStart(4, '0')}`;
          const issueDate = '2024-11-28';
          const filePath = `/data/certificates/${certNumber}.pdf`;
          
          certifications.push({
            resultId: resultIds[i],
            candidateId: results[i].candidateId,
            examId: results[i].examId,
            certificateNumber: certNumber,
            issueDate: issueDate,
            filePath: filePath
          });
        }
      }

      for (const cert of certifications) {
        db.prepare(`
          INSERT INTO certifications (result_id, candidate_id, exam_id, certificate_number, issue_date, file_path)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(cert.resultId, cert.candidateId, cert.examId, cert.certificateNumber, cert.issueDate, cert.filePath);
      }
      console.log(`  ✓ Created ${certifications.length} certifications`);

      console.log('Database seeding completed successfully!');
    });

    // Execute the transaction
    seed();

  } catch (error) {
    console.error('Database seeding failed:', error);
    throw error;
  }
}

// Run seeding when this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('\n✅ Seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Seeding failed:', error);
      process.exit(1);
    });
}
