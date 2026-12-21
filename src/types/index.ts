export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'ADMISSION_OFFICER'
  | 'BURSARY_OFFICER'
  | 'LECTURER'
  | 'STUDENT'
  | 'HOD'
  | 'DEAN';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  role_id: string;
  full_name: string;
  phone?: string;
  student_id?: string;
  matric_number?: string;
  staff_id?: string;
  staff_id_number?: string;
  faculty_id?: string;
  department_id?: string;
}

export interface Faculty {
  id: string;
  code: string;
  name: string;
  dean_name?: string;
  dean_staff_id?: string;
  description?: string;
  status: string;
  department_count?: number;
  student_count?: number;
  lecturer_count?: number;
  course_count?: number;
}

export interface Department {
  id: string;
  faculty_id: string;
  code: string;
  name: string;
  hod_name?: string;
  hod_staff_id?: string;
  department_email?: string;
  status: string;
  faculty_name?: string;
  faculty_code?: string;
  student_count?: number;
  course_count?: number;
  programme_count?: number;
}

export interface Programme {
  id: string;
  department_id: string;
  code: string;
  name: string;
  degree_type: string;
  duration_years: number;
  department_name?: string;
  faculty_name?: string;
}

export interface Student {
  id: string;
  user_id?: string;
  matric_number: string;
  application_number?: string;
  full_name: string;
  gender: string;
  date_of_birth: string;
  email: string;
  phone?: string;
  state_of_origin?: string;
  lga?: string;
  faculty_id: string;
  department_id: string;
  programme_id: string;
  admission_year: number;
  current_level: string;
  current_session_id?: string;
  admission_status: string;
  avatar_url?: string;
  guardian_name?: string;
  guardian_phone?: string;
  guardian_address?: string;
  cumulative_gpa: number;
  total_credits_earned: number;
  fee_clearance: number;
  faculty_name?: string;
  faculty_code?: string;
  department_name?: string;
  department_code?: string;
  programme_name?: string;
}

export interface Staff {
  id: string;
  user_id?: string;
  staff_id_number: string;
  full_name: string;
  email: string;
  phone?: string;
  faculty_id?: string;
  department_id?: string;
  position: string;
  qualification?: string;
  employment_date: string;
  category: 'Academic' | 'Non-Academic' | 'Administration' | 'Bursary' | 'ICT' | 'Registry';
  account_status: string;
  avatar_url?: string;
  faculty_name?: string;
  department_name?: string;
  department_code?: string;
}

export interface AdmissionApplication {
  id: string;
  application_number: string;
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  date_of_birth: string;
  state_of_origin: string;
  lga: string;
  admission_category: 'UTME' | 'Direct Entry' | 'Postgraduate' | 'Transfer Admission' | 'Diploma' | 'Pre-degree';
  faculty_id: string;
  department_id: string;
  programme_id: string;
  jamb_registration_number?: string;
  jamb_score?: number;
  olevel_exam_type?: string;
  olevel_exam_year?: number;
  olevel_results_json?: string;
  passport_url?: string;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Awaiting Documents' | 'Approved' | 'Rejected';
  review_notes?: string;
  reviewed_at?: string;
  submitted_at: string;
  faculty_name?: string;
  department_name?: string;
  department_code?: string;
  programme_name?: string;
}

export interface Course {
  id: string;
  course_code: string;
  course_title: string;
  description?: string;
  faculty_id: string;
  department_id: string;
  academic_level: string;
  semester: string;
  credit_units: number;
  course_type: 'Compulsory' | 'Elective' | 'General (GST)';
  assigned_lecturer_id?: string;
  lecturer_name?: string;
  faculty_name?: string;
  department_name?: string;
  department_code?: string;
}

export interface CourseMaterial {
  id: string;
  course_id: string;
  title: string;
  description?: string;
  file_name: string;
  file_url: string;
  file_size_kb?: number;
  lecturer_name?: string;
  uploaded_at: string;
}

export interface CourseRegistration {
  id: string;
  student_id: string;
  session_id: string;
  semester_id: string;
  level: string;
  total_credits: number;
  approval_status: 'Pending' | 'Approved' | 'Rejected';
  session_name?: string;
  semester_type?: string;
  student_name?: string;
  matric_number?: string;
  faculty_name?: string;
  department_name?: string;
  programme_name?: string;
  courses?: Course[];
}

export interface FeeStructure {
  id: string;
  session_id: string;
  faculty_id?: string;
  department_id?: string;
  academic_level?: string;
  fee_type: string;
  amount: number;
  is_compulsory: number;
  description?: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  student_id: string;
  session_id: string;
  total_amount: number;
  amount_paid: number;
  balance: number;
  payment_status: 'Unpaid' | 'Partially Paid' | 'Paid';
  due_date?: string;
  session_name?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  student_id: string;
  amount: number;
  payment_method: string;
  payment_reference: string;
  channel: string;
  status: 'Successful' | 'Pending' | 'Failed';
  receipt_number: string;
  invoice_number?: string;
  session_name?: string;
  full_name?: string;
  matric_number?: string;
  current_level?: string;
  faculty_name?: string;
  department_name?: string;
  programme_name?: string;
  paid_at: string;
}

export interface Result {
  id: string;
  student_id: string;
  course_id: string;
  session_id: string;
  semester_id: string;
  ca_score: number;
  exam_score: number;
  total_score: number;
  grade_letter: string;
  grade_point: number;
  credit_units: number;
  weighted_point: number;
  approval_status: 'Draft' | 'Submitted_HOD' | 'Approved_HOD' | 'Senate_Approved' | 'Published';
  course_code?: string;
  course_title?: string;
  course_type?: string;
  session_name?: string;
  semester_type?: string;
  matric_number?: string;
  full_name?: string;
}

export interface AcademicSession {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: number;
  status: 'active' | 'upcoming' | 'completed' | 'archived';
  registration_open: number;
  registration_deadline?: string;
  semesters?: Semester[];
}

export interface Semester {
  id: string;
  session_id: string;
  semester_type: 'First Semester' | 'Second Semester';
  is_active: number;
  exam_start_date?: string;
  exam_end_date?: string;
  results_published: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  target_audience: string;
  priority: 'normal' | 'urgent' | 'banner';
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details?: string;
  ip_address?: string;
  created_at: string;
  username?: string;
  full_name?: string;
  role_name?: string;
}
