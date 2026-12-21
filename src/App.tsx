import React, { useState, useEffect } from 'react';
import { User, UserRole } from './types/index.ts';
import { api, getStoredUser, setSession, clearSession } from './lib/api.ts';
import { Header } from './components/common/Header.tsx';
import { Sidebar } from './components/common/Sidebar.tsx';
import { AdminDashboard } from './components/dashboard/AdminDashboard.tsx';
import { StudentDashboard } from './components/students/StudentDashboard.tsx';
import { AdmissionPortal } from './components/admissions/AdmissionPortal.tsx';
import { LecturerDashboard } from './components/lecturer/LecturerDashboard.tsx';
import { HODDashboard } from './components/academics/HODDashboard.tsx';
import { DeanDashboard } from './components/academics/DeanDashboard.tsx';
import { BursaryDashboard } from './components/bursary/BursaryDashboard.tsx';
import { FacultyDeptManager } from './components/admin/FacultyDeptManager.tsx';
import { StudentManager } from './components/admin/StudentManager.tsx';
import { StaffManager } from './components/admin/StaffManager.tsx';
import { CourseManager } from './components/admin/CourseManager.tsx';
import { SessionManager } from './components/admin/SessionManager.tsx';
import { ReportsManager } from './components/reports/ReportsManager.tsx';
import { SettingsAuditManager } from './components/admin/SettingsAuditManager.tsx';
import { BiometricModal } from './components/common/BiometricModal.tsx';
import { UniqueIdModal } from './components/common/UniqueIdModal.tsx';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [loading, setLoading] = useState<boolean>(true);
  const [announcementsCount, setAnnouncementsCount] = useState<number>(3);
  const [biometricModalOpen, setBiometricModalOpen] = useState<boolean>(false);
  const [uniqueIdModalOpen, setUniqueIdModalOpen] = useState<boolean>(false);

  // Initialize with Super Admin or Student by default
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const stored = getStoredUser();
        if (stored) {
          setCurrentUser(stored);
        } else {
          // Default to Super Admin for immediate exploration of full platform
          const res = await api.switchRole('SUPER_ADMIN');
          setSession(res.token, res.user);
          setCurrentUser(res.user);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const handleSwitchRole = async (role: UserRole) => {
    setLoading(true);
    try {
      const res = await api.switchRole(role);
      setSession(res.token, res.user);
      setCurrentUser(res.user);
      setCurrentView('dashboard');
    } catch (err) {
      console.error('Failed to switch role:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    clearSession();
    // Revert to demo student role
    handleSwitchRole('STUDENT');
  };

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading && !currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold font-serif tracking-wide text-amber-300">
          MUHAMMAD SOLUTION UNIVERSITY OF SCIENCE & TECHNOLOGY
        </h2>
        <p className="text-xs text-slate-400 mt-1">Initializing University Management Information System (UMIS)...</p>
      </div>
    );
  }

  // Render view based on role and selected navigation
  const renderMainView = () => {
    // Public admission application portal
    if (currentView === 'public-apply') {
      return <AdmissionPortal isPublicMode={true} />;
    }

    // Role-specific view routing
    switch (currentUser?.role) {
      // 1. STUDENT VIEWS
      case 'STUDENT':
        if (currentView === 'profile') return <StudentDashboard currentUser={currentUser} initialTab="profile" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        if (currentView === 'student-admission') return <StudentDashboard currentUser={currentUser} initialTab="admission" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        if (currentView === 'fees') return <StudentDashboard currentUser={currentUser} initialTab="fees" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        if (currentView === 'course-reg') return <StudentDashboard currentUser={currentUser} initialTab="course-reg" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        if (currentView === 'registered-courses') return <StudentDashboard currentUser={currentUser} initialTab="crf" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        if (currentView === 'course-materials') return <StudentDashboard currentUser={currentUser} initialTab="materials" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        if (currentView === 'results') return <StudentDashboard currentUser={currentUser} initialTab="results" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        if (currentView === 'transcript') return <StudentDashboard currentUser={currentUser} initialTab="results" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;
        return <StudentDashboard currentUser={currentUser} initialTab="overview" onOpenBiometric={() => setBiometricModalOpen(true)} onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)} />;

      // 2. LECTURER VIEWS
      case 'LECTURER':
        if (currentView === 'upload-scores') return <LecturerDashboard initialTab="scores" />;
        if (currentView === 'lecturer-materials') return <LecturerDashboard initialTab="materials" />;
        return <LecturerDashboard initialTab="courses" />;

      // 3. HOD VIEWS
      case 'HOD':
        return <HODDashboard />;

      // 4. DEAN VIEWS
      case 'DEAN':
        return <DeanDashboard />;

      // 5. ADMISSION OFFICER VIEWS
      case 'ADMISSION_OFFICER':
        return <AdmissionPortal isPublicMode={false} />;

      // 6. BURSARY OFFICER VIEWS
      case 'BURSARY_OFFICER':
        return <BursaryDashboard />;

      // 7. SUPER ADMIN & ADMIN VIEWS
      case 'SUPER_ADMIN':
      case 'ADMIN':
      default:
        if (currentView === 'admin-students') return <StudentManager />;
        if (currentView === 'admin-staff') return <StaffManager />;
        if (currentView === 'admin-faculties-depts') return <FacultyDeptManager />;
        if (currentView === 'admin-admissions') return <AdmissionPortal isPublicMode={false} />;
        if (currentView === 'admin-courses') return <CourseManager />;
        if (currentView === 'admin-fees') return <BursaryDashboard />;
        if (currentView === 'admin-results') return <LecturerDashboard initialTab="scores" />;
        if (currentView === 'admin-sessions') return <SessionManager />;
        if (currentView === 'admin-reports') return <ReportsManager />;
        if (currentView === 'admin-audit') return <SettingsAuditManager />;
        return <AdminDashboard currentUser={currentUser!} onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top University Header */}
      <Header
        user={currentUser}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
        onNavigate={handleNavigate}
        announcementsCount={announcementsCount}
        onOpenBiometric={() => setBiometricModalOpen(true)}
        onOpenUniqueIdModal={() => setUniqueIdModalOpen(true)}
      />

      <div className="flex-1 flex">
        {/* Left Sidebar Navigation */}
        <Sidebar
          currentView={currentView}
          onNavigate={handleNavigate}
          userRole={currentUser?.role}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {renderMainView()}
        </main>
      </div>

      {/* Portal Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>
          © 2026 Muhammad Solution University of Science & Technology (MSU). University Management Information System.
        </p>
        <p className="font-mono text-[11px] text-slate-400">
          System Release v4.8 • PostgreSQL/SQLite Relational Engine • NUC Certified
        </p>
      </footer>

      {/* Biometric FIDO2/WebAuthn Modal */}
      <BiometricModal
        isOpen={biometricModalOpen}
        onClose={() => setBiometricModalOpen(false)}
        currentUser={currentUser}
        onLoginSuccess={(authedUser) => {
          setCurrentUser(authedUser);
          setCurrentView('dashboard');
        }}
      />

      {/* Collision-Free Unique ID Generator & Registry Engine Modal */}
      <UniqueIdModal
        isOpen={uniqueIdModalOpen}
        onClose={() => setUniqueIdModalOpen(false)}
      />
    </div>
  );
}
