import React, { useState, useEffect } from 'react';
import {
  Users,
  Building,
  BookOpen,
  CreditCard,
  GraduationCap,
  Award,
  Calendar,
  AlertCircle,
  TrendingUp,
  FileText,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  ArrowUpRight,
  Sparkles,
  Megaphone
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import { User } from '../../types/index.ts';

interface AdminDashboardProps {
  currentUser: User;
  onNavigate: (view: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser, onNavigate }) => {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [newAnnouncement, setNewAnnouncement] = useState('');
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementSuccess, setAnnouncementSuccess] = useState(false);

  const loadMetrics = async () => {
    try {
      const data = await api.getDashboardMetrics();
      setMetrics(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle || !newAnnouncement) return;
    try {
      await api.createAnnouncement({
        title: announcementTitle,
        content: newAnnouncement,
        target_audience: 'All',
        priority: 'urgent',
      });
      setAnnouncementTitle('');
      setNewAnnouncement('');
      setAnnouncementSuccess(true);
      setTimeout(() => setAnnouncementSuccess(false), 4000);
      loadMetrics();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs text-slate-500">Loading University Institutional Intelligence...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-linear-to-r from-emerald-950 via-emerald-900 to-slate-900 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Central Administration Terminal • {currentUser.role.replace('_', ' ')}</span>
          </div>
          <h1 className="text-xl font-bold font-serif">
            Welcome, {currentUser.full_name}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Federal University of Technology & Applied Sciences • 2026/2027 Active Session
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('admin-students')}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors shadow-xs"
          >
            Manage Students
          </button>
          <button
            onClick={() => onNavigate('admin-faculties-depts')}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors border border-white/10"
          >
            Faculties & 50+ Depts
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => onNavigate('admin-students')}
          className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Total Students</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black font-mono text-slate-900">{metrics?.totalStudents || 1}</p>
          <span className="text-[10px] text-emerald-700 font-medium">Undergraduate & PG</span>
        </div>

        <div
          onClick={() => onNavigate('admin-staff')}
          className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Total Staff</span>
            <Building className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-xl font-black font-mono text-slate-900">{metrics?.totalStaff || 5}</p>
          <span className="text-[10px] text-indigo-700 font-medium">{metrics?.totalLecturers || 3} Academic Staff</span>
        </div>

        <div
          onClick={() => onNavigate('admin-faculties-depts')}
          className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Faculties</span>
            <GraduationCap className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl font-black font-mono text-slate-900">{metrics?.totalFaculties || 11}</p>
          <span className="text-[10px] text-purple-700 font-medium">11 Schools</span>
        </div>

        <div
          onClick={() => onNavigate('admin-faculties-depts')}
          className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Departments</span>
            <BookOpen className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-xl font-black font-mono text-slate-900">{metrics?.totalDepartments || 50}</p>
          <span className="text-[10px] text-teal-700 font-medium">50+ Initial Depts</span>
        </div>

        <div
          onClick={() => onNavigate('admin-admissions')}
          className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Applications</span>
            <FileText className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-black font-mono text-slate-900">{metrics?.totalApplications || 3}</p>
          <span className="text-[10px] text-amber-700 font-medium">{metrics?.admittedApplications || 1} Admitted</span>
        </div>

        <div
          onClick={() => onNavigate('admin-fees')}
          className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold">Total Revenue</span>
            <CreditCard className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-lg font-black font-mono text-emerald-800">
            ₦{Math.round((metrics?.totalPayments || 110000) / 1000)}k
          </p>
          <span className="text-[10px] text-slate-500 font-medium">Verified Collections</span>
        </div>
      </div>

      {/* Announcements & Audit Log Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* University Broadcast System */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900">Broadcast Campus Announcement</h3>
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-semibold">All Portals</span>
          </div>

          {announcementSuccess && (
            <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Announcement published across all university student and staff portals.</span>
            </div>
          )}

          <form onSubmit={handlePostAnnouncement} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Announcement Headline</label>
              <input
                type="text"
                required
                placeholder="e.g. Closing Date for 2026/2027 Course Registration"
                value={announcementTitle}
                onChange={(e) => setAnnouncementTitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Detailed Circular Content</label>
              <textarea
                rows={3}
                required
                placeholder="Type circular details or senate directive here..."
                value={newAnnouncement}
                onChange={(e) => setNewAnnouncement(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs"
            >
              Publish Circular
            </button>
          </form>

          {/* Recent Broadcasts */}
          <div className="space-y-2 pt-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Recent Active Circulars</span>
            {metrics?.announcements?.slice(0, 3).map((ann: any) => (
              <div key={ann.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900">{ann.title}</span>
                  <span className="text-[10px] text-slate-400">{new Date(ann.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">{ann.content}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time Security & Institutional Audit Logs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Security & Operational Audit Trail</h3>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Real-time SQLite Ledger</span>
          </div>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {metrics?.recentLogs?.map((log: any) => (
              <div key={log.id} className="p-3 rounded-xl border border-slate-200 text-xs bg-slate-50/50 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-800">
                    {log.action}
                  </span>
                  <span className="text-[10px] text-slate-400">{new Date(log.created_at).toLocaleTimeString()}</span>
                </div>
                <p className="text-[11px] text-slate-700 font-medium">{log.details}</p>
                <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400 font-mono">
                  <span>Entity: {log.entity_type}</span>
                  <span>IP: {log.ip_address}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
