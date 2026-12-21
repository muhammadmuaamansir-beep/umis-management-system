import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  CreditCard,
  BookOpen,
  Award,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileText,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Layers,
  Printer,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  FolderOpen,
  Fingerprint,
  Hash,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { Student, Course, CourseRegistration, Invoice, Payment, Result, User } from '../../types/index.ts';
import { api } from '../../lib/api.ts';
import {
  generateAdmissionLetter,
  generatePaymentReceipt,
  generateCourseRegistrationSlip,
  generateStatementOfResults
} from '../../lib/pdfGenerator.ts';
import { PaystackModal } from '../common/PaystackModal.tsx';

interface StudentDashboardProps {
  currentUser: User;
  initialTab?: string;
  onOpenBiometric?: () => void;
  onOpenUniqueIdModal?: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentUser,
  initialTab = 'overview',
  onOpenBiometric,
  onOpenUniqueIdModal,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [student, setStudent] = useState<Student | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [registration, setRegistration] = useState<CourseRegistration | null>(null);
  const [regCourses, setRegCourses] = useState<Course[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [resultsData, setResultsData] = useState<{ results: Result[]; summary: any } | null>(null);
  const [courseMaterials, setCourseMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [courseLevelFilter, setCourseLevelFilter] = useState<string>('all');
  const [isPromoting, setIsPromoting] = useState<boolean>(false);

  const studentId = currentUser.student_id || 'std_1';

  const loadData = async (overrideLevel?: string) => {
    setLoading(true);
    try {
      // 1. Fetch Student Profile
      const studentRes = await api.getStudent(studentId);
      setStudent(studentRes.student);

      // 2. Fetch Invoices & Payments
      const invRes = await api.getStudentInvoices(studentId);
      setInvoices(invRes);

      const payRes = await api.getStudentPayments(studentId);
      setPayments(payRes);

      // 3. Fetch Course Registration & Available Courses
      const targetLevel = overrideLevel && overrideLevel !== 'all' ? overrideLevel : (studentRes.student?.current_level || '100L');
      const availRes = await api.getAvailableCourses(studentId, targetLevel);
      setAvailableCourses(availRes.availableCourses || []);
      if (availRes.registeredCourseIds) {
        setSelectedCourseIds(availRes.registeredCourseIds);
      }

      try {
        const regRes = await api.getStudentRegistration(studentId);
        setRegistration(regRes.registration);
        setRegCourses(regRes.courses || []);
      } catch {
        // Not registered yet
      }

      // 4. Fetch Results
      const resData = await api.getStudentResults(studentId);
      setResultsData(resData);

      // 5. Fetch Sample Course Materials
      if (availRes.availableCourses && availRes.availableCourses.length > 0) {
        const matRes = await api.getCourseMaterials(availRes.availableCourses[0].id);
        setCourseMaterials(matRes);
      }
    } catch (err: any) {
      console.error('Failed to load student data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSetLevel = async (newLevel: string) => {
    setIsPromoting(true);
    try {
      const res = await api.setStudentLevel(studentId, newLevel);
      setSuccessMessage(res.message);
      await loadData(newLevel);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update level');
    } finally {
      setIsPromoting(false);
    }
  };

  const handlePromote = async () => {
    setIsPromoting(true);
    try {
      const res = await api.promoteStudent(studentId);
      setSuccessMessage(res.message);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to promote student');
    } finally {
      setIsPromoting(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [studentId]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Handle course checkbox toggle
  const toggleCourse = (courseId: string) => {
    if (selectedCourseIds.includes(courseId)) {
      setSelectedCourseIds(selectedCourseIds.filter(id => id !== courseId));
    } else {
      setSelectedCourseIds([...selectedCourseIds, courseId]);
    }
  };

  // Submit Course Registration
  const handleSubmitRegistration = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.submitRegistration({
        student_id: studentId,
        course_ids: selectedCourseIds,
      });
      setSuccessMessage(res.message);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Calculate selected credits
  const currentSelectedCredits = availableCourses
    .filter(c => selectedCourseIds.includes(c.id))
    .reduce((sum, c) => sum + c.credit_units, 0);

  const activeInvoice = invoices.find(i => i.balance > 0) || invoices[0];

  if (loading && !student) {
    return (
      <div className="p-8 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500 font-medium">Loading Student Academic Records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Alert Banners */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-700 hover:text-emerald-900 font-bold">✕</button>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-rose-700 hover:text-rose-900 font-bold">✕</button>
        </div>
      )}

      {/* Student Biodata & Matric Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="h-24 bg-linear-to-r from-emerald-900 via-emerald-800 to-amber-700 p-6 flex items-end justify-between text-white relative">
          <div className="absolute top-3 right-4 flex items-center gap-2 text-xs text-amber-200">
            <ShieldCheck className="w-4 h-4" />
            <span>NUC Validated Student Profile</span>
          </div>
        </div>

        <div className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 -mt-10 mb-4">
            <div className="flex items-end gap-4">
              <div className="w-20 h-20 rounded-2xl border-4 border-white shadow-md bg-slate-200 overflow-hidden shrink-0">
                <img
                  src={student?.avatar_url || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200'}
                  alt={student?.full_name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-900">{student?.full_name}</h1>
                  <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {student?.admission_status?.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs font-mono font-bold text-emerald-700 mt-0.5">
                  Matric No: {student?.matric_number}
                </p>
                <p className="text-xs text-slate-500">
                  {student?.programme_name || 'B.Sc. Software Engineering'} • {student?.department_name} ({student?.current_level})
                </p>
              </div>
            </div>

            {/* Quick Action Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${
                student?.fee_clearance
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                <CreditCard className="w-3.5 h-3.5" />
                {student?.fee_clearance ? 'Fees Fully Cleared' : 'Fees Payment Pending'}
              </span>

              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1.5 font-mono">
                <Award className="w-3.5 h-3.5" />
                CGPA: {student?.cumulative_gpa?.toFixed(2) || '0.00'} (1st Class)
              </span>

              {onOpenBiometric && (
                <button
                  onClick={onOpenBiometric}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5 transition-colors"
                >
                  <Fingerprint className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                  Passkey Enrolled
                </button>
              )}
            </div>
          </div>

          {/* 100L to 500L Academic Level Progression Switcher */}
          <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              <div>
                <span className="text-xs font-bold text-slate-800">Academic Level Progression:</span>
                <span className="text-xs text-slate-500 ml-1.5">
                  Current Level: <strong className="text-emerald-700 font-bold">{student?.current_level || '100L'}</strong> (100L to 500L Degrees)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {['100L', '200L', '300L', '400L', '500L'].map((lvl) => {
                const isCurrent = student?.current_level === lvl;
                return (
                  <button
                    key={lvl}
                    disabled={isPromoting}
                    onClick={() => handleSetLevel(lvl)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      isCurrent
                        ? 'bg-emerald-700 text-white shadow-xs ring-2 ring-emerald-500/30'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-600 hover:text-emerald-700'
                    }`}
                  >
                    {lvl}
                  </button>
                );
              })}

              <button
                disabled={isPromoting}
                onClick={handlePromote}
                className="px-3 py-1 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-1 shadow-xs transition-colors"
                title="Promote to Next Academic Level"
              >
                <Sparkles className="w-3 h-3" />
                {isPromoting ? 'Promoting...' : 'Promote'}
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-0.5 text-xs font-semibold">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'profile', label: 'Biodata & Profile' },
              { id: 'admission', label: 'Admission Letter' },
              { id: 'fees', label: 'School Fees & Receipts' },
              { id: 'course-reg', label: 'Course Registration' },
              { id: 'crf', label: 'Registered CRF Slip' },
              { id: 'results', label: 'Semester Results & Transcript' },
              { id: 'materials', label: 'Course Materials (LMS)' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3.5 rounded-t-lg transition-all shrink-0 border-b-2 font-medium ${
                  activeTab === tab.id
                    ? 'border-emerald-600 text-emerald-800 bg-emerald-50/50 font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* TAB 1: OVERVIEW */}
      {/* ========================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">Cumulative CGPA</span>
                <Award className="w-5 h-5 text-amber-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {student?.cumulative_gpa?.toFixed(2) || '4.58'}
              </p>
              <p className="text-[11px] text-emerald-700 font-medium mt-1">
                First Class Honours Standing
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">Total Credits Earned</span>
                <BookOpen className="w-5 h-5 text-indigo-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {student?.total_credits_earned || 72}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Out of ~140 required for B.Sc.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">2026/2027 School Fees</span>
                <CreditCard className="w-5 h-5 text-emerald-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {student?.fee_clearance ? '₦0.00' : `₦${activeInvoice?.balance?.toLocaleString('en-NG')}`}
              </p>
              <p className={`text-[11px] font-bold mt-1 ${student?.fee_clearance ? 'text-emerald-700' : 'text-amber-700'}`}>
                {student?.fee_clearance ? 'Fully Cleared for Session' : 'Balance Outstanding'}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">Current Semester Courses</span>
                <GraduationCap className="w-5 h-5 text-teal-500" />
              </div>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {regCourses.length || 6} Courses
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                17 Registered Credit Units
              </p>
            </div>
          </div>

          {/* Quick PDF Downloads Widget */}
          <div className="bg-linear-to-r from-slate-900 to-emerald-950 rounded-2xl p-6 text-white shadow-md">
            <h3 className="text-base font-bold mb-1 flex items-center gap-2">
              <Printer className="w-5 h-5 text-amber-400" />
              <span>Official University Document Printing</span>
            </h3>
            <p className="text-xs text-slate-300 mb-4">
              All documents generated with official cryptographic watermarks, NUC security seals, and Registrar digital endorsements.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                onClick={() => {
                  if (student) {
                    generateAdmissionLetter(
                      {
                        id: 'app_1',
                        application_number: student.application_number || 'APP/2026/UTME/10042',
                        full_name: student.full_name,
                        email: student.email,
                        phone: student.phone || '',
                        gender: student.gender,
                        date_of_birth: student.date_of_birth,
                        state_of_origin: student.state_of_origin || 'Kano State',
                        lga: student.lga || 'Nassarawa',
                        admission_category: 'UTME',
                        faculty_id: student.faculty_id,
                        department_id: student.department_id,
                        programme_id: student.programme_id,
                        faculty_name: student.faculty_name,
                        department_name: student.department_name,
                        programme_name: student.programme_name,
                        status: 'Approved',
                        submitted_at: '2026-08-10'
                      },
                      student.matric_number
                    );
                  }
                }}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-left transition-all"
              >
                <FileText className="w-4 h-4 text-amber-300 mb-1" />
                <p className="text-xs font-bold">Admission Letter</p>
                <p className="text-[10px] text-slate-300">Provisional Offer (PDF)</p>
              </button>

              <button
                onClick={() => {
                  if (payments[0]) generatePaymentReceipt(payments[0]);
                }}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-left transition-all"
              >
                <CreditCard className="w-4 h-4 text-emerald-300 mb-1" />
                <p className="text-xs font-bold">Bursary Receipt</p>
                <p className="text-[10px] text-slate-300">Official e-Receipt (PDF)</p>
              </button>

              <button
                onClick={() => {
                  if (registration) generateCourseRegistrationSlip(registration, regCourses);
                }}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-left transition-all"
              >
                <BookOpen className="w-4 h-4 text-teal-300 mb-1" />
                <p className="text-xs font-bold">Course Form (CRF)</p>
                <p className="text-[10px] text-slate-300">Course Registration Slip</p>
              </button>

              <button
                onClick={() => {
                  if (student && resultsData) {
                    generateStatementOfResults(student, resultsData.results, resultsData.summary);
                  }
                }}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-left transition-all"
              >
                <Award className="w-4 h-4 text-indigo-300 mb-1" />
                <p className="text-xs font-bold">Statement of Result</p>
                <p className="text-[10px] text-slate-300">Semester Transcript (PDF)</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 2: BIODATA & PROFILE */}
      {/* ========================================== */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Student Personal & Academic Record</h3>
              <p className="text-xs text-slate-500">Official student profile maintained at the University Central Registry.</p>
            </div>
            <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-lg border">
              ID: {student?.matric_number}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Personal Details */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] text-emerald-800">
                1. Personal Information
              </h4>
              <div className="p-4 rounded-xl bg-slate-50 space-y-2.5">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Full Legal Name:</span>
                  <span className="font-bold text-slate-900">{student?.full_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Gender:</span>
                  <span className="font-semibold text-slate-900">{student?.gender}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Date of Birth:</span>
                  <span className="font-semibold text-slate-900">{student?.date_of_birth}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Email Address:</span>
                  <span className="font-semibold text-slate-900">{student?.email}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Mobile Phone:</span>
                  <span className="font-semibold text-slate-900">{student?.phone || '+2348091234567'}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">State of Origin / LGA:</span>
                  <span className="font-semibold text-slate-900">{student?.state_of_origin} / {student?.lga}</span>
                </div>
              </div>
            </div>

            {/* Academic Placement */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] text-emerald-800">
                2. Academic Placement
              </h4>
              <div className="p-4 rounded-xl bg-slate-50 space-y-2.5">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Faculty:</span>
                  <span className="font-bold text-slate-900">{student?.faculty_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-semibold text-slate-900">{student?.department_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Programme:</span>
                  <span className="font-semibold text-slate-900">{student?.programme_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Current Level:</span>
                  <span className="font-bold text-emerald-800">{student?.current_level}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Admission Year:</span>
                  <span className="font-semibold text-slate-900">{student?.admission_year}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Academic Standing:</span>
                  <span className="font-bold text-emerald-700">First Class Honours (CGPA: {student?.cumulative_gpa?.toFixed(2)})</span>
                </div>
              </div>
            </div>

            {/* Next of Kin / Guardian Information */}
            <div className="space-y-3 md:col-span-2">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] text-emerald-800">
                3. Guardian / Next of Kin Information
              </h4>
              <div className="p-4 rounded-xl bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="text-slate-500 block mb-0.5">Guardian Full Name:</span>
                  <span className="font-bold text-slate-900">{student?.guardian_name || 'Alhaji Musa Al-Hassan'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Guardian Telephone:</span>
                  <span className="font-semibold text-slate-900">{student?.guardian_phone || '+2348035551234'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">Contact Residential Address:</span>
                  <span className="font-semibold text-slate-900">{student?.guardian_address || 'Plot 14 Bompai Road, Kano State'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 3: ADMISSION DETAILS & LETTER */}
      {/* ========================================== */}
      {activeTab === 'admission' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">University Provisional Admission Record</h3>
              <p className="text-xs text-slate-500">Approved by the Central Admissions Committee & NUC.</p>
            </div>
            <button
              onClick={() => {
                if (student) {
                  generateAdmissionLetter(
                    {
                      id: 'app_1',
                      application_number: student.application_number || 'APP/2026/UTME/10042',
                      full_name: student.full_name,
                      email: student.email,
                      phone: student.phone || '',
                      gender: student.gender,
                      date_of_birth: student.date_of_birth,
                      state_of_origin: student.state_of_origin || 'Kano State',
                      lga: student.lga || 'Nassarawa',
                      admission_category: 'UTME',
                      faculty_id: student.faculty_id,
                      department_id: student.department_id,
                      programme_id: student.programme_id,
                      faculty_name: student.faculty_name,
                      department_name: student.department_name,
                      programme_name: student.programme_name,
                      status: 'Approved',
                      submitted_at: '2026-08-10'
                    },
                    student.matric_number
                  );
                }
              }}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Provisional Admission Letter (PDF)</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
            <div className="text-xs text-emerald-950">
              <p className="font-bold">Admission Fully Verified & Accepted</p>
              <p className="mt-0.5 text-emerald-800">
                Congratulations! You were admitted under the UTME category with an aggregate JAMB score of 312 and verified 5 O'Level distinctions.
              </p>
            </div>
          </div>

          {/* O'Level verified grades */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 mb-2">Verified O'Level Examination Scores (WAEC 2023)</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {[
                { subject: 'Mathematics', grade: 'A1' },
                { subject: 'English Language', grade: 'B2' },
                { subject: 'Physics', grade: 'A1' },
                { subject: 'Chemistry', grade: 'B3' },
                { subject: 'Further Mathematics', grade: 'A1' },
                { subject: 'Computer Studies', grade: 'A1' }
              ].map(item => (
                <div key={item.subject} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center">
                  <p className="text-[11px] text-slate-500 font-medium truncate">{item.subject}</p>
                  <p className="text-lg font-black text-emerald-700 mt-1">{item.grade}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 4: SCHOOL FEES & RECEIPTS */}
      {/* ========================================== */}
      {activeTab === 'fees' && (
        <div className="space-y-6">
          {/* Active Invoice Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Institutional Fee Schedule • 2026/2027 Session
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Invoice No: <span className="font-mono text-emerald-700">{activeInvoice?.invoice_number || 'RRR-2026-9812401'}</span>
                </h3>
              </div>
              <div className="flex items-center gap-3">
                {activeInvoice?.balance > 0 ? (
                  <button
                    onClick={() => setPayModalOpen(true)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md flex items-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Pay Outstanding (₦{Number(activeInvoice.balance).toLocaleString('en-NG')})</span>
                  </button>
                ) : (
                  <span className="px-3.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    Fees Fully Cleared
                  </span>
                )}
              </div>
            </div>

            {/* Fee Breakdown Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="py-2.5 px-3">Item</th>
                    <th className="py-2.5 px-3">Fee Category</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3 text-right">Amount (NGN)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-900">1</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">Undergraduate Tuition & Academic Development</td>
                    <td className="py-2.5 px-3 text-slate-500">Compulsory</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-right text-slate-900">₦75,000.00</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-900">2</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">ICT & Campus Broadband Infrastructure Levy</td>
                    <td className="py-2.5 px-3 text-slate-500">Compulsory</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-right text-slate-900">₦15,000.00</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-900">3</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">Tertiary Health Insurance Scheme (TISHIP)</td>
                    <td className="py-2.5 px-3 text-slate-500">Compulsory</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-right text-slate-900">₦10,000.00</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-900">4</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">Library E-Resources & Academic Journal Database</td>
                    <td className="py-2.5 px-3 text-slate-500">Compulsory</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-right text-slate-900">₦5,000.00</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-slate-900">5</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">NACOSS Departmental Student Association Dues</td>
                    <td className="py-2.5 px-3 text-slate-500">Compulsory</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-right text-slate-900">₦5,000.00</td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-50/80 font-bold border-t">
                  <tr>
                    <td colSpan={3} className="py-2.5 px-3 text-right">TOTAL INVOICE AMOUNT:</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-right text-slate-900">₦110,000.00</td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="py-2.5 px-3 text-right text-emerald-700">AMOUNT PAID:</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-right text-emerald-700">
                      ₦{Number(activeInvoice?.amount_paid || 110000).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Payment History & Receipts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-3">Official Payment Ledger & Receipts</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="py-2.5 px-3">Receipt No</th>
                    <th className="py-2.5 px-3">Payment Ref</th>
                    <th className="py-2.5 px-3">Gateway</th>
                    <th className="py-2.5 px-3">Amount Paid</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map(p => (
                    <tr key={p.id}>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-800">{p.receipt_number}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{p.payment_reference}</td>
                      <td className="py-3 px-3 font-medium text-slate-700">{p.payment_method}</td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">
                        ₦{Number(p.amount).toLocaleString('en-NG')}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">{new Date(p.paid_at).toLocaleDateString()}</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => generatePaymentReceipt(p)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-[11px] inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3 text-emerald-700" />
                          <span>Receipt (PDF)</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 5: COURSE REGISTRATION */}
      {/* ========================================== */}
      {activeTab === 'course-reg' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Online Course Registration</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  2026/2027 • First Semester
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Department of Software Engineering ({student?.current_level}). Min credits: 12 | Max credits: 24.
              </p>
            </div>

            {/* Credit Unit Counter */}
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-xl border text-right ${
                currentSelectedCredits >= 12 && currentSelectedCredits <= 24
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}>
                <p className="text-[10px] font-bold uppercase tracking-wider">Selected Credits</p>
                <p className="text-xl font-mono font-extrabold">{currentSelectedCredits} / 24</p>
              </div>

              <button
                onClick={handleSubmitRegistration}
                disabled={currentSelectedCredits < 12 || currentSelectedCredits > 24}
                className="px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-md transition-colors"
              >
                Submit Registration
              </button>
            </div>
          </div>

          {/* Level Filter Tabs for Courses */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs font-semibold text-slate-700">Curriculum Level View:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {['all', '100L', '200L', '300L', '400L', '500L'].map((lvl) => {
                const isSelected = (courseLevelFilter === lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setCourseLevelFilter(lvl);
                      loadData(lvl === 'all' ? undefined : lvl);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-600 hover:text-emerald-700'
                    }`}
                  >
                    {lvl === 'all' ? `Student Current (${student?.current_level || '100L'})` : lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Courses selection table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="py-2.5 px-3 w-10">Select</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Course Title</th>
                  <th className="py-2.5 px-3">Units</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Lecturer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {availableCourses.map(course => {
                  const isChecked = selectedCourseIds.includes(course.id);
                  return (
                    <tr
                      key={course.id}
                      onClick={() => toggleCourse(course.id)}
                      className={`cursor-pointer hover:bg-slate-50/80 transition-colors ${
                        isChecked ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // handled by row click
                          className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-800">{course.course_code}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{course.course_title}</td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">{course.credit_units} Units</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          course.course_type === 'Compulsory'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}>
                          {course.course_type}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{course.lecturer_name || 'Academic Staff'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 6: REGISTERED CRF SLIP */}
      {/* ========================================== */}
      {activeTab === 'crf' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Course Registration Form (CRF)</h3>
              <p className="text-xs text-slate-500">Official course slip approved by the Departmental Board of Studies.</p>
            </div>
            <button
              onClick={() => {
                if (registration) generateCourseRegistrationSlip(registration, regCourses);
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Course Registration Form (PDF)</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block">Registration Status:</span>
              <span className="font-bold text-emerald-700">APPROVED BY HOD</span>
            </div>
            <div>
              <span className="text-slate-500 block">Total Registered Units:</span>
              <span className="font-mono font-bold text-slate-900">17 Credit Units</span>
            </div>
            <div>
              <span className="text-slate-500 block">Academic Session:</span>
              <span className="font-semibold text-slate-900">2026/2027</span>
            </div>
            <div>
              <span className="text-slate-500 block">Level:</span>
              <span className="font-semibold text-slate-900">300 Level</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="py-2.5 px-3">S/N</th>
                  <th className="py-2.5 px-3">Course Code</th>
                  <th className="py-2.5 px-3">Course Title</th>
                  <th className="py-2.5 px-3">Credit Units</th>
                  <th className="py-2.5 px-3">Course Category</th>
                  <th className="py-2.5 px-3">Assigned Lecturer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {regCourses.map((c, i) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3 font-medium text-slate-500">{i + 1}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-800">{c.course_code}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{c.course_title}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{c.credit_units}</td>
                    <td className="py-2.5 px-3">{c.course_type}</td>
                    <td className="py-2.5 px-3 text-slate-600">{c.lecturer_name || 'Department Staff'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 7: SEMESTER RESULTS & TRANSCRIPT */}
      {/* ========================================== */}
      {activeTab === 'results' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Semester Examination Results</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  Senate Approved
                </span>
              </div>
              <p className="text-xs text-slate-500">
                2026/2027 Academic Session • First Semester Results Statement
              </p>
            </div>

            <button
              onClick={() => {
                if (student && resultsData) {
                  generateStatementOfResults(student, resultsData.results, resultsData.summary);
                }
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Official Statement of Results (PDF)</span>
            </button>
          </div>

          {/* Results Summary Box */}
          <div className="p-4 rounded-xl bg-linear-to-r from-emerald-900 to-slate-900 text-white grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">Total Registered Units</p>
              <p className="text-xl font-mono font-extrabold mt-0.5">{resultsData?.summary?.totalRegisteredUnits || 17}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">Semester GPA</p>
              <p className="text-xl font-mono font-extrabold mt-0.5">{resultsData?.summary?.semesterGPA?.toFixed(2) || '4.82'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-teal-300 font-bold">Cumulative CGPA</p>
              <p className="text-xl font-mono font-extrabold mt-0.5">{resultsData?.summary?.cumulativeGPA?.toFixed(2) || '4.58'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-indigo-300 font-bold">Academic Standing</p>
              <p className="text-xs font-bold text-emerald-400 mt-1.5">{resultsData?.summary?.academicStanding || 'FIRST CLASS HONOURS'}</p>
            </div>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="py-2.5 px-3">Course Code</th>
                  <th className="py-2.5 px-3">Course Title</th>
                  <th className="py-2.5 px-3 text-center">Units</th>
                  <th className="py-2.5 px-3 text-center">CA (40)</th>
                  <th className="py-2.5 px-3 text-center">Exam (60)</th>
                  <th className="py-2.5 px-3 text-center">Total (100)</th>
                  <th className="py-2.5 px-3 text-center">Grade</th>
                  <th className="py-2.5 px-3 text-center">GP</th>
                  <th className="py-2.5 px-3 text-center">WGP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resultsData?.results.map(r => (
                  <tr key={r.id}>
                    <td className="py-3 px-3 font-mono font-bold text-emerald-800">{r.course_code}</td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{r.course_title}</td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-700">{r.credit_units}</td>
                    <td className="py-3 px-3 text-center font-mono text-slate-600">{r.ca_score?.toFixed(1)}</td>
                    <td className="py-3 px-3 text-center font-mono text-slate-600">{r.exam_score?.toFixed(1)}</td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-900">{r.total_score?.toFixed(1)}</td>
                    <td className="py-3 px-3 text-center font-bold">
                      <span className={`px-2 py-0.5 rounded ${
                        r.grade_letter === 'A' ? 'bg-emerald-100 text-emerald-800' :
                        r.grade_letter === 'B' ? 'bg-blue-100 text-blue-800' :
                        r.grade_letter === 'C' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {r.grade_letter}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-700">{r.grade_point?.toFixed(1)}</td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-emerald-800">{r.weighted_point?.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 8: COURSE MATERIALS (LMS) */}
      {/* ========================================== */}
      {activeTab === 'materials' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-base font-bold text-slate-900">Lecture Materials & Syllabus Repository</h3>
            <p className="text-xs text-slate-500">Download lecture slides, laboratory manuals, and reading materials.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courseMaterials.map(mat => (
              <div key={mat.id} className="p-4 rounded-xl border border-slate-200 hover:border-emerald-500 transition-colors bg-slate-50/50 flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 truncate">{mat.title}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{mat.description}</p>
                  <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                    <span>{mat.file_name}</span>
                    <span>•</span>
                    <span>{Math.round((mat.file_size_kb || 2048) / 1024 * 10) / 10} MB</span>
                  </div>
                </div>
                <button
                  onClick={() => alert(`Downloading material: ${mat.file_name}`)}
                  className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  title="Download File"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Paystack Payment Modal */}
      {activeInvoice && student && (
        <PaystackModal
          isOpen={payModalOpen}
          onClose={() => setPayModalOpen(false)}
          invoice={activeInvoice}
          student={{
            id: student.id,
            full_name: student.full_name,
            email: student.email,
            matric_number: student.matric_number,
          }}
          onPaymentSuccess={() => {
            loadData();
          }}
        />
      )}
    </div>
  );
};
