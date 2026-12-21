import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  Award,
  BookOpen,
  BarChart3,
  GraduationCap,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { Faculty, Department } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const DeanDashboard: React.FC = () => {
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getFaculties(),
      api.getDepartments({ faculty_id: 'fac_cit' }),
    ]).then(([facs, depts]) => {
      const fcit = facs.find(f => f.code === 'FCIT') || facs[0];
      setFaculty(fcit);
      setDepartments(depts);
      setLoading(false);
    }).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      {/* Dean Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{faculty?.name || 'Faculty of Computing & Information Technology'}</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
                  {faculty?.code || 'FCIT'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Dean of Faculty: {faculty?.dean_name || 'Prof. Adeyemi Adeleke, Ph.D, FNCS'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
            Faculty Performance: Exceptional
          </span>
        </div>

        {/* Faculty Statistics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block mb-1">Departments</span>
            <span className="text-2xl font-black font-mono text-slate-900">{departments.length}</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block mb-1">Total Enrolled Students</span>
            <span className="text-2xl font-black font-mono text-emerald-800">1,240</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block mb-1">Academic Staff</span>
            <span className="text-2xl font-black font-mono text-indigo-700">48</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block mb-1">Graduating First Class</span>
            <span className="text-2xl font-black font-mono text-amber-600">34</span>
          </div>
        </div>
      </div>

      {/* Departments Roster under Faculty */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">Faculty Departmental Roster & Leadership</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {departments.map(dept => (
            <div key={dept.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold font-mono text-emerald-800">{dept.code}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Active
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">{dept.name}</h4>
              <p className="text-xs text-slate-600 mt-1">HOD: {dept.hod_name || 'Department Chair'}</p>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                <span>Email: {dept.department_email}</span>
                <span className="font-semibold text-slate-700">Undergraduate & PG</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
