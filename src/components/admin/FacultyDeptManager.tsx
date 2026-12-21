import React, { useState, useEffect } from 'react';
import {
  Building2,
  Building,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Users,
  BookOpen,
  Filter,
  Trash2,
  Edit2
} from 'lucide-react';
import { Faculty, Department } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const FacultyDeptManager: React.FC = () => {
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddFacultyModal, setShowAddFacultyModal] = useState(false);
  const [showAddDeptModal, setShowAddDeptModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Faculty Form
  const [newFacCode, setNewFacCode] = useState('');
  const [newFacName, setNewFacName] = useState('');
  const [newFacDean, setNewFacDean] = useState('');
  const [newFacDesc, setNewFacDesc] = useState('');

  // New Department Form
  const [newDeptCode, setNewDeptCode] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptFaculty, setNewDeptFaculty] = useState('');
  const [newDeptHod, setNewDeptHod] = useState('');
  const [newDeptEmail, setNewDeptEmail] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [facRes, deptRes] = await Promise.all([
        api.getFaculties(),
        api.getDepartments(),
      ]);
      setFaculties(facRes);
      setDepartments(deptRes);
      if (facRes.length > 0 && !newDeptFaculty) {
        setNewDeptFaculty(facRes[0].id);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFacCode || !newFacName) return;
    try {
      await api.createFaculty({
        code: newFacCode,
        name: newFacName,
        dean_name: newFacDean,
        description: newFacDesc,
      });
      setShowAddFacultyModal(false);
      setNewFacCode('');
      setNewFacName('');
      setNewFacDean('');
      setNewFacDesc('');
      setAlert({ type: 'success', text: `Faculty ${newFacName} created successfully.` });
      loadData();
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptCode || !newDeptName || !newDeptFaculty) return;
    try {
      await api.createDepartment({
        faculty_id: newDeptFaculty,
        code: newDeptCode,
        name: newDeptName,
        hod_name: newDeptHod,
        department_email: newDeptEmail,
      });
      setShowAddDeptModal(false);
      setNewDeptCode('');
      setNewDeptName('');
      setNewDeptHod('');
      setNewDeptEmail('');
      setAlert({ type: 'success', text: `Department ${newDeptName} created successfully.` });
      loadData();
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const filteredDepartments = departments.filter(d => {
    const matchesFaculty = !selectedFacultyId || d.faculty_id === selectedFacultyId;
    const matchesSearch = !searchQuery ||
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.hod_name && d.hod_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesFaculty && matchesSearch;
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

      {/* Header with Quick Add Buttons */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Faculty & Department Information Management</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">
              {faculties.length} Faculties • {departments.length} Departments
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage academic divisions, assign Deans & HODs, and expand institutional capacity without limit.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddFacultyModal(true)}
            className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-emerald-700" />
            <span>Add Faculty</span>
          </button>
          <button
            onClick={() => setShowAddDeptModal(true)}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Department</span>
          </button>
        </div>
      </div>

      {/* Faculties Cards Carousel / Grid */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          University Faculties ({faculties.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {faculties.map(f => {
            const isSelected = selectedFacultyId === f.id;
            return (
              <div
                key={f.id}
                onClick={() => setSelectedFacultyId(isSelected ? '' : f.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-xs ring-1 ring-emerald-600/30'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                    {f.code}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700">
                    {f.department_count || 0} Departments
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{f.name}</h4>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                  Dean: {f.dean_name || 'Academic Dean'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 50+ Departments Directory */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Academic Departments Directory ({filteredDepartments.length} of {departments.length})
            </h3>
            <p className="text-xs text-slate-500">
              {selectedFacultyId ? 'Filtered by chosen faculty' : 'Showing all departments across all university faculties'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {selectedFacultyId && (
              <button
                onClick={() => setSelectedFacultyId('')}
                className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
              >
                Clear Faculty Filter
              </button>
            )}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search department, code, or HOD..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs w-64 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b">
              <tr>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Department Name</th>
                <th className="py-2.5 px-3">Faculty</th>
                <th className="py-2.5 px-3">Head of Dept (HOD)</th>
                <th className="py-2.5 px-3">Official Email</th>
                <th className="py-2.5 px-3 text-center">Programmes</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDepartments.map(dept => (
                <tr key={dept.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-emerald-800">{dept.code}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">{dept.name}</td>
                  <td className="py-2.5 px-3 text-slate-600">{dept.faculty_name}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{dept.hod_name || 'Academic Chair'}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-500">{dept.department_email || `${dept.code.toLowerCase()}@university.edu.ng`}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-slate-700">{dept.programme_count || 1}</td>
                  <td className="py-2.5 px-3 text-center">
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

      {/* Modal: Add Faculty */}
      {showAddFacultyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add New University Faculty</h3>
            <form onSubmit={handleCreateFaculty} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Faculty Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FSOC"
                  value={newFacCode}
                  onChange={(e) => setNewFacCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Faculty Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Faculty of Social Sciences"
                  value={newFacName}
                  onChange={(e) => setNewFacName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Dean's Full Name & Titles</label>
                <input
                  type="text"
                  placeholder="Prof. John Doe, Ph.D"
                  value={newFacDean}
                  onChange={(e) => setNewFacDean(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Faculty Description / Focus</label>
                <textarea
                  rows={2}
                  value={newFacDesc}
                  onChange={(e) => setNewFacDesc(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddFacultyModal(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold"
                >
                  Save Faculty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Department */}
      {showAddDeptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add New Department</h3>
            <form onSubmit={handleCreateDepartment} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parent Faculty</label>
                <select
                  value={newDeptFaculty}
                  onChange={(e) => setNewDeptFaculty(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {faculties.map(f => (
                    <option key={f.id} value={f.id}>{f.name} ({f.code})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dept Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SOC"
                    value={newDeptCode}
                    onChange={(e) => setNewDeptCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    placeholder="soc@university.edu.ng"
                    value={newDeptEmail}
                    onChange={(e) => setNewDeptEmail(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Department Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sociology & Anthropology"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Head of Department (HOD)</label>
                <input
                  type="text"
                  placeholder="Dr. Jane Smith"
                  value={newDeptHod}
                  onChange={(e) => setNewDeptHod(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDeptModal(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold"
                >
                  Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
