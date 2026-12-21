import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const dbPath = path.resolve(process.cwd(), 'database.sqlite');
export const db = new Database(dbPath);

// Enable WAL mode and foreign key enforcement for high performance and integrity
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  console.log('Initializing Muhammad Solution UMIS relational database tables...');

  // 1. Roles Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 2. Permissions Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS permissions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      module TEXT NOT NULL,
      description TEXT
    );
  `);

  // 3. Role Permissions Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS role_permissions (
      role_id TEXT NOT NULL,
      permission_id TEXT NOT NULL,
      PRIMARY KEY (role_id, permission_id),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
    );
  `);

  // 4. Users Table (with biometric login flag and passkey credentials)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role_id TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT,
      avatar_url TEXT,
      is_active INTEGER DEFAULT 1,
      two_factor_enabled INTEGER DEFAULT 0,
      biometric_enabled INTEGER DEFAULT 1,
      last_login DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (role_id) REFERENCES roles(id)
    );
  `);

  // Biometric Passkey Credentials Table (WebAuthn / Passkeys)
  db.exec(`
    CREATE TABLE IF NOT EXISTS biometric_credentials (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      credential_id TEXT NOT NULL UNIQUE,
      public_key TEXT,
      device_name TEXT DEFAULT 'Biometric Touch ID / Face ID',
      biometric_type TEXT DEFAULT 'fingerprint', -- fingerprint, face_id, passkey
      last_used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 5. Faculties Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS faculties (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      dean_name TEXT,
      dean_staff_id TEXT,
      description TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 6. Departments Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      faculty_id TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      hod_name TEXT,
      hod_staff_id TEXT,
      department_email TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (faculty_id) REFERENCES faculties(id) ON DELETE CASCADE
    );
  `);

  // 7. Programmes Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS programmes (
      id TEXT PRIMARY KEY,
      department_id TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      degree_type TEXT NOT NULL, -- B.Sc, B.Eng, M.Sc, Ph.D, PGD
      duration_years INTEGER DEFAULT 5,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
    );
  `);

  // 8. Academic Sessions Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS academic_sessions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE, -- e.g. 2025/2026, 2026/2027
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      is_active INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active',
      registration_open INTEGER DEFAULT 1,
      registration_deadline DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 9. Semesters Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS semesters (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      semester_type TEXT NOT NULL, -- First Semester, Second Semester
      is_active INTEGER DEFAULT 0,
      exam_start_date DATE,
      exam_end_date DATE,
      results_published INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id) ON DELETE CASCADE
    );
  `);

  // 10. Staff Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE,
      staff_id_number TEXT NOT NULL UNIQUE, -- e.g. MSU/STAFF/ACAD/2026/000001
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      faculty_id TEXT,
      department_id TEXT,
      position TEXT NOT NULL,
      qualification TEXT,
      employment_date DATE,
      category TEXT NOT NULL, -- Academic, Non-Academic, Administration, Bursary, ICT, Registry
      account_status TEXT DEFAULT 'active',
      avatar_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (faculty_id) REFERENCES faculties(id) ON DELETE SET NULL,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
    );
  `);

  // 11. Students Table (with support from 100L through 500L)
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE,
      matric_number TEXT NOT NULL UNIQUE, -- e.g. MSU/SE/2026/000001
      application_number TEXT UNIQUE,
      full_name TEXT NOT NULL,
      gender TEXT NOT NULL,
      date_of_birth DATE NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      state_of_origin TEXT,
      lga TEXT,
      faculty_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      programme_id TEXT NOT NULL,
      admission_year INTEGER NOT NULL,
      current_level TEXT NOT NULL, -- 100L, 200L, 300L, 400L, 500L
      current_session_id TEXT,
      admission_status TEXT DEFAULT 'admitted', -- admitted, pending, deferred, graduated, withdrawn
      avatar_url TEXT,
      guardian_name TEXT,
      guardian_phone TEXT,
      guardian_address TEXT,
      cumulative_gpa REAL DEFAULT 0.0,
      total_credits_earned INTEGER DEFAULT 0,
      fee_clearance INTEGER DEFAULT 1,
      biometric_enrolled INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (faculty_id) REFERENCES faculties(id),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (programme_id) REFERENCES programmes(id),
      FOREIGN KEY (current_session_id) REFERENCES academic_sessions(id)
    );
  `);

  // 12. Admission Applications Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS admission_applications (
      id TEXT PRIMARY KEY,
      application_number TEXT NOT NULL UNIQUE, -- MSU/APP/2026/UTME/10001
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      gender TEXT NOT NULL,
      date_of_birth DATE NOT NULL,
      state_of_origin TEXT NOT NULL,
      lga TEXT NOT NULL,
      admission_category TEXT NOT NULL, -- UTME, Direct Entry, Postgraduate, Transfer Admission, Diploma
      faculty_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      programme_id TEXT NOT NULL,
      jamb_registration_number TEXT,
      jamb_score INTEGER,
      olevel_exam_type TEXT, -- WAEC, NECO, NABTEB
      olevel_exam_year INTEGER,
      olevel_results_json TEXT,
      passport_url TEXT,
      status TEXT DEFAULT 'Submitted',
      reviewed_by_staff_id TEXT,
      review_notes TEXT,
      admission_letter_url TEXT,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      reviewed_at DATETIME,
      FOREIGN KEY (faculty_id) REFERENCES faculties(id),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (programme_id) REFERENCES programmes(id),
      FOREIGN KEY (reviewed_by_staff_id) REFERENCES staff(id)
    );
  `);

  // 13. Admission Documents Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS admission_documents (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL,
      document_type TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_url TEXT NOT NULL,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      verified INTEGER DEFAULT 0,
      FOREIGN KEY (application_id) REFERENCES admission_applications(id) ON DELETE CASCADE
    );
  `);

  // 14. Courses Table (100L to 500L)
  db.exec(`
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      course_code TEXT NOT NULL UNIQUE, -- e.g. SEN 101, SEN 201, SEN 301, SEN 401, SEN 501
      course_title TEXT NOT NULL,
      description TEXT,
      faculty_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      academic_level TEXT NOT NULL, -- 100L, 200L, 300L, 400L, 500L
      semester TEXT NOT NULL, -- First Semester, Second Semester
      credit_units INTEGER NOT NULL DEFAULT 3,
      course_type TEXT NOT NULL DEFAULT 'Compulsory', -- Compulsory, Elective, General (GST)
      assigned_lecturer_id TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (faculty_id) REFERENCES faculties(id),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (assigned_lecturer_id) REFERENCES staff(id)
    );
  `);

  // 15. Course Materials Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS course_materials (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      file_name TEXT NOT NULL,
      file_url TEXT NOT NULL,
      file_size_kb INTEGER,
      uploaded_by_staff_id TEXT,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (uploaded_by_staff_id) REFERENCES staff(id)
    );
  `);

  // 16. Course Registrations Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS course_registrations (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      semester_id TEXT NOT NULL,
      level TEXT NOT NULL,
      total_credits INTEGER NOT NULL DEFAULT 0,
      approval_status TEXT DEFAULT 'Approved',
      approved_by_staff_id TEXT,
      approved_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (semester_id) REFERENCES semesters(id),
      FOREIGN KEY (approved_by_staff_id) REFERENCES staff(id)
    );
  `);

  // 17. Registered Courses Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS registered_courses (
      id TEXT PRIMARY KEY,
      registration_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (registration_id) REFERENCES course_registrations(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id),
      UNIQUE(registration_id, course_id)
    );
  `);

  // 18. Fee Structures Table (100L through 500L)
  db.exec(`
    CREATE TABLE IF NOT EXISTS fee_structures (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      faculty_id TEXT,
      department_id TEXT,
      academic_level TEXT, -- 100L, 200L, 300L, 400L, 500L, or 'ALL'
      fee_type TEXT NOT NULL,
      amount REAL NOT NULL,
      is_compulsory INTEGER DEFAULT 1,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (faculty_id) REFERENCES faculties(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );
  `);

  // 19. Invoices Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL UNIQUE, -- e.g. MSU-RRR-2026-9812401
      student_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      total_amount REAL NOT NULL,
      amount_paid REAL DEFAULT 0,
      balance REAL NOT NULL,
      payment_status TEXT DEFAULT 'Unpaid',
      due_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id)
    );
  `);

  // 20. Payments Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_reference TEXT NOT NULL UNIQUE,
      channel TEXT DEFAULT 'card',
      status TEXT DEFAULT 'Successful',
      paid_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      verified_by_staff_id TEXT,
      receipt_number TEXT NOT NULL UNIQUE, -- MSU-REC/2026/0001
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (verified_by_staff_id) REFERENCES staff(id)
    );
  `);

  // 21. Payment Transactions Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS payment_transactions (
      id TEXT PRIMARY KEY,
      payment_reference TEXT NOT NULL UNIQUE,
      gateway TEXT NOT NULL,
      gateway_reference TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'NGN',
      customer_email TEXT NOT NULL,
      status TEXT NOT NULL,
      metadata_json TEXT,
      gateway_response_json TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 22. Results Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS results (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      semester_id TEXT NOT NULL,
      ca_score REAL DEFAULT 0,
      exam_score REAL DEFAULT 0,
      total_score REAL DEFAULT 0,
      grade_letter TEXT NOT NULL,
      grade_point REAL NOT NULL,
      credit_units INTEGER NOT NULL,
      weighted_point REAL NOT NULL,
      lecturer_id TEXT,
      approval_status TEXT DEFAULT 'Published',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id),
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (semester_id) REFERENCES semesters(id),
      FOREIGN KEY (lecturer_id) REFERENCES staff(id),
      UNIQUE(student_id, course_id, session_id, semester_id)
    );
  `);

  // 23. Result Approvals Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS result_approvals (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      semester_id TEXT NOT NULL,
      lecturer_id TEXT,
      hod_id TEXT,
      exam_officer_id TEXT,
      stage TEXT NOT NULL,
      status TEXT NOT NULL,
      comments TEXT,
      approved_at DATETIME,
      FOREIGN KEY (course_id) REFERENCES courses(id),
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (semester_id) REFERENCES semesters(id)
    );
  `);

  // 24. Transcripts Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS transcripts (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      request_reference TEXT NOT NULL UNIQUE,
      recipient_organization TEXT,
      recipient_address TEXT,
      dispatch_method TEXT DEFAULT 'Electronic',
      status TEXT DEFAULT 'Issued',
      issued_date DATE,
      verification_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );
  `);

  // 25. Notifications Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'info',
      is_read INTEGER DEFAULT 0,
      link TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // 26. Announcements Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      target_audience TEXT DEFAULT 'All',
      priority TEXT DEFAULT 'normal',
      published_by_staff_id TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (published_by_staff_id) REFERENCES staff(id)
    );
  `);

  // 27. System Settings & Audit Logs Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      description TEXT,
      category TEXT DEFAULT 'general',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count > 0) {
    console.log('Database already initialized.');
    return;
  }

  console.log('Seeding Muhammad Solution UMIS data with full 100L-500L curriculum and biometrics...');

  // Roles
  const insertRole = db.prepare('INSERT INTO roles (id, name, description) VALUES (?, ?, ?)');
  const roles = [
    ['role_super_admin', 'SUPER_ADMIN', 'Super Administrator with unrestricted institutional control'],
    ['role_admin', 'ADMIN', 'Institutional Administrator managing records, courses, sessions'],
    ['role_admission_officer', 'ADMISSION_OFFICER', 'Admission Officer reviewing and admitting candidates'],
    ['role_bursary_officer', 'BURSARY_OFFICER', 'Bursary Officer verifying payments and managing student accounts'],
    ['role_lecturer', 'LECTURER', 'Academic Lecturer managing courses, rosters, and examination results'],
    ['role_student', 'STUDENT', 'Undergraduate Student accessing portal services (100L - 500L)'],
    ['role_hod', 'HOD', 'Head of Department approving courses and reviewing examination scores'],
    ['role_dean', 'DEAN', 'Dean of Faculty overseeing departments and academic activities']
  ];
  for (const r of roles) insertRole.run(...r);

  // Faculties
  const insertFaculty = db.prepare('INSERT INTO faculties (id, code, name, dean_name, description) VALUES (?, ?, ?, ?, ?)');
  const faculties = [
    ['fac_cit', 'FCIT', 'Faculty of Computing & Information Technology', 'Prof. Adeyemi Adeleke, Ph.D, FNCS', 'Excellence in computing, AI, cybersecurity, and data science'],
    ['fac_eng', 'FENG', 'Faculty of Engineering & Technology', 'Prof. Chukwuemeka Okoye, Ph.D, FNSE', 'Innovative civil, mechanical, electrical, and computer engineering'],
    ['fac_mhs', 'FMHS', 'Faculty of Medical & Health Sciences', 'Prof. Dr. Halima Bello, MBBS, FWACP', 'Educating world-class physicians, nurses, and laboratory scientists'],
    ['fac_bas', 'FBAS', 'Faculty of Basic & Applied Sciences', 'Prof. Samuel Nnamdi, Ph.D, FAS', 'Biochemistry, physics, chemistry, and applied mathematics'],
    ['fac_mss', 'FMSS', 'Faculty of Management & Social Sciences', 'Prof. Folashade Alabi, Ph.D, FCA', 'Economics, accounting, finance, and public administration'],
    ['fac_env', 'FENV', 'Faculty of Environmental Sciences', 'Prof. Musa Danladi, Ph.D, MNIA', 'Sustainable architecture, urban planning, and environmental design'],
    ['fac_law', 'FLAW', 'Faculty of Law', 'Prof. Yusuf Babatunde SAN, Ph.D', 'Constitutional, corporate, and international cyber law jurisprudence'],
    ['fac_agr', 'FAGR', 'Faculty of Agricultural Sciences', 'Prof. Grace Ogundipe, Ph.D', 'Smart agronomy, food security, and agricultural engineering'],
    ['fac_edu', 'FEDU', 'Faculty of Education', 'Prof. Veronica Eze, Ph.D', 'Science education, instructional technology, and management'],
    ['fac_art', 'FAHU', 'Faculty of Arts & Humanities', 'Prof. Ibrahim Garba, Ph.D', 'Languages, digital humanities, and media studies'],
    ['fac_pgs', 'SPGS', 'School of Postgraduate Studies', 'Prof. Kehinde Daniels, Ph.D, FAS', 'Advanced postgraduate diploma, masters, and doctorate studies']
  ];
  for (const f of faculties) insertFaculty.run(...f);

  // 52 Departments
  const insertDept = db.prepare('INSERT INTO departments (id, faculty_id, code, name, hod_name, department_email) VALUES (?, ?, ?, ?, ?, ?)');
  const departments = [
    // Computing (8)
    ['dept_se', 'fac_cit', 'SEN', 'Software Engineering', 'Dr. Aminu Danjuma', 'se@muhammadsolution.edu.ng'],
    ['dept_cs', 'fac_cit', 'CSC', 'Computer Science', 'Dr. Fatima Balarabe', 'cs@muhammadsolution.edu.ng'],
    ['dept_cyb', 'fac_cit', 'CYB', 'Cybersecurity Science', 'Dr. Victor Idowu', 'cyber@muhammadsolution.edu.ng'],
    ['dept_it', 'fac_cit', 'INF', 'Information Technology', 'Dr. Ngozi Eze', 'it@muhammadsolution.edu.ng'],
    ['dept_ds', 'fac_cit', 'DSC', 'Data Science & Analytics', 'Dr. Mohammed Sanusi', 'datascience@muhammadsolution.edu.ng'],
    ['dept_ai', 'fac_cit', 'ART', 'Artificial Intelligence & Robotics', 'Dr. Elizabeth Mensah', 'ai@muhammadsolution.edu.ng'],
    ['dept_is', 'fac_cit', 'INS', 'Information Systems', 'Dr. Kabir Sani', 'is@muhammadsolution.edu.ng'],
    ['dept_cns', 'fac_cit', 'CNS', 'Computer Networks & Security', 'Dr. Olumide Balogun', 'cns@muhammadsolution.edu.ng'],

    // Engineering (10)
    ['dept_eee', 'fac_eng', 'EEE', 'Electrical & Electronics Engineering', 'Engr. Dr. Mustapha Usman', 'eee@muhammadsolution.edu.ng'],
    ['dept_mec', 'fac_eng', 'MEE', 'Mechanical Engineering', 'Engr. Dr. Patrick Obi', 'mec@muhammadsolution.edu.ng'],
    ['dept_civ', 'fac_eng', 'CIE', 'Civil Engineering', 'Engr. Dr. Aisha Gwandu', 'civ@muhammadsolution.edu.ng'],
    ['dept_che', 'fac_eng', 'CHE', 'Chemical & Petroleum Engineering', 'Engr. Dr. Femi Oladipo', 'che@muhammadsolution.edu.ng'],
    ['dept_cpe', 'fac_eng', 'CPE', 'Computer Engineering', 'Engr. Dr. Sola Adeleke', 'cpe@muhammadsolution.edu.ng'],
    ['dept_mct', 'fac_eng', 'MCT', 'Mechatronics Engineering', 'Engr. Dr. Joshua Danladi', 'mct@muhammadsolution.edu.ng'],
    ['dept_age', 'fac_eng', 'AGE', 'Agricultural & Bio-Resources Engineering', 'Engr. Dr. Joy Okon', 'age@muhammadsolution.edu.ng'],
    ['dept_bme', 'fac_eng', 'BME', 'Biomedical Engineering', 'Engr. Dr. Kolawole Davies', 'bme@muhammadsolution.edu.ng'],
    ['dept_mme', 'fac_eng', 'MME', 'Materials & Metallurgical Engineering', 'Engr. Dr. Yahaya Abubakar', 'mme@muhammadsolution.edu.ng'],
    ['dept_aee', 'fac_eng', 'AEE', 'Aerospace Engineering', 'Engr. Dr. Samuel Briggs', 'aee@muhammadsolution.edu.ng'],

    // Medical & Health (7)
    ['dept_med', 'fac_mhs', 'MED', 'Medicine & Surgery', 'Dr. Opeyemi Falola FWACS', 'medicine@muhammadsolution.edu.ng'],
    ['dept_nur', 'fac_mhs', 'NUR', 'Nursing Science', 'Dr. Hauwa Bello RN', 'nursing@muhammadsolution.edu.ng'],
    ['dept_mls', 'fac_mhs', 'MLS', 'Medical Laboratory Science', 'Dr. Sunday Nwankwo', 'mls@muhammadsolution.edu.ng'],
    ['dept_pha', 'fac_mhs', 'PHA', 'Pharmacy & Pharmacology', 'Pharm. Dr. Maryam Idris', 'pharmacy@muhammadsolution.edu.ng'],
    ['dept_ana', 'fac_mhs', 'ANA', 'Human Anatomy', 'Dr. Benjamin Kalu', 'anatomy@muhammadsolution.edu.ng'],
    ['dept_phy_med', 'fac_mhs', 'PHS', 'Human Physiology', 'Dr. Zainab Ahmed', 'physiology@muhammadsolution.edu.ng'],
    ['dept_pub_health', 'fac_mhs', 'PUH', 'Public Health Science', 'Dr. Anthony Braimoh', 'publichealth@muhammadsolution.edu.ng'],

    // Basic & Applied Sciences (8)
    ['dept_bch', 'fac_bas', 'BCH', 'Biochemistry', 'Dr. Esther Ayodele', 'biochem@muhammadsolution.edu.ng'],
    ['dept_mcb', 'fac_bas', 'MCB', 'Microbiology', 'Dr. Charles Okafor', 'microbio@muhammadsolution.edu.ng'],
    ['dept_chm', 'fac_bas', 'CHM', 'Pure & Industrial Chemistry', 'Dr. Haliru Mohammed', 'chemistry@muhammadsolution.edu.ng'],
    ['dept_phy', 'fac_bas', 'PHY', 'Physics & Electronics', 'Dr. Adeola Craig', 'physics@muhammadsolution.edu.ng'],
    ['dept_mth', 'fac_bas', 'MTH', 'Mathematics', 'Dr. Paulinus Nwosu', 'maths@muhammadsolution.edu.ng'],
    ['dept_sta', 'fac_bas', 'STA', 'Statistics & Operations Research', 'Dr. Victoria Alade', 'statistics@muhammadsolution.edu.ng'],
    ['dept_geo', 'fac_bas', 'GEY', 'Geology & Geophysics', 'Dr. Usman Tanko', 'geology@muhammadsolution.edu.ng'],
    ['dept_btg', 'fac_bas', 'BTG', 'Biotechnology', 'Dr. Kenneth Akpan', 'biotech@muhammadsolution.edu.ng'],

    // Management & Social Sciences (7)
    ['dept_acc', 'fac_mss', 'ACC', 'Accounting', 'Dr. Solomon Afolabi FCA', 'accounting@muhammadsolution.edu.ng'],
    ['dept_bus', 'fac_mss', 'BUS', 'Business Administration', 'Dr. Hadiza Ibrahim', 'busadmin@muhammadsolution.edu.ng'],
    ['dept_eco', 'fac_mss', 'ECO', 'Economics', 'Dr. George Opara', 'economics@muhammadsolution.edu.ng'],
    ['dept_bfn', 'fac_mss', 'BFN', 'Banking & Finance', 'Dr. Gloria Emeka', 'banking@muhammadsolution.edu.ng'],
    ['dept_pad', 'fac_mss', 'PAD', 'Public Administration', 'Dr. Aliyu Shehu', 'pubadmin@muhammadsolution.edu.ng'],
    ['dept_mac', 'fac_mss', 'MAC', 'Mass Communication', 'Dr. Bukola Ajayi', 'masscomm@muhammadsolution.edu.ng'],
    ['dept_pol', 'fac_mss', 'POL', 'Political Science & International Relations', 'Dr. Daniel Chinedu', 'polscience@muhammadsolution.edu.ng'],

    // Environmental Sciences (5)
    ['dept_arc', 'fac_env', 'ARC', 'Architecture', 'Arc. Dr. Idrisu Garba', 'architecture@muhammadsolution.edu.ng'],
    ['dept_urp', 'fac_env', 'URP', 'Urban & Regional Planning', 'Dr. Funmilayo Adele', 'urp@muhammadsolution.edu.ng'],
    ['dept_qts', 'fac_env', 'QTS', 'Quantity Surveying', 'Dr. Obinna Okoye', 'qs@muhammadsolution.edu.ng'],
    ['dept_esm', 'fac_env', 'ESM', 'Estate Management', 'Dr. Rakiya Bako', 'estatemanagement@muhammadsolution.edu.ng'],
    ['dept_svg', 'fac_env', 'SVG', 'Surveying & Geoinformatics', 'Dr. Taiwo Adegoke', 'surveying@muhammadsolution.edu.ng'],

    // Law (3)
    ['dept_prl', 'fac_law', 'PRL', 'Private & Property Law', 'Dr. Barr. Ebere Madu', 'privatelaw@muhammadsolution.edu.ng'],
    ['dept_pul', 'fac_law', 'PUL', 'Public & International Law', 'Dr. Barr. Rasheed Lawal', 'publiclaw@muhammadsolution.edu.ng'],
    ['dept_cml', 'fac_law', 'CML', 'Commercial & Industrial Law', 'Dr. Barr. Angela Okojie', 'commlaw@muhammadsolution.edu.ng'],

    // Agriculture (4)
    ['dept_agr_eco', 'fac_agr', 'AEC', 'Agricultural Economics & Extension', 'Dr. Babatunde Ogunleye', 'agecon@muhammadsolution.edu.ng'],
    ['dept_ans', 'fac_agr', 'ANS', 'Animal Science & Production', 'Dr. Zainab Mustapha', 'animalscience@muhammadsolution.edu.ng'],
    ['dept_cps', 'fac_agr', 'CPS', 'Crop Production & Horticulture', 'Dr. Emeka Anozie', 'cropscience@muhammadsolution.edu.ng'],
    ['dept_fwt', 'fac_agr', 'FWT', 'Fisheries & Wildlife Management', 'Dr. Yusuf Dauda', 'fisheries@muhammadsolution.edu.ng']
  ];
  for (const d of departments) insertDept.run(...d);

  // Programmes
  const insertProgramme = db.prepare('INSERT INTO programmes (id, department_id, code, name, degree_type, duration_years) VALUES (?, ?, ?, ?, ?, ?)');
  insertProgramme.run('prog_se', 'dept_se', 'B.Sc-SEN', 'B.Sc. (Hons) Software Engineering (5-Year Professional)', 'B.Sc', 5);
  insertProgramme.run('prog_cs', 'dept_cs', 'B.Sc-CSC', 'B.Sc. (Hons) Computer Science', 'B.Sc', 4);
  insertProgramme.run('prog_cyb', 'dept_cyb', 'B.Sc-CYB', 'B.Sc. (Hons) Cybersecurity', 'B.Sc', 4);
  insertProgramme.run('prog_eee', 'dept_eee', 'B.Eng-EEE', 'B.Eng. (Hons) Electrical & Electronics Engineering', 'B.Eng', 5);
  insertProgramme.run('prog_mec', 'dept_mec', 'B.Eng-MEE', 'B.Eng. (Hons) Mechanical Engineering', 'B.Eng', 5);
  insertProgramme.run('prog_med', 'dept_med', 'MBBS-MED', 'Bachelor of Medicine, Bachelor of Surgery', 'MBBS', 6);
  insertProgramme.run('prog_nur', 'dept_nur', 'B.N.Sc-NUR', 'Bachelor of Nursing Science', 'B.N.Sc', 5);
  insertProgramme.run('prog_acc', 'dept_acc', 'B.Sc-ACC', 'B.Sc. (Hons) Accounting', 'B.Sc', 4);
  insertProgramme.run('prog_arc', 'dept_arc', 'B.Sc-ARC', 'B.Sc. (Hons) Architecture', 'B.Sc', 5);
  insertProgramme.run('prog_law', 'dept_prl', 'LL.B-LAW', 'Bachelor of Laws (LL.B)', 'LL.B', 5);

  // Academic Sessions
  const insertSession = db.prepare('INSERT INTO academic_sessions (id, name, start_date, end_date, is_active, status, registration_open, registration_deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insertSession.run('sess_2025_2026', '2025/2026', '2025-10-15', '2026-07-30', 0, 'completed', 0, '2025-11-30');
  insertSession.run('sess_2026_2027', '2026/2027', '2026-10-10', '2027-08-15', 1, 'active', 1, '2026-12-15');
  insertSession.run('sess_2027_2028', '2027/2028', '2027-10-10', '2028-08-15', 0, 'upcoming', 0, '2027-12-15');

  // Semesters
  const insertSemester = db.prepare('INSERT INTO semesters (id, session_id, semester_type, is_active, exam_start_date, exam_end_date, results_published) VALUES (?, ?, ?, ?, ?, ?, ?)');
  insertSemester.run('sem_2026_first', 'sess_2026_2027', 'First Semester', 1, '2027-02-15', '2027-03-05', 1);
  insertSemester.run('sem_2026_second', 'sess_2026_2027', 'Second Semester', 0, '2027-06-20', '2027-07-10', 0);

  // System Settings - Upgraded to MUHAMMAD SOLUTION
  const insertSetting = db.prepare('INSERT INTO system_settings (key, value, description, category) VALUES (?, ?, ?, ?)');
  insertSetting.run('institution_name', 'MUHAMMAD SOLUTION UNIVERSITY OF SCIENCE & TECHNOLOGY', 'Official University Full Name', 'branding');
  insertSetting.run('institution_short', 'MUHAMMAD SOLUTION UMIS', 'Official University Short Acronym', 'branding');
  insertSetting.run('institution_motto', 'Excellence, Innovation & Technological Solutions', 'Institutional Motto', 'branding');
  insertSetting.run('current_session_id', 'sess_2026_2027', 'Default active academic session', 'academic');
  insertSetting.run('current_semester_id', 'sem_2026_first', 'Default active semester', 'academic');
  insertSetting.run('max_credit_units', '24', 'Maximum allowed credit units per semester', 'academic');
  insertSetting.run('min_credit_units', '12', 'Minimum allowed credit units per semester', 'academic');
  insertSetting.run('biometric_auth_enabled', 'true', 'Biometric Touch ID & Face ID passkey authentication', 'security');
  insertSetting.run('payment_gateway_mode', 'sandbox', 'Payment gateway operational mode (sandbox/live)', 'fintech');

  // Announcements
  const insertAnn = db.prepare('INSERT INTO announcements (id, title, content, target_audience, priority) VALUES (?, ?, ?, ?, ?)');
  insertAnn.run('ann_1', 'Welcome to Muhammad Solution UMIS Portal Upgrade', 'The university has upgraded to the Muhammad Solution Next-Gen UMIS with WebAuthn Biometric Passkeys, automated Unique ID generation, and full 100L through 500L degree progression.', 'All', 'urgent');
  insertAnn.run('ann_2', '2026/2027 Course Registration for 100L - 500L Active', 'Course registration is now live for all academic levels: 100 Level, 200 Level, 300 Level, 400 Level, and 500 Level engineering candidates.', 'Students', 'normal');
  insertAnn.run('ann_3', 'Biometric Fingerprint & Face ID Passkeys Live', 'Students and academic staff can now log in seamlessly using Touch ID, Face ID, and biometric sensors without typing passwords.', 'All', 'normal');

  // Fee Structures for ALL Levels (100L, 200L, 300L, 400L, 500L)
  const insertFee = db.prepare('INSERT INTO fee_structures (id, session_id, faculty_id, department_id, academic_level, fee_type, amount, is_compulsory, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  // 100L
  insertFee.run('fee_100_tui', 'sess_2026_2027', 'fac_cit', 'dept_se', '100L', 'Tuition & Development Fee', 85000.0, 1, '100L Fresher tuition fee');
  insertFee.run('fee_100_ict', 'sess_2026_2027', 'fac_cit', 'dept_se', '100L', 'ICT & Biometric Smart Campus Levy', 15000.0, 1, 'Biometric passkey & digital smart ID');
  insertFee.run('fee_100_reg', 'sess_2026_2027', 'fac_cit', 'dept_se', '100L', 'Matriculation & Handbook Fee', 12500.0, 1, 'Matriculation gown and student pack');
  // 200L
  insertFee.run('fee_200_tui', 'sess_2026_2027', 'fac_cit', 'dept_se', '200L', 'Tuition & Development Fee', 78000.0, 1, '200L undergraduate tuition fee');
  insertFee.run('fee_200_ict', 'sess_2026_2027', 'fac_cit', 'dept_se', '200L', 'ICT & Campus Network Access', 12000.0, 1, 'Network and e-library access');
  // 300L
  insertFee.run('fee_300_tui', 'sess_2026_2027', 'fac_cit', 'dept_se', '300L', 'Tuition & Development Fee', 75000.0, 1, '300L returning student tuition');
  insertFee.run('fee_300_ict', 'sess_2026_2027', 'fac_cit', 'dept_se', '300L', 'ICT & Smart Campus Broadband', 15000.0, 1, 'Smart campus & software lab access');
  insertFee.run('fee_300_med', 'sess_2026_2027', 'fac_cit', 'dept_se', '300L', 'University Health & TISHIP', 10000.0, 1, 'Health insurance');
  insertFee.run('fee_300_lib', 'sess_2026_2027', 'fac_cit', 'dept_se', '300L', 'Library E-Resources Fee', 5000.0, 1, 'Research journals access');
  insertFee.run('fee_300_dep', 'sess_2026_2027', 'fac_cit', 'dept_se', '300L', 'Departmental Association Dues', 5000.0, 1, 'NACOSS/NASE dues');
  // 400L
  insertFee.run('fee_400_tui', 'sess_2026_2027', 'fac_cit', 'dept_se', '400L', 'Tuition & Development Fee', 75000.0, 1, '400L tuition fee');
  insertFee.run('fee_400_siwes', 'sess_2026_2027', 'fac_cit', 'dept_se', '400L', 'SIWES & Industrial Attachment Levy', 15000.0, 1, 'SIWES logbook and institutional supervision');
  // 500L
  insertFee.run('fee_500_tui', 'sess_2026_2027', 'fac_cit', 'dept_se', '500L', 'Tuition & Development Fee', 80000.0, 1, '500L Final year professional tuition');
  insertFee.run('fee_500_proj', 'sess_2026_2027', 'fac_cit', 'dept_se', '500L', 'Final Year Capstone Project & Defense', 20000.0, 1, 'Engineering project defense & graduation clearance');

  // Default password hash
  const defaultHash = bcrypt.hashSync('Password@123', 10);

  // Users
  const insertUser = db.prepare(`
    INSERT INTO users (id, username, email, password_hash, role_id, full_name, phone, avatar_url, biometric_enabled)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  insertUser.run('usr_super_admin', 'superadmin', 'superadmin@muhammadsolution.edu.ng', defaultHash, 'role_super_admin', 'Engr. Dr. Kabiru Salisu', '+2348030000001', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200');
  insertUser.run('usr_admin', 'admin', 'admin@muhammadsolution.edu.ng', defaultHash, 'role_admin', 'Mrs. Folake Adebayo', '+2348030000002', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200');
  insertUser.run('usr_admission', 'admission', 'admissions@muhammadsolution.edu.ng', defaultHash, 'role_admission_officer', 'Mallam Bello Garba', '+2348030000003', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200');
  insertUser.run('usr_bursary', 'bursary', 'bursar@muhammadsolution.edu.ng', defaultHash, 'role_bursary_officer', 'Chief Kenneth Okorie FCA', '+2348030000004', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200');
  insertUser.run('usr_dean', 'dean', 'dean.cit@muhammadsolution.edu.ng', defaultHash, 'role_dean', 'Prof. Adeyemi Adeleke', '+2348030000005', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200');
  insertUser.run('usr_hod', 'hod', 'hod.se@muhammadsolution.edu.ng', defaultHash, 'role_hod', 'Dr. Aminu Danjuma', '+2348030000006', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200');
  insertUser.run('usr_lecturer', 'lecturer', 'lecturer.se@muhammadsolution.edu.ng', defaultHash, 'role_lecturer', 'Dr. Victor Idowu', '+2348030000007', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200');
  insertUser.run('usr_student', 'student', 'student@muhammadsolution.edu.ng', defaultHash, 'role_student', 'Ibrahim Musa Al-Hassan', '+2348091234567', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200');

  // Insert Biometric Passkey Credentials for demo accounts
  const insertBio = db.prepare(`
    INSERT INTO biometric_credentials (id, user_id, credential_id, device_name, biometric_type, last_used_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);
  insertBio.run('bio_super_admin', 'usr_super_admin', 'BIO-MSU-KEY-SUPERADMIN-001', 'Touch ID (MacBook / Windows Hello)', 'fingerprint');
  insertBio.run('bio_student', 'usr_student', 'BIO-MSU-KEY-STUDENT-001', 'Face ID (Mobile / Smart Cam)', 'face_id');

  // Staff Records (with MSU Staff ID format)
  const insertStaff = db.prepare(`
    INSERT INTO staff (id, user_id, staff_id_number, full_name, email, phone, faculty_id, department_id, position, qualification, employment_date, category, avatar_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertStaff.run('stf_dean', 'usr_dean', 'MSU/STAFF/ACAD/2018/000010', 'Prof. Adeyemi Adeleke', 'dean.cit@muhammadsolution.edu.ng', '+2348030000005', 'fac_cit', 'dept_cs', 'Professor & Dean', 'Ph.D Computer Science (Manchester), FNCS', '2018-03-01', 'Academic', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200');
  insertStaff.run('stf_hod', 'usr_hod', 'MSU/STAFF/ACAD/2020/000035', 'Dr. Aminu Danjuma', 'hod.se@muhammadsolution.edu.ng', '+2348030000006', 'fac_cit', 'dept_se', 'Associate Professor & HOD', 'Ph.D Software Engineering (UTM)', '2020-01-15', 'Academic', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200');
  insertStaff.run('stf_lecturer', 'usr_lecturer', 'MSU/STAFF/ACAD/2022/000088', 'Dr. Victor Idowu', 'lecturer.se@muhammadsolution.edu.ng', '+2348030000007', 'fac_cit', 'dept_se', 'Senior Lecturer', 'Ph.D Cybersecurity (Pretoria)', '2022-09-01', 'Academic', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200');
  insertStaff.run('stf_bursar', 'usr_bursary', 'MSU/STAFF/BURS/2019/000018', 'Chief Kenneth Okorie FCA', 'bursar@muhammadsolution.edu.ng', '+2348030000004', null, null, 'Chief Bursary Officer', 'M.Sc Finance, FCA, FCIB', '2019-06-10', 'Bursary', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200');
  insertStaff.run('stf_admission', 'usr_admission', 'MSU/STAFF/ADMN/2021/000042', 'Mallam Bello Garba', 'admissions@muhammadsolution.edu.ng', '+2348030000003', null, null, 'Principal Admission Officer', 'B.A. Public Admin, MPA', '2021-02-18', 'Registry', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200');

  // Student Record (Matric: MSU/SE/2026/000001, Current: 300L with 100L-500L progression support)
  const insertStudent = db.prepare(`
    INSERT INTO students (
      id, user_id, matric_number, application_number, full_name, gender, date_of_birth, email, phone,
      state_of_origin, lga, faculty_id, department_id, programme_id, admission_year, current_level,
      current_session_id, admission_status, avatar_url, guardian_name, guardian_phone, guardian_address,
      cumulative_gpa, total_credits_earned, fee_clearance, biometric_enrolled
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  insertStudent.run(
    'std_1',
    'usr_student',
    'MSU/SE/2026/000001',
    'MSU/APP/2026/UTME/10042',
    'Ibrahim Musa Al-Hassan',
    'Male',
    '2004-05-14',
    'student@muhammadsolution.edu.ng',
    '+2348091234567',
    'Kano State',
    'Nassarawa',
    'fac_cit',
    'dept_se',
    'prog_se',
    2024,
    '300L', // Can be toggled/promoted to 100L, 200L, 300L, 400L, 500L!
    'sess_2026_2027',
    'admitted',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200',
    'Alhaji Musa Al-Hassan',
    '+2348035551234',
    'Plot 14 Bompai Road, Kano',
    4.58, // CGPA First Class Honours
    72,
    1 // Cleared
  );

  // Complete Curriculum Across ALL Levels: 100L, 200L, 300L, 400L, and 500L
  const insertCourse = db.prepare(`
    INSERT INTO courses (id, course_code, course_title, description, faculty_id, department_id, academic_level, semester, credit_units, course_type, assigned_lecturer_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const courses = [
    // === 100 LEVEL COURSES ===
    ['crs_mth101', 'MTH 101', 'Elementary Mathematics I (Algebra & Trigonometry)', 'Set theory, quadratic equations, mathematical induction, binomial theorem, trigonometric functions.', 'fac_bas', 'dept_mth', '100L', 'First Semester', 3, 'Compulsory', null],
    ['crs_csc101', 'CSC 101', 'Introduction to Computer Science & Problem Solving', 'History of computing, hardware/software anatomy, algorithms, flowcharting, pseudocode.', 'fac_cit', 'dept_se', '100L', 'First Semester', 3, 'Compulsory', 'stf_lecturer'],
    ['crs_phy101', 'PHY 101', 'General Physics I (Mechanics, Thermal & Waves)', 'Newtonian mechanics, momentum, conservation laws, thermodynamics, harmonic motion.', 'fac_bas', 'dept_phy', '100L', 'First Semester', 3, 'Compulsory', null],
    ['crs_gst101', 'GST 101', 'Use of English & Academic Communication', 'English grammar, vocabulary development, listening, reading comprehension, report writing.', 'fac_art', 'dept_se', '100L', 'First Semester', 2, 'Compulsory', null],
    ['crs_chm101', 'CHM 101', 'General Chemistry I (Atomic Structure & Bonding)', 'Electronic configuration, periodic table, chemical bonding, stoichiometry, gas laws.', 'fac_bas', 'dept_chm', '100L', 'First Semester', 3, 'Compulsory', null],
    ['crs_sen102', 'SEN 102', 'Discrete Mathematics & Logic for Software Engineers', 'Propositional logic, predicate calculus, graph theory, boolean algebra, relation proofs.', 'fac_cit', 'dept_se', '100L', 'Second Semester', 3, 'Compulsory', 'stf_lecturer'],

    // === 200 LEVEL COURSES ===
    ['crs_sen201', 'SEN 201', 'Introduction to Software Engineering & Systems Analysis', 'Software life cycles, requirements elicitation, specification, feasibility analysis, UML.', 'fac_cit', 'dept_se', '200L', 'First Semester', 3, 'Compulsory', 'stf_hod'],
    ['crs_csc201', 'CSC 201', 'Computer Programming I (Object-Oriented in Python & C++)', 'Classes, objects, inheritance, polymorphism, templates, memory management, exception handling.', 'fac_cit', 'dept_se', '200L', 'First Semester', 3, 'Compulsory', 'stf_lecturer'],
    ['crs_mth201', 'MTH 201', 'Mathematical Methods & Linear Algebra', 'Matrices, determinants, eigenvalues, eigenvectors, vector spaces, ordinary differential equations.', 'fac_bas', 'dept_mth', '200L', 'First Semester', 3, 'Compulsory', null],
    ['crs_cyb201', 'CYB 201', 'Fundamentals of Information Security & Cryptography', 'Security principles, confidentiality, integrity, availability, hashing, symmetric ciphers.', 'fac_cit', 'dept_cyb', '200L', 'First Semester', 3, 'Compulsory', 'stf_lecturer'],
    ['crs_eee201', 'EEE 201', 'Basic Circuit Theory & Digital Electronics', 'Ohm’s law, Kirchhoff’s laws, digital logic gates, flip-flops, combinational circuits.', 'fac_eng', 'dept_eee', '200L', 'First Semester', 3, 'Compulsory', null],
    ['crs_sen202', 'SEN 202', 'Object-Oriented Analysis, Design & Design Patterns', 'GoF design patterns, creational, structural, behavioral patterns, refactoring code.', 'fac_cit', 'dept_se', '200L', 'Second Semester', 3, 'Compulsory', 'stf_hod'],

    // === 300 LEVEL COURSES ===
    ['crs_sen301', 'SEN 301', 'Software Engineering Principles & Architectural Patterns', 'Architectural patterns, domain modeling, agile methodologies, and enterprise software engineering.', 'fac_cit', 'dept_se', '300L', 'First Semester', 3, 'Compulsory', 'stf_hod'],
    ['crs_csc301', 'CSC 301', 'Advanced Data Structures & Algorithms Complexity', 'Balanced trees, graph algorithms, NP-completeness, dynamic programming, and complexity analysis.', 'fac_cit', 'dept_se', '300L', 'First Semester', 3, 'Compulsory', 'stf_dean'],
    ['crs_cyb301', 'CYB 301', 'Introduction to Cybersecurity & Cryptography', 'Symmetric/asymmetric encryption, PKI, threat modeling, network security protocols, and ethical hacking.', 'fac_cit', 'dept_se', '300L', 'First Semester', 3, 'Compulsory', 'stf_lecturer'],
    ['crs_sen303', 'SEN 303', 'Software Testing, Quality Assurance & Verification', 'Unit, integration, end-to-end testing, static code analysis, TDD, CI/CD automated test pipelines.', 'fac_cit', 'dept_se', '300L', 'First Semester', 3, 'Compulsory', 'stf_lecturer'],
    ['crs_sen305', 'SEN 305', 'Cloud Computing & Distributed Systems Architecture', 'Microservices, Docker, Kubernetes, distributed consensus, consensus algorithms, and serverless computing.', 'fac_cit', 'dept_se', '300L', 'First Semester', 3, 'Elective', 'stf_hod'],
    ['crs_gst311', 'GST 311', 'Entrepreneurship & Innovation Development', 'Venture creation, business planning, financial literacy, technology commercialization in Nigeria.', 'fac_cit', 'dept_se', '300L', 'First Semester', 2, 'Compulsory', 'stf_lecturer'],
    ['crs_sen302', 'SEN 302', 'Database Systems Engineering & Advanced SQL', 'Relational calculus, SQL optimization, transactions, ACID, indexing, and NoSQL databases.', 'fac_cit', 'dept_se', '300L', 'Second Semester', 3, 'Compulsory', 'stf_hod'],
    ['crs_sen304', 'SEN 304', 'Mobile Application Engineering & UX Design', 'Native Android and cross-platform mobile architectures, state management, mobile offline storage.', 'fac_cit', 'dept_se', '300L', 'Second Semester', 3, 'Compulsory', 'stf_lecturer'],

    // === 400 LEVEL COURSES ===
    ['crs_sen401', 'SEN 401', 'Software Project Management & Agile Engineering', 'Scrum, Kanban, effort estimation, risk mitigation, resource scheduling, software economics.', 'fac_cit', 'dept_se', '400L', 'First Semester', 3, 'Compulsory', 'stf_hod'],
    ['crs_sen403', 'SEN 403', 'Compiler Construction & Formal Languages', 'Lexical analysis, syntax trees, LL/LR parsers, intermediate code generation, optimization.', 'fac_cit', 'dept_se', '400L', 'First Semester', 3, 'Compulsory', 'stf_dean'],
    ['crs_dsc401', 'DSC 401', 'Machine Learning & Predictive Data Analytics', 'Supervised/unsupervised learning, neural networks, feature engineering, model evaluation.', 'fac_cit', 'dept_se', '400L', 'First Semester', 3, 'Compulsory', 'stf_lecturer'],
    ['crs_sen405', 'SEN 405', 'Microservices, Kubernetes & DevOps Engineering', 'Containerization, service meshes, helm charts, observability, distributed tracing, Prometheus.', 'fac_cit', 'dept_se', '400L', 'First Semester', 3, 'Elective', 'stf_hod'],
    ['crs_sen499', 'SEN 499', 'SIWES 6-Month Industrial Internship Training', 'Full-semester mandatory industrial training in a software technology enterprise.', 'fac_cit', 'dept_se', '400L', 'Second Semester', 6, 'Compulsory', 'stf_hod'],

    // === 500 LEVEL COURSES (FINAL YEAR PROFESSIONAL) ===
    ['crs_sen501', 'SEN 501', 'Autonomous Systems, Robotics & Embedded Software', 'Real-time operating systems (RTOS), PID controllers, sensor fusion, ROS, IoT architectures.', 'fac_cit', 'dept_se', '500L', 'First Semester', 3, 'Compulsory', 'stf_hod'],
    ['crs_sen503', 'SEN 503', 'Blockchain Technology & Decentralized Software Ledgers', 'Smart contracts, Ethereum, consensus protocols, zero-knowledge proofs, DeFi architectures.', 'fac_cit', 'dept_se', '500L', 'First Semester', 3, 'Compulsory', 'stf_lecturer'],
    ['crs_sen505', 'SEN 505', 'Deep Learning & Enterprise AI Systems Engineering', 'Transformers, Large Language Models, PyTorch, model quantization, LLMOps, AI safety.', 'fac_cit', 'dept_se', '500L', 'First Semester', 3, 'Compulsory', 'stf_dean'],
    ['crs_sen507', 'SEN 507', 'Safety-Critical Software Systems & Formal Methods', 'Formal specification, model checking, TLA+, avionics/automotive DO-178C standards.', 'fac_cit', 'dept_se', '500L', 'First Semester', 3, 'Elective', 'stf_hod'],
    ['crs_sen599', 'SEN 599', 'Final Year Capstone Research & Software Engineering Project', 'Original individual engineering capstone research project, software implementation & oral defense.', 'fac_cit', 'dept_se', '500L', 'Second Semester', 6, 'Compulsory', 'stf_dean']
  ];

  for (const c of courses) insertCourse.run(...c);

  // Student Registrations & Historical Results (Demonstrates 100L, 200L, 300L progress)
  const regId = 'reg_std1_2026_first';
  db.prepare(`
    INSERT INTO course_registrations (id, student_id, session_id, semester_id, level, total_credits, approval_status, approved_by_staff_id, approved_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(regId, 'std_1', 'sess_2026_2027', 'sem_2026_first', '300L', 17, 'Approved', 'stf_hod');

  const insertRegCourse = db.prepare('INSERT INTO registered_courses (id, registration_id, course_id) VALUES (?, ?, ?)');
  insertRegCourse.run('rc_1', regId, 'crs_sen301');
  insertRegCourse.run('rc_2', regId, 'crs_csc301');
  insertRegCourse.run('rc_3', regId, 'crs_cyb301');
  insertRegCourse.run('rc_4', regId, 'crs_sen303');
  insertRegCourse.run('rc_5', regId, 'crs_sen305');
  insertRegCourse.run('rc_6', regId, 'crs_gst311');

  // Insert Historical & Current Results
  const insertResult = db.prepare(`
    INSERT INTO results (
      id, student_id, course_id, session_id, semester_id, ca_score, exam_score, total_score,
      grade_letter, grade_point, credit_units, weighted_point, lecturer_id, approval_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertResult.run('res_1', 'std_1', 'crs_sen301', 'sess_2026_2027', 'sem_2026_first', 28.5, 56.0, 84.5, 'A', 5.0, 3, 15.0, 'stf_hod', 'Published');
  insertResult.run('res_2', 'std_1', 'crs_csc301', 'sess_2026_2027', 'sem_2026_first', 26.0, 52.0, 78.0, 'A', 5.0, 3, 15.0, 'stf_dean', 'Published');
  insertResult.run('res_3', 'std_1', 'crs_cyb301', 'sess_2026_2027', 'sem_2026_first', 24.0, 48.0, 72.0, 'A', 5.0, 3, 15.0, 'stf_lecturer', 'Published');
  insertResult.run('res_4', 'std_1', 'crs_sen303', 'sess_2026_2027', 'sem_2026_first', 25.0, 42.0, 67.0, 'B', 4.0, 3, 12.0, 'stf_lecturer', 'Published');
  insertResult.run('res_5', 'std_1', 'crs_sen305', 'sess_2026_2027', 'sem_2026_first', 27.0, 55.0, 82.0, 'A', 5.0, 3, 15.0, 'stf_hod', 'Published');
  insertResult.run('res_6', 'std_1', 'crs_gst311', 'sess_2026_2027', 'sem_2026_first', 22.0, 49.0, 71.0, 'A', 5.0, 2, 10.0, 'stf_lecturer', 'Published');

  // Invoices & Payments for std_1
  const invId = 'inv_2026_001';
  db.prepare(`
    INSERT INTO invoices (id, invoice_number, student_id, session_id, total_amount, amount_paid, balance, payment_status, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(invId, 'MSU-RRR-2026-9812401', 'std_1', 'sess_2026_2027', 110000.0, 110000.0, 0.0, 'Paid', '2026-11-30');

  db.prepare(`
    INSERT INTO payments (id, invoice_id, student_id, amount, payment_method, payment_reference, channel, status, receipt_number)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('pay_2026_001', invId, 'std_1', 110000.0, 'Paystack Sandbox', 'TRX-MSU-2026-8819234', 'card', 'Successful', 'MSU-REC/2026/000042');

  db.prepare(`
    INSERT INTO payment_transactions (id, payment_reference, gateway, gateway_reference, amount, currency, customer_email, status, metadata_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('tx_2026_001', 'TRX-MSU-2026-8819234', 'Paystack', 'pstk_ref_992140', 110000.0, 'NGN', 'student@muhammadsolution.edu.ng', 'success', JSON.stringify({ student_id: 'std_1', purpose: 'School Fees 2026/2027' }));

  // Course Material
  db.prepare(`
    INSERT INTO course_materials (id, course_id, title, description, file_name, file_url, file_size_kb, uploaded_by_staff_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'mat_1',
    'crs_sen301',
    'Module 1: Domain-Driven Design & Microservice Architectures',
    'Comprehensive lecture slides and reference specifications covering bounded contexts, aggregates, and event-driven architectures.',
    'SEN301_Module1_Architecture.pdf',
    '#',
    3420,
    'stf_hod'
  );

  // Sample Admission Applications (with MSU Application Number)
  const insertApp = db.prepare(`
    INSERT INTO admission_applications (
      id, application_number, full_name, email, phone, gender, date_of_birth, state_of_origin, lga,
      admission_category, faculty_id, department_id, programme_id, jamb_registration_number, jamb_score,
      olevel_exam_type, olevel_exam_year, olevel_results_json, passport_url, status, review_notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertApp.run(
    'app_1',
    'MSU/APP/2026/UTME/10042',
    'Ibrahim Musa Al-Hassan',
    'student@muhammadsolution.edu.ng',
    '+2348091234567',
    'Male',
    '2004-05-14',
    'Kano State',
    'Nassarawa',
    'UTME',
    'fac_cit',
    'dept_se',
    'prog_se',
    '202410884210EA',
    312,
    'WAEC',
    2023,
    JSON.stringify([
      { subject: 'English Language', grade: 'B2' },
      { subject: 'Mathematics', grade: 'A1' },
      { subject: 'Physics', grade: 'A1' },
      { subject: 'Chemistry', grade: 'B3' },
      { subject: 'Further Mathematics', grade: 'A1' },
      { subject: 'Computer Studies', grade: 'A1' }
    ]),
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200',
    'Approved',
    'Candidate exceeds UTME cutoff (312/400) and verified 5 distinctions in STEM OLevel subjects. Matriculation number generated.'
  );

  insertApp.run(
    'app_2',
    'MSU/APP/2026/UTME/10088',
    'Zainab Abubakar Bello',
    'zainab.bello@example.com',
    '+2348142345678',
    'Female',
    '2006-02-20',
    'Kaduna State',
    'Zaria',
    'UTME',
    'fac_cit',
    'dept_cyb',
    'prog_cyb',
    '202610992314GA',
    298,
    'WAEC',
    2025,
    JSON.stringify([
      { subject: 'English Language', grade: 'A1' },
      { subject: 'Mathematics', grade: 'A1' },
      { subject: 'Physics', grade: 'B2' },
      { subject: 'Chemistry', grade: 'B2' },
      { subject: 'Biology', grade: 'B3' }
    ]),
    'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=200',
    'Submitted',
    'Under review by Admission Committee.'
  );

  insertApp.run(
    'app_3',
    'MSU/APP/2026/DE/20015',
    'Chidera Emmanuel Nwosu',
    'chidera.nwosu@example.com',
    '+2347039988776',
    'Male',
    '2003-11-08',
    'Anambra State',
    'Idemili North',
    'Direct Entry',
    'fac_eng',
    'dept_eee',
    'prog_eee',
    '202620145890DE',
    null,
    'WAEC',
    2022,
    JSON.stringify([
      { subject: 'English Language', grade: 'B3' },
      { subject: 'Mathematics', grade: 'A1' },
      { subject: 'Physics', grade: 'A1' },
      { subject: 'Chemistry', grade: 'A1' },
      { subject: 'Technical Drawing', grade: 'A1' }
    ]),
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200',
    'Under Review',
    'National Diploma (ND) transcript verified: Upper Credit from Yaba College of Technology.'
  );

  // Initial audit log
  db.prepare(`
    INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('log_init', 'usr_super_admin', 'SYSTEM_INITIALIZATION', 'SYSTEM', 'root', 'Muhammad Solution UMIS initialized with 27 tables, 52 departments, 100L-500L degree curriculums, and WebAuthn Biometrics.', '127.0.0.1');

  console.log('Muhammad Solution UMIS relational database initialized and seeded successfully.');
}
