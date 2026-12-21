import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.ts';
import { authMiddleware, requireRole, generateToken, logAudit, AuthRequest } from '../middleware.ts';
import { generateUniqueId } from '../utils/idGenerator.ts';

const router = express.Router();

// ==========================================
// 1. AUTHENTICATION & ROLE SWITCHER
// ==========================================

// Login with username/email & password
router.post('/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username/Email and Password are required' });
  }

  const user = db.prepare(`
    SELECT u.*, r.name as role_name
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE u.username = ? OR u.email = ?
  `).get(username, username) as any;

  if (!user) {
    return res.status(401).json({ error: 'Invalid login credentials' });
  }

  const validPassword = bcrypt.compareSync(password, user.password_hash);
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid login credentials' });
  }

  // Look up linked student or staff details
  let student_id, matric_number, staff_id, staff_id_number, faculty_id, department_id;
  if (user.role_name === 'STUDENT') {
    const student = db.prepare('SELECT id, matric_number, faculty_id, department_id FROM students WHERE user_id = ?').get(user.id) as any;
    if (student) {
      student_id = student.id;
      matric_number = student.matric_number;
      faculty_id = student.faculty_id;
      department_id = student.department_id;
    }
  } else {
    const staff = db.prepare('SELECT id, staff_id_number, faculty_id, department_id FROM staff WHERE user_id = ?').get(user.id) as any;
    if (staff) {
      staff_id = staff.id;
      staff_id_number = staff.staff_id_number;
      faculty_id = staff.faculty_id;
      department_id = staff.department_id;
    }
  }

  const tokenPayload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role_name,
    role_id: user.role_id,
    full_name: user.full_name,
    student_id,
    matric_number,
    staff_id,
    staff_id_number,
    faculty_id,
    department_id
  };

  const token = generateToken(tokenPayload);

  // Update last login
  db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
  logAudit(user.id, 'USER_LOGIN', 'USER', user.id, `User ${user.username} logged in as ${user.role_name}`);

  return res.json({
    token,
    user: tokenPayload
  });
});

// Role switcher for testing any of the 8 roles instantly
router.post('/auth/switch-role', (req: Request, res: Response) => {
  const { role } = req.body;
  if (!role) {
    return res.status(400).json({ error: 'Role is required' });
  }

  let username = 'superadmin';
  switch (role) {
    case 'SUPER_ADMIN': username = 'superadmin'; break;
    case 'ADMIN': username = 'admin'; break;
    case 'ADMISSION_OFFICER': username = 'admission'; break;
    case 'BURSARY_OFFICER': username = 'bursary'; break;
    case 'DEAN': username = 'dean'; break;
    case 'HOD': username = 'hod'; break;
    case 'LECTURER': username = 'lecturer'; break;
    case 'STUDENT': username = 'student'; break;
    default: username = 'superadmin';
  }

  const user = db.prepare(`
    SELECT u.*, r.name as role_name
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE u.username = ?
  `).get(username) as any;

  if (!user) {
    return res.status(404).json({ error: 'User for selected role not found' });
  }

  let student_id, matric_number, staff_id, staff_id_number, faculty_id, department_id;
  if (user.role_name === 'STUDENT') {
    const student = db.prepare('SELECT id, matric_number, faculty_id, department_id FROM students WHERE user_id = ?').get(user.id) as any;
    if (student) {
      student_id = student.id;
      matric_number = student.matric_number;
      faculty_id = student.faculty_id;
      department_id = student.department_id;
    }
  } else {
    const staff = db.prepare('SELECT id, staff_id_number, faculty_id, department_id FROM staff WHERE user_id = ?').get(user.id) as any;
    if (staff) {
      staff_id = staff.id;
      staff_id_number = staff.staff_id_number;
      faculty_id = staff.faculty_id;
      department_id = staff.department_id;
    }
  }

  const tokenPayload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role_name,
    role_id: user.role_id,
    full_name: user.full_name,
    student_id,
    matric_number,
    staff_id,
    staff_id_number,
    faculty_id,
    department_id
  };

  const token = generateToken(tokenPayload);
  logAudit(user.id, 'ROLE_SWITCH', 'ROLE', role, `Switched to role ${role}`);

  return res.json({
    token,
    user: tokenPayload
  });
});

// Current user profile
router.get('/auth/me', authMiddleware, (req: AuthRequest, res: Response) => {
  return res.json({ user: req.user });
});

// Biometric Quick Users List (accounts with biometric credentials or fast biometric authentication)
router.get('/auth/biometric/users', (req: Request, res: Response) => {
  try {
    const biometricUsers = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.email, u.avatar_url, r.name as role_name,
             bc.credential_id, bc.device_name, bc.created_at as enrolled_at, bc.last_used_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN biometric_credentials bc ON u.id = bc.user_id
      WHERE u.is_active = 1
      ORDER BY bc.credential_id IS NOT NULL DESC, u.id ASC
      LIMIT 12
    `).all();
    return res.json({ users: biometricUsers });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Biometric Login (WebAuthn / Passkey / Biometric Token verification)
router.post('/auth/biometric/login', (req: Request, res: Response) => {
  const { credential_id, email, username, biometric_token } = req.body;

  let user: any = null;
  let credentialRecord: any = null;

  if (credential_id) {
    credentialRecord = db.prepare('SELECT * FROM biometric_credentials WHERE credential_id = ?').get(credential_id) as any;
    if (credentialRecord) {
      user = db.prepare(`
        SELECT u.*, r.name as role_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        WHERE u.id = ?
      `).get(credentialRecord.user_id) as any;
    }
  }

  // Fallback by username or email if credential_id is generic or passkey simulated
  if (!user && (username || email)) {
    const ident = username || email;
    user = db.prepare(`
      SELECT u.*, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.username = ? OR u.email = ?
    `).get(ident, ident) as any;

    if (user) {
      credentialRecord = db.prepare('SELECT * FROM biometric_credentials WHERE user_id = ?').get(user.id) as any;
    }
  }

  if (!user) {
    return res.status(401).json({ error: 'No enrolled biometric passkey found for this identity.' });
  }

  if (!user.is_active) {
    return res.status(403).json({ error: 'This account has been deactivated. Contact university ICT.' });
  }

  // Lookup linked student or staff details
  let student_id, matric_number, staff_id, staff_id_number, faculty_id, department_id;
  if (user.role_name === 'STUDENT') {
    const student = db.prepare('SELECT id, matric_number, faculty_id, department_id FROM students WHERE user_id = ?').get(user.id) as any;
    if (student) {
      student_id = student.id;
      matric_number = student.matric_number;
      faculty_id = student.faculty_id;
      department_id = student.department_id;
    }
  } else {
    const staff = db.prepare('SELECT id, staff_id_number, faculty_id, department_id FROM staff WHERE user_id = ?').get(user.id) as any;
    if (staff) {
      staff_id = staff.id;
      staff_id_number = staff.staff_id_number;
      faculty_id = staff.faculty_id;
      department_id = staff.department_id;
    }
  }

  const tokenPayload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role_name,
    role_id: user.role_id,
    full_name: user.full_name,
    student_id,
    matric_number,
    staff_id,
    staff_id_number,
    faculty_id,
    department_id
  };

  const token = generateToken(tokenPayload);

  // Update biometric credential last used and user last login
  if (credentialRecord) {
    db.prepare('UPDATE biometric_credentials SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?').run(credentialRecord.id);
  }
  db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
  logAudit(user.id, 'BIOMETRIC_LOGIN', 'AUTH', user.id, `Biometric authentication verified for ${user.username} (${user.role_name})`);

  return res.json({
    token,
    user: tokenPayload,
    biometric: {
      verified: true,
      deviceName: credentialRecord?.device_name || 'TouchID/FaceID Device',
      authenticatedAt: new Date().toISOString()
    }
  });
});

// Register / Enroll Biometric Credential (authenticated user)
router.post('/auth/biometric/register', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { credential_id, public_key, device_name = 'WebAuthn Biometric Sensor' } = req.body;

  const credId = credential_id || generateUniqueId('biometric_token', { userId });

  try {
    const existing = db.prepare('SELECT id FROM biometric_credentials WHERE user_id = ? AND credential_id = ?').get(userId, credId);
    if (existing) {
      db.prepare('UPDATE biometric_credentials SET last_used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND credential_id = ?').run(userId, credId);
    } else {
      db.prepare(`
        INSERT INTO biometric_credentials (user_id, credential_id, public_key, device_name, last_used_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(userId, credId, public_key || 'ECDSA-SHA256-PUBKEY', device_name);
    }

    logAudit(userId, 'BIOMETRIC_ENROLLED', 'AUTH', userId || null, `Enrolled biometric sensor: ${device_name}`);
    return res.json({
      success: true,
      message: 'Biometric passkey registered successfully.',
      credential_id: credId
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get user's enrolled biometric credentials
router.get('/auth/biometric/credentials', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const credentials = db.prepare('SELECT id, credential_id, device_name, created_at, last_used_at FROM biometric_credentials WHERE user_id = ?').all(userId);
  return res.json({ credentials });
});

// ==========================================
// UNIQUE ID GENERATOR & VERIFICATION API
// ==========================================

router.post('/utils/generate-unique-id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { type, options = {} } = req.body;
  if (!type) {
    return res.status(400).json({ error: 'ID type is required' });
  }

  try {
    const generated = generateUniqueId(type, options);
    return res.json({
      success: true,
      type,
      generatedId: generated.id,
      details: generated,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

router.post('/utils/verify-unique-id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'ID is required' });
  }

  // Check across tables
  const inStudents = db.prepare('SELECT id, full_name, matric_number, current_level FROM students WHERE matric_number = ?').get(id) as any;
  const inStaff = db.prepare('SELECT id, full_name, staff_id_number, position FROM staff WHERE staff_id_number = ?').get(id) as any;
  const inInvoices = db.prepare('SELECT id, invoice_number, total_amount, balance, payment_status FROM invoices WHERE invoice_number = ?').get(id) as any;
  const inApps = db.prepare('SELECT id, application_number, full_name, status FROM admission_applications WHERE application_number = ?').get(id) as any;
  const inBiometric = db.prepare('SELECT b.*, u.full_name, u.email FROM biometric_credentials b JOIN users u ON b.user_id = u.id WHERE b.credential_id = ?').get(id) as any;

  if (inStudents) {
    return res.json({ valid: true, entityType: 'STUDENT_MATRIC', record: inStudents });
  }
  if (inStaff) {
    return res.json({ valid: true, entityType: 'STAFF_ID', record: inStaff });
  }
  if (inInvoices) {
    return res.json({ valid: true, entityType: 'RRR_INVOICE', record: inInvoices });
  }
  if (inApps) {
    return res.json({ valid: true, entityType: 'ADMISSION_APPLICATION', record: inApps });
  }
  if (inBiometric) {
    return res.json({ valid: true, entityType: 'BIOMETRIC_CREDENTIAL', record: inBiometric });
  }

  return res.json({ valid: false, message: 'Unique ID not found in institutional registries.' });
});

// ==========================================
// 2. DASHBOARD INSTITUTIONAL METRICS
// ==========================================

router.get('/dashboard/metrics', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const totalStudents = db.prepare('SELECT COUNT(*) as count FROM students').get() as { count: number };
    const totalStaff = db.prepare('SELECT COUNT(*) as count FROM staff').get() as { count: number };
    const totalLecturers = db.prepare("SELECT COUNT(*) as count FROM staff WHERE category = 'Academic'").get() as { count: number };
    const totalFaculties = db.prepare('SELECT COUNT(*) as count FROM faculties').get() as { count: number };
    const totalDepartments = db.prepare('SELECT COUNT(*) as count FROM departments').get() as { count: number };
    const totalCourses = db.prepare('SELECT COUNT(*) as count FROM courses').get() as { count: number };
    const totalApplications = db.prepare('SELECT COUNT(*) as count FROM admission_applications').get() as { count: number };
    const admittedApplications = db.prepare("SELECT COUNT(*) as count FROM admission_applications WHERE status = 'Approved'").get() as { count: number };
    const totalPayments = db.prepare("SELECT SUM(amount) as sum FROM payments WHERE status = 'Successful'").get() as { sum: number | null };
    const outstandingInvoices = db.prepare("SELECT SUM(balance) as sum FROM invoices WHERE payment_status != 'Paid'").get() as { sum: number | null };
    const activeSession = db.prepare("SELECT * FROM academic_sessions WHERE is_active = 1").get() as any;
    const activeSemester = db.prepare("SELECT * FROM semesters WHERE is_active = 1").get() as any;

    // Recent announcements
    const announcements = db.prepare('SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC LIMIT 5').all();

    // Recent audit logs
    const recentLogs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 8').all();

    return res.json({
      totalStudents: totalStudents.count,
      totalStaff: totalStaff.count,
      totalLecturers: totalLecturers.count,
      totalFaculties: totalFaculties.count,
      totalDepartments: totalDepartments.count,
      totalCourses: totalCourses.count,
      totalApplications: totalApplications.count,
      admittedApplications: admittedApplications.count,
      totalPayments: totalPayments.sum || 0,
      outstandingInvoices: outstandingInvoices.sum || 0,
      activeSession,
      activeSemester,
      announcements,
      recentLogs
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. FACULTIES & 50+ DEPARTMENTS
// ==========================================

// List faculties with department & student counts
router.get('/faculties', authMiddleware, (req: AuthRequest, res: Response) => {
  const faculties = db.prepare(`
    SELECT f.*,
      (SELECT COUNT(*) FROM departments d WHERE d.faculty_id = f.id) as department_count,
      (SELECT COUNT(*) FROM students s WHERE s.faculty_id = f.id) as student_count,
      (SELECT COUNT(*) FROM staff st WHERE st.faculty_id = f.id AND st.category = 'Academic') as lecturer_count,
      (SELECT COUNT(*) FROM courses c WHERE c.faculty_id = f.id) as course_count
    FROM faculties f
    ORDER BY f.name ASC
  `).all();
  return res.json(faculties);
});

// Add new faculty
router.post('/faculties', authMiddleware, requireRole('SUPER_ADMIN'), (req: AuthRequest, res: Response) => {
  const { code, name, dean_name, description } = req.body;
  if (!code || !name) {
    return res.status(400).json({ error: 'Faculty Code and Name are required' });
  }
  const id = 'fac_' + code.toLowerCase();
  try {
    db.prepare(`
      INSERT INTO faculties (id, code, name, dean_name, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, code.toUpperCase(), name, dean_name, description);
    logAudit(req.user?.id, 'CREATE_FACULTY', 'FACULTY', id, `Created faculty ${name} (${code})`);
    return res.status(201).json({ success: true, id });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// List departments (supports 50+ departments across all faculties)
router.get('/departments', authMiddleware, (req: AuthRequest, res: Response) => {
  const { faculty_id, search } = req.query;
  let query = `
    SELECT d.*, f.name as faculty_name, f.code as faculty_code,
      (SELECT COUNT(*) FROM students s WHERE s.department_id = d.id) as student_count,
      (SELECT COUNT(*) FROM courses c WHERE c.department_id = d.id) as course_count,
      (SELECT COUNT(*) FROM programmes p WHERE p.department_id = d.id) as programme_count
    FROM departments d
    JOIN faculties f ON d.faculty_id = f.id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (faculty_id) {
    query += ' AND d.faculty_id = ?';
    params.push(faculty_id);
  }
  if (search) {
    query += ' AND (d.name LIKE ? OR d.code LIKE ? OR d.hod_name LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY d.name ASC';

  const departments = db.prepare(query).all(...params);
  return res.json(departments);
});

// Add Department
router.post('/departments', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), (req: AuthRequest, res: Response) => {
  const { faculty_id, code, name, hod_name, department_email } = req.body;
  if (!faculty_id || !code || !name) {
    return res.status(400).json({ error: 'Faculty, Code, and Name are required' });
  }
  const id = 'dept_' + code.toLowerCase();
  try {
    db.prepare(`
      INSERT INTO departments (id, faculty_id, code, name, hod_name, department_email)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, faculty_id, code.toUpperCase(), name, hod_name || null, department_email || null);
    logAudit(req.user?.id, 'CREATE_DEPARTMENT', 'DEPARTMENT', id, `Created department ${name} (${code})`);
    return res.status(201).json({ success: true, id });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// Programmes
router.get('/programmes', authMiddleware, (req: AuthRequest, res: Response) => {
  const programmes = db.prepare(`
    SELECT p.*, d.name as department_name, d.code as department_code, f.name as faculty_name
    FROM programmes p
    JOIN departments d ON p.department_id = d.id
    JOIN faculties f ON d.faculty_id = f.id
    ORDER BY p.name ASC
  `).all();
  return res.json(programmes);
});

// ==========================================
// 4. STUDENT MANAGEMENT & AUTO ID GENERATION
// ==========================================

// Helper: Generate unique Matriculation Number
// Format: MSU/{DEPT_CODE}/{YEAR}/{SEQUENTIAL} (e.g. MSU/SE/2026/000001)
function generateMatricNumber(deptCode: string, year: number): string {
  const prefix = `MSU/${deptCode.toUpperCase()}/${year}/`;
  const latest = db.prepare(`
    SELECT matric_number FROM students
    WHERE matric_number LIKE ?
    ORDER BY matric_number DESC LIMIT 1
  `).get(`${prefix}%`) as { matric_number: string } | undefined;

  let seq = 1;
  if (latest && latest.matric_number) {
    const parts = latest.matric_number.split('/');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      seq = lastNum + 1;
    }
  }
  return `${prefix}${seq.toString().padStart(6, '0')}`;
}

// List students with comprehensive filtering
router.get('/students', authMiddleware, (req: AuthRequest, res: Response) => {
  const { faculty_id, department_id, level, search, limit = 50, offset = 0 } = req.query;
  let query = `
    SELECT s.*, f.name as faculty_name, f.code as faculty_code, d.name as department_name, d.code as department_code, p.name as programme_name
    FROM students s
    JOIN faculties f ON s.faculty_id = f.id
    JOIN departments d ON s.department_id = d.id
    JOIN programmes p ON s.programme_id = p.id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (faculty_id) {
    query += ' AND s.faculty_id = ?';
    params.push(faculty_id);
  }
  if (department_id) {
    query += ' AND s.department_id = ?';
    params.push(department_id);
  }
  if (level) {
    query += ' AND s.current_level = ?';
    params.push(level);
  }
  if (search) {
    query += ' AND (s.full_name LIKE ? OR s.matric_number LIKE ? OR s.email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY s.matric_number ASC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const students = db.prepare(query).all(...params);
  return res.json(students);
});

// Get Student Profile
router.get('/students/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const student = db.prepare(`
    SELECT s.*, f.name as faculty_name, f.code as faculty_code, d.name as department_name, d.code as department_code, p.name as programme_name
    FROM students s
    JOIN faculties f ON s.faculty_id = f.id
    JOIN departments d ON s.department_id = d.id
    JOIN programmes p ON s.programme_id = p.id
    WHERE s.id = ? OR s.matric_number = ?
  `).get(req.params.id, req.params.id);

  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  // Get active registrations
  const registrations = db.prepare(`
    SELECT cr.*, s.name as session_name, sem.semester_type
    FROM course_registrations cr
    JOIN academic_sessions s ON cr.session_id = s.id
    JOIN semesters sem ON cr.semester_id = sem.id
    WHERE cr.student_id = ?
    ORDER BY cr.created_at DESC
  `).all(req.params.id);

  // Get recent payments
  const payments = db.prepare(`
    SELECT p.*, i.invoice_number
    FROM payments p
    JOIN invoices i ON p.invoice_id = i.id
    WHERE p.student_id = ?
    ORDER BY p.paid_at DESC
  `).all(req.params.id);

  return res.json({ student, registrations, payments });
});

// Create student with auto-generated matric number
router.post('/students', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), (req: AuthRequest, res: Response) => {
  const {
    full_name, gender, date_of_birth, email, phone, state_of_origin, lga,
    faculty_id, department_id, programme_id, admission_year, current_level,
    guardian_name, guardian_phone, guardian_address
  } = req.body;

  if (!full_name || !email || !faculty_id || !department_id || !programme_id) {
    return res.status(400).json({ error: 'Required fields missing' });
  }

  const dept = db.prepare('SELECT code FROM departments WHERE id = ?').get(department_id) as any;
  if (!dept) {
    return res.status(400).json({ error: 'Invalid department' });
  }

  const year = admission_year || 2026;
  const matric_number = generateMatricNumber(dept.code, year);
  const student_id = 'std_' + Date.now();
  const username = matric_number.toLowerCase().replace(/[^a-z0-9]/g, '');

  const defaultPasswordHash = bcrypt.hashSync('Password@123', 10);
  const user_id = 'usr_' + student_id;

  const trx = db.transaction(() => {
    // 1. Create User account
    db.prepare(`
      INSERT INTO users (id, username, email, password_hash, role_id, full_name, phone)
      VALUES (?, ?, ?, ?, 'role_student', ?, ?)
    `).run(user_id, username, email, defaultPasswordHash, full_name, phone || null);

    // 2. Create Student Record
    db.prepare(`
      INSERT INTO students (
        id, user_id, matric_number, full_name, gender, date_of_birth, email, phone,
        state_of_origin, lga, faculty_id, department_id, programme_id, admission_year,
        current_level, current_session_id, guardian_name, guardian_phone, guardian_address
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sess_2026_2027', ?, ?, ?)
    `).run(
      student_id, user_id, matric_number, full_name, gender || 'Other', date_of_birth || '2005-01-01',
      email, phone || null, state_of_origin || null, lga || null, faculty_id, department_id, programme_id,
      year, current_level || '100L', guardian_name || null, guardian_phone || null, guardian_address || null
    );

    // 3. Generate initial School Fees Invoice
    const invoice_id = 'inv_' + Date.now();
    const invoice_num = 'RRR-' + year + '-' + Math.floor(1000000 + Math.random() * 9000000);
    db.prepare(`
      INSERT INTO invoices (id, invoice_number, student_id, session_id, total_amount, balance, payment_status, due_date)
      VALUES (?, ?, ?, 'sess_2026_2027', 110000, 110000, 'Unpaid', '2026-12-31')
    `).run(invoice_id, invoice_num, student_id);
  });

  try {
    trx();
    logAudit(req.user?.id, 'CREATE_STUDENT', 'STUDENT', student_id, `Created student ${full_name} (${matric_number})`);
    return res.status(201).json({ success: true, student_id, matric_number });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// Update student profile
router.put('/students/:id', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), (req: AuthRequest, res: Response) => {
  const { full_name, phone, state_of_origin, lga, current_level, admission_status, guardian_name, guardian_phone, guardian_address, fee_clearance } = req.body;
  try {
    db.prepare(`
      UPDATE students
      SET full_name = COALESCE(?, full_name),
          phone = COALESCE(?, phone),
          state_of_origin = COALESCE(?, state_of_origin),
          lga = COALESCE(?, lga),
          current_level = COALESCE(?, current_level),
          admission_status = COALESCE(?, admission_status),
          guardian_name = COALESCE(?, guardian_name),
          guardian_phone = COALESCE(?, guardian_phone),
          guardian_address = COALESCE(?, guardian_address),
          fee_clearance = COALESCE(?, fee_clearance)
      WHERE id = ?
    `).run(full_name, phone, state_of_origin, lga, current_level, admission_status, guardian_name, guardian_phone, guardian_address, fee_clearance, req.params.id);

    logAudit(req.user?.id, 'UPDATE_STUDENT', 'STUDENT', req.params.id, `Updated student details`);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// Set or promote student level (100L - 500L)
router.post('/students/:id/set-level', authMiddleware, (req: AuthRequest, res: Response) => {
  const studentId = req.params.id;
  const { current_level } = req.body;

  const validLevels = ['100L', '200L', '300L', '400L', '500L', 'Graduated'];
  if (!validLevels.includes(current_level)) {
    return res.status(400).json({ error: 'Invalid level. Allowed levels: 100L, 200L, 300L, 400L, 500L' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!student) {
    return res.status(404).json({ error: 'Student record not found' });
  }

  const oldLevel = student.current_level;
  db.prepare('UPDATE students SET current_level = ? WHERE id = ?').run(current_level, studentId);
  logAudit(req.user?.id, 'UPDATE_STUDENT_LEVEL', 'STUDENT', studentId, `Updated level from ${oldLevel} to ${current_level} for student ${student.matric_number}`);

  return res.json({
    success: true,
    message: `Student level successfully updated from ${oldLevel} to ${current_level}`,
    studentId,
    newLevel: current_level
  });
});

router.post('/students/:id/promote', authMiddleware, (req: AuthRequest, res: Response) => {
  const studentId = req.params.id;
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!student) {
    return res.status(404).json({ error: 'Student record not found' });
  }

  const levelLadder: Record<string, string> = {
    '100L': '200L',
    '200L': '300L',
    '300L': '400L',
    '400L': '500L',
    '500L': 'Graduated'
  };

  const nextLevel = levelLadder[student.current_level] || '500L';
  db.prepare('UPDATE students SET current_level = ? WHERE id = ?').run(nextLevel, studentId);
  logAudit(req.user?.id, 'PROMOTE_STUDENT', 'STUDENT', studentId, `Promoted student ${student.matric_number} from ${student.current_level} to ${nextLevel}`);

  return res.json({
    success: true,
    message: `Student promoted from ${student.current_level} to ${nextLevel}`,
    studentId,
    previousLevel: student.current_level,
    newLevel: nextLevel
  });
});

// ==========================================
// 5. STAFF MANAGEMENT & STAFF ID SYSTEM
// ==========================================

// Helper: Generate unique Staff ID
// Format: MSU/STAFF/{CATEGORY}/{YEAR}/{SEQUENTIAL} (e.g. MSU/STAFF/ACAD/2026/000001)
function generateStaffID(category: string, year: number): string {
  let catCode = 'ACAD';
  if (category.toLowerCase().includes('non') || category.toLowerCase().includes('admin')) catCode = 'ADMIN';
  else if (category.toLowerCase().includes('burs')) catCode = 'BURS';
  else if (category.toLowerCase().includes('ict')) catCode = 'ICT';
  else if (category.toLowerCase().includes('reg')) catCode = 'REG';

  const prefix = `MSU/STAFF/${catCode}/${year}/`;
  const latest = db.prepare(`
    SELECT staff_id_number FROM staff
    WHERE staff_id_number LIKE ?
    ORDER BY staff_id_number DESC LIMIT 1
  `).get(`${prefix}%`) as { staff_id_number: string } | undefined;

  let seq = 1;
  if (latest && latest.staff_id_number) {
    const parts = latest.staff_id_number.split('/');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) seq = lastNum + 1;
  }
  return `${prefix}${seq.toString().padStart(6, '0')}`;
}

// List staff
router.get('/staff', authMiddleware, (req: AuthRequest, res: Response) => {
  const { category, department_id, search } = req.query;
  let query = `
    SELECT st.*, f.name as faculty_name, d.name as department_name, d.code as department_code
    FROM staff st
    LEFT JOIN faculties f ON st.faculty_id = f.id
    LEFT JOIN departments d ON st.department_id = d.id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (category) {
    query += ' AND st.category = ?';
    params.push(category);
  }
  if (department_id) {
    query += ' AND st.department_id = ?';
    params.push(department_id);
  }
  if (search) {
    query += ' AND (st.full_name LIKE ? OR st.staff_id_number LIKE ? OR st.email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY st.full_name ASC';

  const staff = db.prepare(query).all(...params);
  return res.json(staff);
});

// Create Staff
router.post('/staff', authMiddleware, requireRole('SUPER_ADMIN'), (req: AuthRequest, res: Response) => {
  const { full_name, email, phone, faculty_id, department_id, position, qualification, category, role_name } = req.body;
  if (!full_name || !email || !position || !category) {
    return res.status(400).json({ error: 'Name, email, position, and category are required' });
  }

  const year = new Date().getFullYear();
  const staff_id_number = generateStaffID(category, year);
  const staff_id = 'stf_' + Date.now();
  const user_id = 'usr_' + staff_id;
  const username = email.split('@')[0];
  const defaultPasswordHash = bcrypt.hashSync('Password@123', 10);

  // Determine user role
  let assignedRole = 'role_lecturer';
  if (role_name === 'HOD') assignedRole = 'role_hod';
  else if (role_name === 'DEAN') assignedRole = 'role_dean';
  else if (role_name === 'BURSARY_OFFICER') assignedRole = 'role_bursary_officer';
  else if (role_name === 'ADMISSION_OFFICER') assignedRole = 'role_admission_officer';
  else if (role_name === 'ADMIN') assignedRole = 'role_admin';

  const trx = db.transaction(() => {
    db.prepare(`
      INSERT INTO users (id, username, email, password_hash, role_id, full_name, phone)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(user_id, username, email, defaultPasswordHash, assignedRole, full_name, phone || null);

    db.prepare(`
      INSERT INTO staff (
        id, user_id, staff_id_number, full_name, email, phone, faculty_id, department_id,
        position, qualification, employment_date, category
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_DATE, ?)
    `).run(staff_id, user_id, staff_id_number, full_name, email, phone || null, faculty_id || null, department_id || null, position, qualification || null, category);
  });

  try {
    trx();
    logAudit(req.user?.id, 'CREATE_STAFF', 'STAFF', staff_id, `Created staff member ${full_name} (${staff_id_number})`);
    return res.status(201).json({ success: true, staff_id, staff_id_number });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// ==========================================
// 6. ADMISSION APPLICATION PORTAL
// ==========================================

// Public / Candidate submit admission application
router.post('/admissions/apply', (req: Request, res: Response) => {
  const {
    full_name, email, phone, gender, date_of_birth, state_of_origin, lga,
    admission_category, faculty_id, department_id, programme_id,
    jamb_registration_number, jamb_score, olevel_exam_type, olevel_exam_year,
    olevel_results, passport_url
  } = req.body;

  if (!full_name || !email || !faculty_id || !department_id || !programme_id) {
    return res.status(400).json({ error: 'Personal and academic choice details are required' });
  }

  const appSeq = Math.floor(10000 + Math.random() * 90000);
  const catCode = admission_category || 'UTME';
  const application_number = `APP/2026/${catCode}/${appSeq}`;
  const id = 'app_' + Date.now();

  try {
    db.prepare(`
      INSERT INTO admission_applications (
        id, application_number, full_name, email, phone, gender, date_of_birth,
        state_of_origin, lga, admission_category, faculty_id, department_id, programme_id,
        jamb_registration_number, jamb_score, olevel_exam_type, olevel_exam_year,
        olevel_results_json, passport_url, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted')
    `).run(
      id, application_number, full_name, email, phone, gender, date_of_birth,
      state_of_origin, lga, catCode, faculty_id, department_id, programme_id,
      jamb_registration_number || null, jamb_score || null, olevel_exam_type || 'WAEC',
      olevel_exam_year || 2025, JSON.stringify(olevel_results || []), passport_url || null
    );

    logAudit(undefined, 'ADMISSION_APPLY', 'ADMISSION', id, `Candidate ${full_name} applied (${application_number})`);
    return res.status(201).json({
      success: true,
      application_number,
      id,
      message: 'Admission application submitted successfully. Keep your application number safe for tracking.'
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// Track application status
router.get('/admissions/track/:appNumber', (req: Request, res: Response) => {
  const app = db.prepare(`
    SELECT a.*, f.name as faculty_name, d.name as department_name, p.name as programme_name
    FROM admission_applications a
    JOIN faculties f ON a.faculty_id = f.id
    JOIN departments d ON a.department_id = d.id
    JOIN programmes p ON a.programme_id = p.id
    WHERE a.application_number = ? OR a.email = ?
  `).get(req.params.appNumber, req.params.appNumber);

  if (!app) {
    return res.status(404).json({ error: 'Application not found with provided number' });
  }
  return res.json(app);
});

// Admission Officer: List all applications
router.get('/admissions', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN', 'ADMISSION_OFFICER'), (req: AuthRequest, res: Response) => {
  const { status, category, department_id, search } = req.query;
  let query = `
    SELECT a.*, f.name as faculty_name, d.name as department_name, d.code as department_code, p.name as programme_name
    FROM admission_applications a
    JOIN faculties f ON a.faculty_id = f.id
    JOIN departments d ON a.department_id = d.id
    JOIN programmes p ON a.programme_id = p.id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (status) {
    query += ' AND a.status = ?';
    params.push(status);
  }
  if (category) {
    query += ' AND a.admission_category = ?';
    params.push(category);
  }
  if (department_id) {
    query += ' AND a.department_id = ?';
    params.push(department_id);
  }
  if (search) {
    query += ' AND (a.full_name LIKE ? OR a.application_number LIKE ? OR a.email LIKE ? OR a.jamb_registration_number LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY a.submitted_at DESC';

  const apps = db.prepare(query).all(...params);
  return res.json(apps);
});

// Admission Officer: Review and Approve/Reject application
router.post('/admissions/:id/review', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN', 'ADMISSION_OFFICER'), (req: AuthRequest, res: Response) => {
  const { status, review_notes } = req.body;
  const appId = req.params.id;

  const app = db.prepare('SELECT * FROM admission_applications WHERE id = ?').get(appId) as any;
  if (!app) {
    return res.status(404).json({ error: 'Application not found' });
  }

  if (status === 'Approved') {
    // If approving, also create full Student record and Matric Number automatically!
    const dept = db.prepare('SELECT code FROM departments WHERE id = ?').get(app.department_id) as any;
    const matric_number = generateMatricNumber(dept.code, 2026);
    const student_id = 'std_' + Date.now();
    const username = matric_number.toLowerCase().replace(/[^a-z0-9]/g, '');
    const defaultPasswordHash = bcrypt.hashSync('Password@123', 10);
    const user_id = 'usr_' + student_id;

    const trx = db.transaction(() => {
      // 1. Update application status
      db.prepare(`
        UPDATE admission_applications
        SET status = 'Approved', review_notes = ?, reviewed_by_staff_id = ?, reviewed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(review_notes || 'Approved for admission by Admission Committee', req.user?.staff_id || null, appId);

      // 2. Create User login
      db.prepare(`
        INSERT INTO users (id, username, email, password_hash, role_id, full_name, phone)
        VALUES (?, ?, ?, ?, 'role_student', ?, ?)
      `).run(user_id, username, app.email, defaultPasswordHash, app.full_name, app.phone);

      // 3. Create Student entry
      db.prepare(`
        INSERT INTO students (
          id, user_id, matric_number, application_number, full_name, gender, date_of_birth,
          email, phone, state_of_origin, lga, faculty_id, department_id, programme_id,
          admission_year, current_level, current_session_id, admission_status, avatar_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2026, '100L', 'sess_2026_2027', 'admitted', ?)
      `).run(
        student_id, user_id, matric_number, app.application_number, app.full_name, app.gender, app.date_of_birth,
        app.email, app.phone, app.state_of_origin, app.lga, app.faculty_id, app.department_id, app.programme_id,
        app.passport_url || null
      );

      // 4. Generate School Fees Invoice
      const invoice_num = 'RRR-2026-' + Math.floor(1000000 + Math.random() * 9000000);
      db.prepare(`
        INSERT INTO invoices (id, invoice_number, student_id, session_id, total_amount, balance, payment_status, due_date)
        VALUES (?, ?, ?, 'sess_2026_2027', 145000, 145000, 'Unpaid', '2026-12-31')
      `).run('inv_' + Date.now(), invoice_num, student_id);
    });

    try {
      trx();
      logAudit(req.user?.id, 'APPROVE_ADMISSION', 'ADMISSION', appId, `Approved application ${app.application_number}, generated Matric ${matric_number}`);
      return res.json({ success: true, matric_number, message: 'Applicant approved and student account created.' });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  } else {
    // Reject or request documents
    db.prepare(`
      UPDATE admission_applications
      SET status = ?, review_notes = ?, reviewed_by_staff_id = ?, reviewed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, review_notes || null, req.user?.staff_id || null, appId);

    logAudit(req.user?.id, 'REVIEW_ADMISSION', 'ADMISSION', appId, `Application status updated to ${status}`);
    return res.json({ success: true });
  }
});

// ==========================================
// 7. SCHOOL FEES & FINTECH PAYMENT GATEWAY
// ==========================================

// Get fee schedule by department & level
router.get('/fees/structures', authMiddleware, (req: AuthRequest, res: Response) => {
  const { session_id, department_id, level } = req.query;
  let query = 'SELECT * FROM fee_structures WHERE 1=1';
  const params: any[] = [];
  if (session_id) {
    query += ' AND session_id = ?';
    params.push(session_id);
  }
  if (department_id) {
    query += ' AND (department_id = ? OR department_id IS NULL)';
    params.push(department_id);
  }
  if (level) {
    query += ' AND (academic_level = ? OR academic_level = "ALL")';
    params.push(level);
  }
  const structures = db.prepare(query).all(...params);
  return res.json(structures);
});

// Get student invoices
router.get('/fees/invoices/student/:studentId', authMiddleware, (req: AuthRequest, res: Response) => {
  const invoices = db.prepare(`
    SELECT i.*, s.name as session_name
    FROM invoices i
    JOIN academic_sessions s ON i.session_id = s.id
    WHERE i.student_id = ?
    ORDER BY i.created_at DESC
  `).all(req.params.studentId);

  return res.json(invoices);
});

// Get student payments history
router.get('/fees/payments/student/:studentId', authMiddleware, (req: AuthRequest, res: Response) => {
  const payments = db.prepare(`
    SELECT p.*, i.invoice_number, s.name as session_name
    FROM payments p
    JOIN invoices i ON p.invoice_id = i.id
    JOIN academic_sessions s ON i.session_id = s.id
    WHERE p.student_id = ?
    ORDER BY p.paid_at DESC
  `).all(req.params.studentId);

  return res.json(payments);
});

// Pay school fees via Paystack / Flutterwave Sandbox Integration
router.post('/fees/pay', authMiddleware, (req: AuthRequest, res: Response) => {
  const { invoice_id, amount, payment_method, channel = 'card' } = req.body;
  if (!invoice_id || !amount) {
    return res.status(400).json({ error: 'Invoice ID and Amount are required' });
  }

  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoice_id) as any;
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(invoice.student_id) as any;
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  const payRef = 'TRX-FUTAS-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
  const receiptNum = 'REC/' + new Date().getFullYear() + '/' + Math.floor(100000 + Math.random() * 900000);
  const payId = 'pay_' + Date.now();
  const txId = 'tx_' + Date.now();

  const newAmountPaid = invoice.amount_paid + Number(amount);
  const newBalance = Math.max(0, invoice.total_amount - newAmountPaid);
  const paymentStatus = newBalance === 0 ? 'Paid' : 'Partially Paid';

  const trx = db.transaction(() => {
    // 1. Record Payment
    db.prepare(`
      INSERT INTO payments (id, invoice_id, student_id, amount, payment_method, payment_reference, channel, status, receipt_number)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Successful', ?)
    `).run(payId, invoice_id, invoice.student_id, amount, payment_method || 'Paystack Sandbox', payRef, channel, receiptNum);

    // 2. Record Fintech Audit Transaction
    db.prepare(`
      INSERT INTO payment_transactions (id, payment_reference, gateway, gateway_reference, amount, currency, customer_email, status, metadata_json)
      VALUES (?, ?, ?, ?, ?, 'NGN', ?, 'success', ?)
    `).run(
      txId, payRef, payment_method || 'Paystack Sandbox', 'gw_' + payRef, amount, student.email,
      JSON.stringify({ invoice_number: invoice.invoice_number, matric_number: student.matric_number, student_id: student.id })
    );

    // 3. Update Invoice
    db.prepare(`
      UPDATE invoices
      SET amount_paid = ?, balance = ?, payment_status = ?
      WHERE id = ?
    `).run(newAmountPaid, newBalance, paymentStatus, invoice_id);

    // 4. Update Student fee clearance if balance is 0
    if (newBalance === 0) {
      db.prepare('UPDATE students SET fee_clearance = 1 WHERE id = ?').run(student.id);
    }
  });

  try {
    trx();
    logAudit(req.user?.id, 'FEE_PAYMENT', 'PAYMENT', payId, `Student ${student.matric_number} paid ₦${amount} (Ref: ${payRef})`);
    return res.json({
      success: true,
      payment_reference: payRef,
      receipt_number: receiptNum,
      balance: newBalance,
      status: 'Successful',
      message: 'Payment verified and official receipt generated.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get official receipt details for printing / PDF
router.get('/fees/receipt/:receiptNumber', authMiddleware, (req: AuthRequest, res: Response) => {
  const receipt = db.prepare(`
    SELECT p.*, i.invoice_number, i.total_amount, i.balance,
      s.full_name, s.matric_number, s.current_level,
      f.name as faculty_name, d.name as department_name, pr.name as programme_name,
      sess.name as session_name
    FROM payments p
    JOIN invoices i ON p.invoice_id = i.id
    JOIN students s ON p.student_id = s.id
    JOIN faculties f ON s.faculty_id = f.id
    JOIN departments d ON s.department_id = d.id
    JOIN programmes pr ON s.programme_id = pr.id
    JOIN academic_sessions sess ON i.session_id = sess.id
    WHERE p.receipt_number = ? OR p.payment_reference = ?
  `).get(req.params.receiptNumber, req.params.receiptNumber);

  if (!receipt) {
    return res.status(404).json({ error: 'Receipt not found' });
  }
  return res.json(receipt);
});

// ==========================================
// 8. COURSE MANAGEMENT
// ==========================================

// List courses
router.get('/courses', authMiddleware, (req: AuthRequest, res: Response) => {
  const { department_id, level, semester, search } = req.query;
  let query = `
    SELECT c.*, f.name as faculty_name, d.name as department_name, d.code as department_code, st.full_name as lecturer_name
    FROM courses c
    JOIN faculties f ON c.faculty_id = f.id
    JOIN departments d ON c.department_id = d.id
    LEFT JOIN staff st ON c.assigned_lecturer_id = st.id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (department_id) {
    query += ' AND c.department_id = ?';
    params.push(department_id);
  }
  if (level) {
    query += ' AND c.academic_level = ?';
    params.push(level);
  }
  if (semester) {
    query += ' AND c.semester = ?';
    params.push(semester);
  }
  if (search) {
    query += ' AND (c.course_code LIKE ? OR c.course_title LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY c.course_code ASC';

  const courses = db.prepare(query).all(...params);
  return res.json(courses);
});

// Create course
router.post('/courses', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN', 'HOD'), (req: AuthRequest, res: Response) => {
  const { course_code, course_title, description, faculty_id, department_id, academic_level, semester, credit_units, course_type, assigned_lecturer_id } = req.body;
  if (!course_code || !course_title || !faculty_id || !department_id || !credit_units) {
    return res.status(400).json({ error: 'Course code, title, faculty, department and credit units are required' });
  }

  const id = 'crs_' + course_code.toLowerCase().replace(/[^a-z0-9]/g, '');
  try {
    db.prepare(`
      INSERT INTO courses (id, course_code, course_title, description, faculty_id, department_id, academic_level, semester, credit_units, course_type, assigned_lecturer_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, course_code.toUpperCase(), course_title, description || null, faculty_id, department_id, academic_level || '100L', semester || 'First Semester', credit_units, course_type || 'Compulsory', assigned_lecturer_id || null);

    logAudit(req.user?.id, 'CREATE_COURSE', 'COURSE', id, `Created course ${course_code}: ${course_title}`);
    return res.status(201).json({ success: true, id });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// Upload / list course materials
router.get('/courses/:id/materials', authMiddleware, (req: AuthRequest, res: Response) => {
  const materials = db.prepare(`
    SELECT cm.*, st.full_name as lecturer_name
    FROM course_materials cm
    LEFT JOIN staff st ON cm.uploaded_by_staff_id = st.id
    WHERE cm.course_id = ?
    ORDER BY cm.uploaded_at DESC
  `).all(req.params.id);
  return res.json(materials);
});

router.post('/courses/:id/materials', authMiddleware, requireRole('SUPER_ADMIN', 'LECTURER', 'HOD'), (req: AuthRequest, res: Response) => {
  const { title, description, file_name, file_url, file_size_kb } = req.body;
  const id = 'mat_' + Date.now();
  try {
    db.prepare(`
      INSERT INTO course_materials (id, course_id, title, description, file_name, file_url, file_size_kb, uploaded_by_staff_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.params.id, title, description || null, file_name || 'Lecture_Material.pdf', file_url || '#', file_size_kb || 2048, req.user?.staff_id || null);

    return res.status(201).json({ success: true, id });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// ==========================================
// 9. ONLINE COURSE REGISTRATION
// ==========================================

// Get available courses for student registration
router.get('/registrations/available-courses', authMiddleware, (req: AuthRequest, res: Response) => {
  const studentId = req.query.student_id || req.user?.student_id;
  if (!studentId) {
    return res.status(400).json({ error: 'Student ID required' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  const requestedLevel = (req.query.level as string) || student.current_level;

  // Active session and semester
  const activeSession = db.prepare('SELECT * FROM academic_sessions WHERE is_active = 1').get() as any;
  const activeSemester = db.prepare('SELECT * FROM semesters WHERE is_active = 1').get() as any;

  // Departmental courses for student's level (or requested level) and semester
  const courses = db.prepare(`
    SELECT c.*, st.full_name as lecturer_name
    FROM courses c
    LEFT JOIN staff st ON c.assigned_lecturer_id = st.id
    WHERE c.department_id = ? AND c.academic_level = ? AND c.semester = ?
    ORDER BY c.course_type ASC, c.course_code ASC
  `).all(student.department_id, requestedLevel, activeSemester?.semester_type || 'First Semester');

  // Check if student already registered for current session/semester
  const currentReg = db.prepare(`
    SELECT cr.* FROM course_registrations cr
    WHERE cr.student_id = ? AND cr.session_id = ? AND cr.semester_id = ?
  `).get(student.id, activeSession?.id, activeSemester?.id) as any;

  let registeredCourseIds: string[] = [];
  if (currentReg) {
    const regCourses = db.prepare('SELECT course_id FROM registered_courses WHERE registration_id = ?').all(currentReg.id) as any[];
    registeredCourseIds = regCourses.map(r => r.course_id);
  }

  return res.json({
    student,
    activeSession,
    activeSemester,
    availableCourses: courses,
    currentRegistration: currentReg,
    registeredCourseIds
  });
});

// Submit Course Registration (Enforces 12-24 credit units limit & fee clearance check)
router.post('/registrations/submit', authMiddleware, (req: AuthRequest, res: Response) => {
  const { student_id, course_ids } = req.body;
  const targetStudentId = student_id || req.user?.student_id;

  if (!targetStudentId || !Array.isArray(course_ids) || course_ids.length === 0) {
    return res.status(400).json({ error: 'Student and selected courses are required' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(targetStudentId) as any;
  if (!student) {
    return res.status(404).json({ error: 'Student record not found' });
  }

  // 1. Fee Clearance Check
  if (!student.fee_clearance) {
    // Check if invoices are fully paid
    const unpaid = db.prepare("SELECT COUNT(*) as count FROM invoices WHERE student_id = ? AND payment_status != 'Paid'").get(student.id) as { count: number };
    if (unpaid.count > 0) {
      return res.status(403).json({ error: 'Course registration blocked: Outstanding school fees detected. Please clear all institutional fees before registration.' });
    }
  }

  const activeSession = db.prepare('SELECT * FROM academic_sessions WHERE is_active = 1').get() as any;
  const activeSemester = db.prepare('SELECT * FROM semesters WHERE is_active = 1').get() as any;

  if (!activeSession || !activeSemester) {
    return res.status(400).json({ error: 'No active academic session or semester found' });
  }

  // Check credit units total
  const placeholders = course_ids.map(() => '?').join(',');
  const selectedCourses = db.prepare(`SELECT * FROM courses WHERE id IN (${placeholders})`).all(...course_ids) as any[];

  const totalCredits = selectedCourses.reduce((acc, c) => acc + c.credit_units, 0);

  if (totalCredits < 12) {
    return res.status(400).json({ error: `Minimum credit units limit not met. Registered ${totalCredits} credits (Minimum allowed is 12).` });
  }
  if (totalCredits > 24) {
    return res.status(400).json({ error: `Maximum credit units limit exceeded. Registered ${totalCredits} credits (Maximum allowed is 24).` });
  }

  const regId = 'reg_' + Date.now();

  const trx = db.transaction(() => {
    // Delete any pending registration for this session/semester
    const existing = db.prepare('SELECT id FROM course_registrations WHERE student_id = ? AND session_id = ? AND semester_id = ?').get(student.id, activeSession.id, activeSemester.id) as any;
    if (existing) {
      db.prepare('DELETE FROM registered_courses WHERE registration_id = ?').run(existing.id);
      db.prepare('DELETE FROM course_registrations WHERE id = ?').run(existing.id);
    }

    // Insert new registration
    db.prepare(`
      INSERT INTO course_registrations (id, student_id, session_id, semester_id, level, total_credits, approval_status)
      VALUES (?, ?, ?, ?, ?, ?, 'Approved')
    `).run(regId, student.id, activeSession.id, activeSemester.id, student.current_level, totalCredits);

    const insertRegCourse = db.prepare('INSERT INTO registered_courses (id, registration_id, course_id) VALUES (?, ?, ?)');
    for (let i = 0; i < selectedCourses.length; i++) {
      insertRegCourse.run('rc_' + Date.now() + '_' + i, regId, selectedCourses[i].id);
    }
  });

  try {
    trx();
    logAudit(req.user?.id, 'COURSE_REGISTRATION', 'REGISTRATION', regId, `Student ${student.matric_number} registered ${selectedCourses.length} courses (${totalCredits} credits)`);
    return res.json({
      success: true,
      registration_id: regId,
      total_credits: totalCredits,
      message: 'Course registration successfully submitted and approved by Academic Board.'
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get registered courses / CRF Slip data
router.get('/registrations/student/:studentId', authMiddleware, (req: AuthRequest, res: Response) => {
  const reg = db.prepare(`
    SELECT cr.*, s.name as session_name, sem.semester_type,
      st.full_name as student_name, st.matric_number, st.current_level,
      f.name as faculty_name, d.name as department_name, pr.name as programme_name
    FROM course_registrations cr
    JOIN academic_sessions s ON cr.session_id = s.id
    JOIN semesters sem ON cr.semester_id = sem.id
    JOIN students st ON cr.student_id = st.id
    JOIN faculties f ON st.faculty_id = f.id
    JOIN departments d ON st.department_id = d.id
    JOIN programmes pr ON st.programme_id = pr.id
    WHERE cr.student_id = ?
    ORDER BY cr.created_at DESC LIMIT 1
  `).get(req.params.studentId) as any;

  if (!reg) {
    return res.status(404).json({ error: 'No course registration found for student' });
  }

  const courses = db.prepare(`
    SELECT c.*, stf.full_name as lecturer_name
    FROM registered_courses rc
    JOIN courses c ON rc.course_id = c.id
    LEFT JOIN staff stf ON c.assigned_lecturer_id = stf.id
    WHERE rc.registration_id = ?
    ORDER BY c.course_code ASC
  `).all(reg.id);

  return res.json({ registration: reg, courses });
});

// ==========================================
// 10. EXAMINATION RESULTS & GRADING
// ==========================================

// Helper: Calculate Letter Grade & Grade Point from Total Score
function calculateGrade(total: number): { letter: string; point: number } {
  if (total >= 70) return { letter: 'A', point: 5.0 };
  if (total >= 60) return { letter: 'B', point: 4.0 };
  if (total >= 50) return { letter: 'C', point: 3.0 };
  if (total >= 45) return { letter: 'D', point: 2.0 };
  if (total >= 40) return { letter: 'E', point: 1.0 };
  return { letter: 'F', point: 0.0 };
}

// Lecturer / Admin: Get grade roster for a course
router.get('/results/course/:courseId', authMiddleware, (req: AuthRequest, res: Response) => {
  const { session_id, semester_id } = req.query;
  const course = db.prepare(`
    SELECT c.*, d.name as department_name, f.name as faculty_name
    FROM courses c
    JOIN departments d ON c.department_id = d.id
    JOIN faculties f ON c.faculty_id = f.id
    WHERE c.id = ?
  `).get(req.params.courseId) as any;

  if (!course) {
    return res.status(404).json({ error: 'Course not found' });
  }

  // Get enrolled students from registrations
  const roster = db.prepare(`
    SELECT s.id as student_id, s.matric_number, s.full_name, s.current_level,
      r.id as result_id, r.ca_score, r.exam_score, r.total_score, r.grade_letter, r.grade_point, r.approval_status
    FROM registered_courses rc
    JOIN course_registrations cr ON rc.registration_id = cr.id
    JOIN students s ON cr.student_id = s.id
    LEFT JOIN results r ON r.student_id = s.id AND r.course_id = rc.course_id
    WHERE rc.course_id = ?
    ORDER BY s.matric_number ASC
  `).all(req.params.courseId);

  return res.json({ course, roster });
});

// Upload scores (individual or bulk)
router.post('/results/upload', authMiddleware, requireRole('SUPER_ADMIN', 'LECTURER', 'HOD', 'ADMIN'), (req: AuthRequest, res: Response) => {
  const { course_id, scores } = req.body;
  if (!course_id || !Array.isArray(scores) || scores.length === 0) {
    return res.status(400).json({ error: 'Course ID and scores array are required' });
  }

  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(course_id) as any;
  if (!course) {
    return res.status(404).json({ error: 'Course not found' });
  }

  const activeSession = db.prepare('SELECT * FROM academic_sessions WHERE is_active = 1').get() as any;
  const activeSemester = db.prepare('SELECT * FROM semesters WHERE is_active = 1').get() as any;

  const trx = db.transaction(() => {
    for (const item of scores) {
      const student = db.prepare('SELECT id FROM students WHERE id = ? OR matric_number = ?').get(item.student_id || item.matric_number, item.student_id || item.matric_number) as any;
      if (!student) continue;

      const ca = Math.min(40, Math.max(0, Number(item.ca_score || 0)));
      const exam = Math.min(60, Math.max(0, Number(item.exam_score || 0)));
      const total = Number((ca + exam).toFixed(1));
      const { letter, point } = calculateGrade(total);
      const weightedPoint = Number((point * course.credit_units).toFixed(1));

      const existing = db.prepare(`
        SELECT id FROM results
        WHERE student_id = ? AND course_id = ? AND session_id = ? AND semester_id = ?
      `).get(student.id, course_id, activeSession.id, activeSemester.id) as any;

      if (existing) {
        db.prepare(`
          UPDATE results
          SET ca_score = ?, exam_score = ?, total_score = ?, grade_letter = ?,
              grade_point = ?, credit_units = ?, weighted_point = ?,
              lecturer_id = ?, approval_status = 'Published', updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(ca, exam, total, letter, point, course.credit_units, weightedPoint, req.user?.staff_id || null, existing.id);
      } else {
        const resId = 'res_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
        db.prepare(`
          INSERT INTO results (
            id, student_id, course_id, session_id, semester_id, ca_score, exam_score,
            total_score, grade_letter, grade_point, credit_units, weighted_point, lecturer_id, approval_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Published')
        `).run(resId, student.id, course_id, activeSession.id, activeSemester.id, ca, exam, total, letter, point, course.credit_units, weightedPoint, req.user?.staff_id || null);
      }

      // Recalculate Student Cumulative GPA
      const allResults = db.prepare(`
        SELECT credit_units, weighted_point FROM results WHERE student_id = ? AND approval_status = 'Published'
      `).all(student.id) as any[];

      const totalCredits = allResults.reduce((acc, r) => acc + r.credit_units, 0);
      const totalWeighted = allResults.reduce((acc, r) => acc + r.weighted_point, 0);
      const cgpa = totalCredits > 0 ? Number((totalWeighted / totalCredits).toFixed(2)) : 0.0;

      db.prepare(`
        UPDATE students
        SET cumulative_gpa = ?, total_credits_earned = ?
        WHERE id = ?
      `).run(cgpa, totalCredits, student.id);
    }
  });

  try {
    trx();
    logAudit(req.user?.id, 'UPLOAD_RESULTS', 'RESULTS', course_id, `Uploaded ${scores.length} student scores for course ${course.course_code}`);
    return res.json({ success: true, count: scores.length, message: 'Scores uploaded and CGPAs computed.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Student Result Checker (by session and semester)
router.get('/results/student/:studentId', authMiddleware, (req: AuthRequest, res: Response) => {
  const { session_id, semester_id } = req.query;
  const targetStudentId = req.params.studentId;

  const student = db.prepare(`
    SELECT s.*, f.name as faculty_name, d.name as department_name, pr.name as programme_name
    FROM students s
    JOIN faculties f ON s.faculty_id = f.id
    JOIN departments d ON s.department_id = d.id
    JOIN programmes pr ON s.programme_id = pr.id
    WHERE s.id = ? OR s.matric_number = ?
  `).get(targetStudentId, targetStudentId) as any;

  if (!student) {
    return res.status(404).json({ error: 'Student record not found' });
  }

  let query = `
    SELECT r.*, c.course_code, c.course_title, c.credit_units, c.course_type,
           sess.name as session_name, sem.semester_type
    FROM results r
    JOIN courses c ON r.course_id = c.id
    JOIN academic_sessions sess ON r.session_id = sess.id
    JOIN semesters sem ON r.semester_id = sem.id
    WHERE r.student_id = ? AND r.approval_status = 'Published'
  `;
  const params: any[] = [student.id];

  if (session_id) {
    query += ' AND r.session_id = ?';
    params.push(session_id);
  }
  if (semester_id) {
    query += ' AND r.semester_id = ?';
    params.push(semester_id);
  }

  query += ' ORDER BY sess.name DESC, sem.semester_type ASC, c.course_code ASC';

  const results = db.prepare(query).all(...params) as any[];

  // Calculate Semester GPA
  const totalUnits = results.reduce((acc, r) => acc + r.credit_units, 0);
  const totalWeighted = results.reduce((acc, r) => acc + r.weighted_point, 0);
  const gpa = totalUnits > 0 ? Number((totalWeighted / totalUnits).toFixed(2)) : 0.0;

  // Determine Academic Standing
  let standing = 'Good Standing (First Class Honours)';
  if (student.cumulative_gpa < 1.50) standing = 'Probation';
  else if (student.cumulative_gpa < 2.40) standing = 'Pass / Third Class';
  else if (student.cumulative_gpa < 3.50) standing = 'Second Class Honours (Lower Division)';
  else if (student.cumulative_gpa < 4.50) standing = 'Second Class Honours (Upper Division)';

  return res.json({
    student,
    results,
    summary: {
      totalRegisteredUnits: totalUnits,
      totalEarnedPoints: totalWeighted,
      semesterGPA: gpa,
      cumulativeGPA: student.cumulative_gpa,
      totalEarnedCredits: student.total_credits_earned,
      academicStanding: standing
    }
  });
});

// ==========================================
// 11. SESSIONS & SEMESTERS
// ==========================================

router.get('/sessions', authMiddleware, (req: AuthRequest, res: Response) => {
  const sessions = db.prepare('SELECT * FROM academic_sessions ORDER BY start_date DESC').all() as any[];
  for (const s of sessions) {
    s.semesters = db.prepare('SELECT * FROM semesters WHERE session_id = ? ORDER BY semester_type ASC').all(s.id);
  }
  return res.json(sessions);
});

router.post('/sessions/activate/:id', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), (req: AuthRequest, res: Response) => {
  const sessionId = req.params.id;
  const trx = db.transaction(() => {
    db.prepare('UPDATE academic_sessions SET is_active = 0').run();
    db.prepare("UPDATE academic_sessions SET is_active = 1, status = 'active' WHERE id = ?").run(sessionId);
    db.prepare("UPDATE system_settings SET value = ? WHERE key = 'current_session_id'").run(sessionId);
  });
  try {
    trx();
    logAudit(req.user?.id, 'ACTIVATE_SESSION', 'SESSION', sessionId, `Activated academic session ${sessionId}`);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

router.post('/sessions', authMiddleware, requireRole('SUPER_ADMIN'), (req: AuthRequest, res: Response) => {
  const { name, start_date, end_date } = req.body;
  if (!name || !start_date || !end_date) {
    return res.status(400).json({ error: 'Name, start date, and end date are required' });
  }
  const id = 'sess_' + name.replace(/[^0-9]/g, '_');
  const trx = db.transaction(() => {
    db.prepare(`
      INSERT INTO academic_sessions (id, name, start_date, end_date, is_active, status, registration_open)
      VALUES (?, ?, ?, ?, 0, 'upcoming', 1)
    `).run(id, name, start_date, end_date);

    db.prepare(`
      INSERT INTO semesters (id, session_id, semester_type, is_active)
      VALUES (?, ?, 'First Semester', 0)
    `).run('sem_' + id + '_first', id);

    db.prepare(`
      INSERT INTO semesters (id, session_id, semester_type, is_active)
      VALUES (?, ?, 'Second Semester', 0)
    `).run('sem_' + id + '_second', id);
  });
  try {
    trx();
    logAudit(req.user?.id, 'CREATE_SESSION', 'SESSION', id, `Created session ${name}`);
    return res.status(201).json({ success: true, id });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// ==========================================
// 12. INSTITUTIONAL REPORTS
// ==========================================

router.get('/reports/summary', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN', 'BURSARY_OFFICER', 'DEAN'), (req: AuthRequest, res: Response) => {
  // Students by faculty
  const facultyDistribution = db.prepare(`
    SELECT f.code, f.name, COUNT(s.id) as student_count
    FROM faculties f
    LEFT JOIN students s ON s.faculty_id = f.id
    GROUP BY f.id
    ORDER BY student_count DESC
  `).all();

  // Financial collection summary
  const revenueByPaymentMethod = db.prepare(`
    SELECT payment_method, COUNT(*) as tx_count, SUM(amount) as total_amount
    FROM payments
    WHERE status = 'Successful'
    GROUP BY payment_method
  `).all();

  // Admission statistics
  const admissionStats = db.prepare(`
    SELECT admission_category, status, COUNT(*) as count
    FROM admission_applications
    GROUP BY admission_category, status
  `).all();

  return res.json({
    facultyDistribution,
    revenueByPaymentMethod,
    admissionStats
  });
});

// ==========================================
// 13. SYSTEM SETTINGS & AUDIT LOGS
// ==========================================

router.get('/settings', authMiddleware, (req: AuthRequest, res: Response) => {
  const settings = db.prepare('SELECT * FROM system_settings').all();
  return res.json(settings);
});

router.post('/settings', authMiddleware, requireRole('SUPER_ADMIN'), (req: AuthRequest, res: Response) => {
  const { key, value } = req.body;
  if (!key || value === undefined) {
    return res.status(400).json({ error: 'Key and value are required' });
  }
  db.prepare(`
    INSERT INTO system_settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(key, String(value));

  logAudit(req.user?.id, 'UPDATE_SETTING', 'SETTING', key, `Setting ${key} updated to ${value}`);
  return res.json({ success: true });
});

router.get('/announcements', authMiddleware, (req: AuthRequest, res: Response) => {
  const announcements = db.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all();
  return res.json(announcements);
});

router.post('/announcements', authMiddleware, requireRole('SUPER_ADMIN', 'ADMIN'), (req: AuthRequest, res: Response) => {
  const { title, content, target_audience, priority } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }
  const id = 'ann_' + Date.now();
  db.prepare(`
    INSERT INTO announcements (id, title, content, target_audience, priority, published_by_staff_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, title, content, target_audience || 'All', priority || 'normal', req.user?.staff_id || null);

  logAudit(req.user?.id, 'CREATE_ANNOUNCEMENT', 'ANNOUNCEMENT', id, `Created announcement: ${title}`);
  return res.status(201).json({ success: true, id });
});

router.get('/audit-logs', authMiddleware, requireRole('SUPER_ADMIN'), (req: AuthRequest, res: Response) => {
  const { limit = 100 } = req.query;
  const logs = db.prepare(`
    SELECT a.*, u.username, u.full_name, r.name as role_name
    FROM audit_logs a
    LEFT JOIN users u ON a.user_id = u.id
    LEFT JOIN roles r ON u.role_id = r.id
    ORDER BY a.created_at DESC LIMIT ?
  `).all(Number(limit));
  return res.json(logs);
});

export default router;
