import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Mail,
  Phone
} from 'lucide-react';
import { Staff, Faculty, Department } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const StaffManager: React.FC = () => {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Staff Form
  const [newStaff, setNewStaff] = useState({
    full_name: '',
    email: '',
    phone: '',
    faculty_id: '',
    department_id: '',
    position: 'Lecturer II',
    qualification: 'M.Sc, B.Sc',
    category: 'Academic',
    role_name: 'LECTURER',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [stfRes, facRes, deptRes] = await Promise.all([
        api.getStaff(),
        api.getFaculties(),
        api.getDepartments(),
      ]);
      setStaffList(stfRes);
      setFaculties(facRes);
      setDepartments(deptRes);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createStaff(newStaff);
      setShowAddModal(false);
      setAlert({
        type: 'success',
        text: `Staff member enrolled! Automated Staff ID: ${res.staff_id_number}`
      });
      loadData();
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const filteredStaff = staffList.filter(s => {
    const matchesSearch = !searchQuery ||
      s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.staff_id_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = !categoryFilter || s.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {alert && (
        <div className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
          alert.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {alert.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
            <span>{alert.text}</span>
          </div>
          <button onClick={() => setAlert(null)} className="font-bold">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">University Staff Registry & Staff ID System</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
              {staffList.length} Registered Staff
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated Staff Identification Format: UNIV/STAFF/{'{CATEGORY}'}/{'{YEAR}'}/{'{SEQUENTIAL}'}
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Appoint New Staff</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Staff ID (UNIV/STAFF/...), Name, or Email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
        >
          <option value="">All Staff Categories</option>
          <option value="Academic">Academic (Professors, Lecturers)</option>
          <option value="Administration">Administration & Management</option>
          <option value="Bursary">Bursary & Treasury</option>
          <option value="Registry">Registry & Admissions</option>
          <option value="ICT">ICT & Systems</option>
        </select>
      </div>

      {/* Staff Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b">
              <tr>
                <th className="py-2.5 px-3">Staff ID Number</th>
                <th className="py-2.5 px-3">Full Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Position</th>
                <th className="py-2.5 px-3">Faculty / Department</th>
                <th className="py-2.5 px-3">Qualification</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStaff.map(stf => (
                <tr key={stf.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-emerald-800">{stf.staff_id_number}</td>
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    <p>{stf.full_name}</p>
                    <p className="text-[10px] text-slate-500 font-normal">{stf.email}</p>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                      {stf.category}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-800">{stf.position}</td>
                  <td className="py-3 px-3 text-slate-600">
                    {stf.department_name || stf.faculty_name || 'Central Administration'}
                  </td>
                  <td className="py-3 px-3 text-slate-500">{stf.qualification || 'N/A'}</td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Appoint Staff */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Appoint Staff & Generate Official Staff ID</h3>
            <form onSubmit={handleCreateStaff} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name & Titles</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Opeyemi Falola FWACS"
                  value={newStaff.full_name}
                  onChange={(e) => setNewStaff({ ...newStaff, full_name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    required
                    placeholder="o.falola@university.edu.ng"
                    value={newStaff.email}
                    onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newStaff.category}
                    onChange={(e) => setNewStaff({ ...newStaff, category: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="Academic">Academic Staff</option>
                    <option value="Administration">Administration</option>
                    <option value="Bursary">Bursary Officer</option>
                    <option value="Registry">Registry / Admission</option>
                    <option value="ICT">ICT Personnel</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Position / Rank</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Lecturer / Professor"
                    value={newStaff.position}
                    onChange={(e) => setNewStaff({ ...newStaff, position: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Portal Access Role</label>
                  <select
                    value={newStaff.role_name}
                    onChange={(e) => setNewStaff({ ...newStaff, role_name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="LECTURER">Course Lecturer</option>
                    <option value="HOD">Head of Department (HOD)</option>
                    <option value="DEAN">Faculty Dean</option>
                    <option value="BURSARY_OFFICER">Bursary Officer</option>
                    <option value="ADMISSION_OFFICER">Admission Officer</option>
                    <option value="ADMIN">Institutional Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Academic Qualifications</label>
                <input
                  type="text"
                  placeholder="e.g. Ph.D (London), M.Sc, FNSE"
                  value={newStaff.qualification}
                  onChange={(e) => setNewStaff({ ...newStaff, qualification: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold"
                >
                  Appoint Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
