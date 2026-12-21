import React, { useState } from 'react';
import {
  GraduationCap,
  Bell,
  User as UserIcon,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Building2,
  Calendar,
  Sparkles,
  CheckCircle2,
  Fingerprint,
  Hash
} from 'lucide-react';
import { User, UserRole } from '../../types/index.ts';

interface HeaderProps {
  user: User | null;
  onSwitchRole: (role: UserRole) => void;
  onLogout: () => void;
  onNavigate: (view: string) => void;
  announcementsCount: number;
  onOpenBiometric?: () => void;
  onOpenUniqueIdModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onSwitchRole,
  onLogout,
  onNavigate,
  announcementsCount,
  onOpenBiometric,
  onOpenUniqueIdModal,
}) => {
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const roles: { role: UserRole; label: string; desc: string; badgeColor: string }[] = [
    { role: 'SUPER_ADMIN', label: 'Super Admin', desc: 'Muhammad System Architect (Full Institutional Control)', badgeColor: 'bg-rose-100 text-rose-800 border-rose-200' },
    { role: 'ADMIN', label: 'Administrator', desc: 'Mrs. Folake Adebayo (Records & Management)', badgeColor: 'bg-purple-100 text-purple-800 border-purple-200' },
    { role: 'ADMISSION_OFFICER', label: 'Admission Officer', desc: 'Mallam Bello Garba (Review & Screening)', badgeColor: 'bg-blue-100 text-blue-800 border-blue-200' },
    { role: 'BURSARY_OFFICER', label: 'Bursary Officer', desc: 'Chief Kenneth Okorie FCA (Treasury & Fees)', badgeColor: 'bg-amber-100 text-amber-800 border-amber-200' },
    { role: 'DEAN', label: 'Faculty Dean', desc: 'Prof. Adeyemi Adeleke (FCIT Dean)', badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
    { role: 'HOD', label: 'Head of Dept (HOD)', desc: 'Dr. Aminu Danjuma (Software Eng HOD)', badgeColor: 'bg-teal-100 text-teal-800 border-teal-200' },
    { role: 'LECTURER', label: 'Course Lecturer', desc: 'Dr. Victor Idowu (Score Upload & Materials)', badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
    { role: 'STUDENT', label: 'Student (100L-500L)', desc: 'Ibrahim Musa Al-Hassan (MSU/SE/2026/000001)', badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  ];

  const currentRoleInfo = roles.find(r => r.role === user?.role) || roles[0];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      {/* Top Gold & Green Accent Stripe */}
      <div className="h-1.5 w-full bg-linear-to-r from-emerald-800 via-emerald-600 to-amber-500" />

      <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between">
        {/* Left: University Branding */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-800 flex items-center justify-center text-amber-400 font-bold shadow-sm ring-2 ring-amber-400/30">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 font-serif">
                MUHAMMAD SOLUTION <span className="text-emerald-700">UMIS</span>
              </span>
              <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Official University Portal
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Muhammad Solution University of Science & Technology • 2026/2027 Session
            </p>
          </div>
        </div>

        {/* Center: Session / Academic Status Pill */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-600">
          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
          <span>Active Session: <strong className="text-slate-800">2026/2027</strong></span>
          <span className="text-slate-300">•</span>
          <span>Semester: <strong className="text-slate-800">First Semester</strong></span>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-1" />
        </div>

        {/* Right: Quick Tools, Role Switcher & User Profile */}
        <div className="flex items-center gap-2.5">
          {/* Biometric Scan Quick Access Button */}
          {onOpenBiometric && (
            <button
              onClick={onOpenBiometric}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-800 text-xs font-semibold transition-all shadow-xs"
              title="Biometric Fingerprint / Face ID Authentication"
            >
              <Fingerprint className="w-4 h-4 text-emerald-600 animate-pulse" />
              <span>Biometric</span>
            </button>
          )}

          {/* Unique ID Generator Launcher */}
          {onOpenUniqueIdModal && (
            <button
              onClick={onOpenUniqueIdModal}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900 text-xs font-semibold transition-all shadow-xs"
              title="Generate Collision-Free Unique University IDs"
            >
              <Hash className="w-3.5 h-3.5 text-amber-600" />
              <span>ID Generator</span>
            </button>
          )}

          {/* Quick Demo Role Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all shadow-xs hover:border-emerald-600 bg-white"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-slate-500 hidden sm:inline">Role:</span>
              <span className={`px-2 py-0.5 rounded font-semibold border ${currentRoleInfo.badgeColor}`}>
                {currentRoleInfo.label}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {roleDropdownOpen && (
              <div
                className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2"
                onClick={() => setRoleDropdownOpen(false)}
              >
                <div className="px-3 py-2 border-b border-slate-100 bg-slate-50/50">
                  <div className="text-xs font-semibold text-slate-800 flex items-center justify-between">
                    <span>Switch Role (Live Simulation)</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">8 Roles Available</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Click any role below to test its dedicated university dashboard and permissions.
                  </p>
                </div>

                <div className="max-h-80 overflow-y-auto py-1">
                  {roles.map((r) => {
                    const isCurrent = user?.role === r.role;
                    return (
                      <button
                        key={r.role}
                        onClick={() => onSwitchRole(r.role)}
                        className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                          isCurrent ? 'bg-emerald-50/60' : ''
                        }`}
                      >
                        <div className="mt-0.5">
                          {isCurrent ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-slate-300" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-800">{r.label}</span>
                            <span className={`text-[10px] px-1.5 py-0.2 rounded border ${r.badgeColor}`}>
                              {r.role}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">{r.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Announcements Icon */}
          <button
            onClick={() => onNavigate('announcements')}
            className="relative p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            title="University Announcements"
          >
            <Bell className="w-5 h-5" />
            {announcementsCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </button>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs ring-2 ring-emerald-600/20">
                {user?.full_name ? user.full_name.charAt(0) : 'U'}
              </div>
              <div className="text-left hidden md:block">
                <p className="text-xs font-semibold text-slate-800 leading-tight truncate max-w-[130px]">
                  {user?.full_name || 'User'}
                </p>
                <p className="text-[10px] text-slate-500">
                  {user?.matric_number || user?.staff_id_number || user?.role}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </button>

            {userMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in"
                onClick={() => setUserMenuOpen(false)}
              >
                <div className="px-3.5 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{user?.full_name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  <div className="mt-1 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded inline-block">
                    {user?.matric_number || user?.staff_id_number || user?.role}
                  </div>
                </div>

                <button
                  onClick={() => onNavigate('profile')}
                  className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>My Profile Details</span>
                </button>

                {onOpenBiometric && (
                  <button
                    onClick={onOpenBiometric}
                    className="w-full text-left px-3.5 py-2 text-xs text-emerald-700 hover:bg-emerald-50 flex items-center gap-2"
                  >
                    <Fingerprint className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Biometric Passkey Scan</span>
                  </button>
                )}

                {onOpenUniqueIdModal && (
                  <button
                    onClick={onOpenUniqueIdModal}
                    className="w-full text-left px-3.5 py-2 text-xs text-amber-700 hover:bg-amber-50 flex items-center gap-2"
                  >
                    <Hash className="w-3.5 h-3.5 text-amber-600" />
                    <span>Unique ID Engine</span>
                  </button>
                )}

                {user?.role === 'STUDENT' && (
                  <button
                    onClick={() => onNavigate('fees')}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Pay School Fees</span>
                  </button>
                )}

                <div className="border-t border-slate-100 my-1" />

                <button
                  onClick={onLogout}
                  className="w-full text-left px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
