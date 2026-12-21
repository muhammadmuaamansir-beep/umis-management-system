import React from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Building,
  GraduationCap,
  BookOpen,
  CreditCard,
  Award,
  Calendar,
  BarChart3,
  Settings,
  FileText,
  FileCheck,
  FolderOpen,
  ClipboardList,
  Layers,
  ShieldCheck,
  SendHorizontal
} from 'lucide-react';
import { UserRole } from '../../types/index.ts';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  userRole?: UserRole;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
  badge?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, userRole = 'SUPER_ADMIN' }) => {
  const navItems: NavItem[] = [
    // 1. Dashboards
    {
      id: 'dashboard',
      label: 'Dashboard Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN', 'ADMISSION_OFFICER', 'BURSARY_OFFICER', 'LECTURER', 'STUDENT', 'HOD', 'DEAN'],
    },

    // 2. Student Portal Navigation
    {
      id: 'profile',
      label: 'My Biodata & Profile',
      icon: <UserCheck className="w-4 h-4" />,
      roles: ['STUDENT'],
    },
    {
      id: 'student-admission',
      label: 'Admission Details & Letter',
      icon: <FileText className="w-4 h-4" />,
      roles: ['STUDENT'],
      badge: 'Letter',
    },
    {
      id: 'fees',
      label: 'School Fees & Payment',
      icon: <CreditCard className="w-4 h-4" />,
      roles: ['STUDENT'],
      badge: 'Pay',
    },
    {
      id: 'course-reg',
      label: 'Course Registration',
      icon: <BookOpen className="w-4 h-4" />,
      roles: ['STUDENT'],
      badge: 'Active',
    },
    {
      id: 'registered-courses',
      label: 'Registered Courses (CRF)',
      icon: <FileCheck className="w-4 h-4" />,
      roles: ['STUDENT'],
    },
    {
      id: 'course-materials',
      label: 'Course Materials & LMS',
      icon: <FolderOpen className="w-4 h-4" />,
      roles: ['STUDENT'],
    },
    {
      id: 'results',
      label: 'Examination Results',
      icon: <Award className="w-4 h-4" />,
      roles: ['STUDENT'],
    },
    {
      id: 'transcript',
      label: 'Academic Transcript',
      icon: <GraduationCap className="w-4 h-4" />,
      roles: ['STUDENT'],
    },

    // 3. Lecturer Portal Navigation
    {
      id: 'lecturer-courses',
      label: 'Assigned Courses',
      icon: <BookOpen className="w-4 h-4" />,
      roles: ['LECTURER'],
    },
    {
      id: 'upload-scores',
      label: 'Upload Student Scores',
      icon: <Award className="w-4 h-4" />,
      roles: ['LECTURER'],
      badge: 'CA & Exam',
    },
    {
      id: 'lecturer-materials',
      label: 'Upload Course Materials',
      icon: <FolderOpen className="w-4 h-4" />,
      roles: ['LECTURER'],
    },

    // 4. HOD Navigation
    {
      id: 'hod-courses',
      label: 'Departmental Courses',
      icon: <BookOpen className="w-4 h-4" />,
      roles: ['HOD'],
    },
    {
      id: 'hod-approvals',
      label: 'Approve Registrations',
      icon: <ClipboardList className="w-4 h-4" />,
      roles: ['HOD'],
    },
    {
      id: 'hod-results',
      label: 'Review Exam Results',
      icon: <Award className="w-4 h-4" />,
      roles: ['HOD'],
      badge: 'Review',
    },

    // 5. Dean Navigation
    {
      id: 'dean-faculty',
      label: 'Faculty Departments',
      icon: <Building className="w-4 h-4" />,
      roles: ['DEAN'],
    },
    {
      id: 'dean-performance',
      label: 'Faculty Academic Stats',
      icon: <BarChart3 className="w-4 h-4" />,
      roles: ['DEAN'],
    },

    // 6. Admission Officer Navigation
    {
      id: 'admissions-review',
      label: 'Application Screening',
      icon: <FileText className="w-4 h-4" />,
      roles: ['ADMISSION_OFFICER'],
      badge: 'Review',
    },
    {
      id: 'admitted-students',
      label: 'Admitted Candidates',
      icon: <UserCheck className="w-4 h-4" />,
      roles: ['ADMISSION_OFFICER'],
    },

    // 7. Bursary Officer Navigation
    {
      id: 'bursary-fees',
      label: 'Fee Structure Schedule',
      icon: <CreditCard className="w-4 h-4" />,
      roles: ['BURSARY_OFFICER'],
    },
    {
      id: 'bursary-transactions',
      label: 'Payment Ledger & Verification',
      icon: <FileCheck className="w-4 h-4" />,
      roles: ['BURSARY_OFFICER'],
    },
    {
      id: 'bursary-reports',
      label: 'Revenue & Debtors',
      icon: <BarChart3 className="w-4 h-4" />,
      roles: ['BURSARY_OFFICER'],
    },

    // 8. Super Admin & Admin Institutional Management
    {
      id: 'admin-students',
      label: 'Student Records & IDs',
      icon: <Users className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-staff',
      label: 'Staff Management & IDs',
      icon: <UserCheck className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-faculties-depts',
      label: 'Faculties & 50+ Depts',
      icon: <Building className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
      badge: '50+ Depts',
    },
    {
      id: 'admin-admissions',
      label: 'Admission Applications',
      icon: <FileText className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-courses',
      label: 'Course Catalog & Units',
      icon: <BookOpen className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-fees',
      label: 'School Fees Management',
      icon: <CreditCard className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-results',
      label: 'Result Approval & Senate',
      icon: <Award className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-sessions',
      label: 'Academic Sessions',
      icon: <Calendar className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-reports',
      label: 'Institutional Reports',
      icon: <BarChart3 className="w-4 h-4" />,
      roles: ['SUPER_ADMIN', 'ADMIN'],
    },
    {
      id: 'admin-audit',
      label: 'Audit Logs & Security',
      icon: <ShieldCheck className="w-4 h-4" />,
      roles: ['SUPER_ADMIN'],
    },
  ];

  const visibleItems = navItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 min-h-[calc(100vh-61px)]">
      {/* Role Pill Banner */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/60">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Current Access Level
        </p>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-bold text-white tracking-wide">
            {userRole.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-emerald-700 text-white shadow-xs font-semibold'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={isActive ? 'text-amber-300' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                    isActive
                      ? 'bg-emerald-800 text-emerald-200'
                      : 'bg-slate-800 text-amber-400 border border-slate-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Public Applicant Portal Entry button */}
        <div className="pt-4 mt-4 border-t border-slate-800">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Public Admission Link
          </p>
          <button
            onClick={() => onNavigate('public-apply')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors border ${
              currentView === 'public-apply'
                ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                : 'border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <SendHorizontal className="w-4 h-4 text-amber-400" />
            <span>Candidate Application Portal</span>
          </button>
        </div>
      </nav>

      {/* University Accreditation Footer */}
      <div className="p-3.5 border-t border-slate-800/80 bg-slate-950/80 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5 text-emerald-400 font-semibold mb-0.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>NUC Accredited Portal</span>
        </div>
        <p className="text-[10px] text-slate-500">
          National Universities Commission & JAMB Central Admission Processing System (CAPS) Integrated
        </p>
      </div>
    </aside>
  );
};
