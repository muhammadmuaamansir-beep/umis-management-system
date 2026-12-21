import { User, UserRole } from '../types/index.ts';

const TOKEN_KEY = 'umis_auth_token';
const USER_KEY = 'umis_auth_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const data = localStorage.getItem(USER_KEY);
  return data ? JSON.parse(data) : null;
}

export function setSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const api = {
  // Auth & Biometrics
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  biometricLogin: (data: { credential_id?: string; username?: string; email?: string; biometric_token?: string }) =>
    request<{ token: string; user: User; biometric: { verified: boolean; deviceName: string; authenticatedAt: string } }>('/auth/biometric/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getBiometricUsers: () => request<{ users: any[] }>('/auth/biometric/users'),
  registerBiometric: (data: { credential_id?: string; device_name?: string; public_key?: string }) =>
    request<any>('/auth/biometric/register', { method: 'POST', body: JSON.stringify(data) }),
  getBiometricCredentials: () => request<{ credentials: any[] }>('/auth/biometric/credentials'),

  switchRole: (role: UserRole) =>
    request<{ token: string; user: User }>('/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  getMe: () => request<{ user: User }>('/auth/me'),

  // Unique ID Generator & Registry Verification
  generateUniqueId: (type: string, options: any = {}) =>
    request<{ success: boolean; type: string; generatedId: string; timestamp: string }>('/utils/generate-unique-id', {
      method: 'POST',
      body: JSON.stringify({ type, options }),
    }),

  verifyUniqueId: (id: string) =>
    request<{ valid: boolean; entityType?: string; record?: any; message?: string }>('/utils/verify-unique-id', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),

  // Dashboard
  getDashboardMetrics: () => request<any>('/dashboard/metrics'),

  // Faculties & Departments (50+)
  getFaculties: () => request<any[]>('/faculties'),
  createFaculty: (data: any) => request<any>('/faculties', { method: 'POST', body: JSON.stringify(data) }),
  getDepartments: (params?: { faculty_id?: string; search?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<any[]>(`/departments${query ? `?${query}` : ''}`);
  },
  createDepartment: (data: any) => request<any>('/departments', { method: 'POST', body: JSON.stringify(data) }),
  getProgrammes: () => request<any[]>('/programmes'),

  // Students
  getStudents: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return request<any[]>(`/students${query ? `?${query}` : ''}`);
  },
  getStudent: (id: string) => request<any>(`/students/${id}`),
  createStudent: (data: any) => request<any>('/students', { method: 'POST', body: JSON.stringify(data) }),
  updateStudent: (id: string, data: any) => request<any>(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  setStudentLevel: (id: string, current_level: string) =>
    request<any>(`/students/${id}/set-level`, { method: 'POST', body: JSON.stringify({ current_level }) }),
  promoteStudent: (id: string) => request<any>(`/students/${id}/promote`, { method: 'POST' }),

  // Staff
  getStaff: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return request<any[]>(`/staff${query ? `?${query}` : ''}`);
  },
  createStaff: (data: any) => request<any>('/staff', { method: 'POST', body: JSON.stringify(data) }),

  // Admissions
  submitApplication: (data: any) => request<any>('/admissions/apply', { method: 'POST', body: JSON.stringify(data) }),
  trackApplication: (appNumber: string) => request<any>(`/admissions/track/${appNumber}`),
  getApplications: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return request<any[]>(`/admissions${query ? `?${query}` : ''}`);
  },
  reviewApplication: (id: string, data: { status: string; review_notes?: string }) =>
    request<any>(`/admissions/${id}/review`, { method: 'POST', body: JSON.stringify(data) }),

  // Fees & Payment Gateway
  getFeeStructures: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return request<any[]>(`/fees/structures${query ? `?${query}` : ''}`);
  },
  getStudentInvoices: (studentId: string) => request<any[]>(`/fees/invoices/student/${studentId}`),
  getStudentPayments: (studentId: string) => request<any[]>(`/fees/payments/student/${studentId}`),
  payFees: (data: { invoice_id: string; amount: number; payment_method?: string; channel?: string }) =>
    request<any>('/fees/pay', { method: 'POST', body: JSON.stringify(data) }),
  getReceipt: (receiptNumber: string) => request<any>(`/fees/receipt/${receiptNumber}`),

  // Courses
  getCourses: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return request<any[]>(`/courses${query ? `?${query}` : ''}`);
  },
  createCourse: (data: any) => request<any>('/courses', { method: 'POST', body: JSON.stringify(data) }),
  getCourseMaterials: (courseId: string) => request<any[]>(`/courses/${courseId}/materials`),
  uploadCourseMaterial: (courseId: string, data: any) =>
    request<any>(`/courses/${courseId}/materials`, { method: 'POST', body: JSON.stringify(data) }),

  // Course Registration
  getAvailableCourses: (studentId?: string, level?: string) => {
    const params: Record<string, string> = {};
    if (studentId) params.student_id = studentId;
    if (level) params.level = level;
    const query = new URLSearchParams(params).toString();
    return request<any>(`/registrations/available-courses${query ? `?${query}` : ''}`);
  },
  submitRegistration: (data: { student_id?: string; course_ids: string[] }) =>
    request<any>('/registrations/submit', { method: 'POST', body: JSON.stringify(data) }),
  getStudentRegistration: (studentId: string) => request<any>(`/registrations/student/${studentId}`),

  // Results & Grading
  getCourseRoster: (courseId: string) => request<any>(`/results/course/${courseId}`),
  uploadScores: (data: { course_id: string; scores: any[] }) =>
    request<any>('/results/upload', { method: 'POST', body: JSON.stringify(data) }),
  getStudentResults: (studentId: string, params?: { session_id?: string; semester_id?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<any>(`/results/student/${studentId}${query ? `?${query}` : ''}`);
  },

  // Sessions & Semesters
  getSessions: () => request<any[]>('/sessions'),
  activateSession: (id: string) => request<any>(`/sessions/activate/${id}`, { method: 'POST' }),
  createSession: (data: any) => request<any>('/sessions', { method: 'POST', body: JSON.stringify(data) }),

  // Reports
  getReportsSummary: () => request<any>('/reports/summary'),

  // Settings & Announcements
  getSettings: () => request<any[]>('/settings'),
  updateSetting: (key: string, value: string) =>
    request<any>('/settings', { method: 'POST', body: JSON.stringify({ key, value }) }),
  getAnnouncements: () => request<any[]>('/announcements'),
  createAnnouncement: (data: any) =>
    request<any>('/announcements', { method: 'POST', body: JSON.stringify(data) }),
  getAuditLogs: (limit?: number) => request<any[]>(`/audit-logs${limit ? `?limit=${limit}` : ''}`),
};
