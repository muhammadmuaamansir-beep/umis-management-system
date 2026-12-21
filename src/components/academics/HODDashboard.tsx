import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  ClipboardList,
  Award,
  CheckCircle2,
  Users,
  Building,
  Check,
  X,
  Printer
} from 'lucide-react';
import { Course, CourseRegistration } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const HODDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'approvals' | 'courses' | 'results'>('approvals');
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [approvedCount, setApprovedCount] = useState(14);
  const [pendingList, setPendingList] = useState([
    { id: 'cr_1', matric_number: 'FUD/SE/2026/000001', student_name: 'Ibrahim Musa Al-Hassan', level: '300L', credits: 17, date: '2026-11-10', status: 'Approved' },
    { id: 'cr_2', matric_number: 'FUD/SE/2026/000002', student_name: 'Fatima Zahra Umar', level: '300L', credits: 18, date: '2026-11-10', status: 'Pending' },
    { id: 'cr_3', matric_number: 'FUD/SE/2026/000003', student_name: 'Emmanuel Chidera Eze', level: '300L', credits: 15, date: '2026-11-09', status: 'Pending' },
    { id: 'cr_4', matric_number: 'FUD/SE/2026/000004', student_name: 'Aisha Mohammed Bello', level: '300L', credits: 21, date: '2026-11-08', status: 'Pending' },
  ]);

  useEffect(() => {
    api.getCourses({ department_id: 'dept_se' }).then(setCourses).catch(console.error);
  }, []);

  const handleApprove = (id: string) => {
    setPendingList(prev => prev.map(item => item.id === id ? { ...item, status: 'Approved' } : item));
    setApprovedCount(c => c + 1);
  };

  return (
    <div className="space-y-6">
      {/* HOD Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Departmental Management (HOD Desk)</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
              Dept of Software Engineering
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Head of Department: Dr. Aminu Danjuma • Oversight of academic programs, course forms & grading.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('approvals')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'approvals' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Course Approvals ({pendingList.filter(p => p.status === 'Pending').length})
          </button>
          <button
            onClick={() => setActiveTab('courses')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'courses' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Departmental Courses
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 font-semibold block mb-1">Approved Course Registrations</span>
          <span className="text-2xl font-black font-mono text-emerald-800">{approvedCount}</span>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 font-semibold block mb-1">Undergraduate Roster</span>
          <span className="text-2xl font-black font-mono text-slate-900">142 Students</span>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <span className="text-xs text-slate-500 font-semibold block mb-1">Department Lecturers</span>
          <span className="text-2xl font-black font-mono text-indigo-700">12 Academic Staff</span>
        </div>
      </div>

      {/* Course Approvals Tab */}
      {activeTab === 'approvals' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="border-b pb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Student Course Registration Approval Queue</h3>
            <span className="text-xs text-slate-500">2026/2027 • First Semester</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="py-2.5 px-3">Matric No</th>
                  <th className="py-2.5 px-3">Student Full Name</th>
                  <th className="py-2.5 px-3">Level</th>
                  <th className="py-2.5 px-3">Registered Units</th>
                  <th className="py-2.5 px-3">Submission Date</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">HOD Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingList.map(item => (
                  <tr key={item.id}>
                    <td className="py-3 px-3 font-mono font-bold text-emerald-800">{item.matric_number}</td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{item.student_name}</td>
                    <td className="py-3 px-3">{item.level}</td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{item.credits} Units</td>
                    <td className="py-3 px-3 text-slate-500">{item.date}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {item.status === 'Pending' ? (
                        <button
                          onClick={() => handleApprove(item.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs inline-flex items-center gap-1 shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      ) : (
                        <span className="text-emerald-700 font-bold text-xs inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Endorsed</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Courses Tab */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Departmental Course Offerings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {courses.map(c => (
              <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-mono font-bold text-emerald-800">{c.course_code}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                    {c.credit_units} Units
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900">{c.course_title}</p>
                <p className="text-[11px] text-slate-500 mt-1">Lecturer: {c.lecturer_name || 'Dr. Aminu Danjuma'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
