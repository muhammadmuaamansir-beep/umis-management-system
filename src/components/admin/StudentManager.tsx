import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Filter,
  Download,
  GraduationCap,
  Eye,
  CreditCard,
  Award,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Student, Faculty, Department, Programme } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const StudentManager: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Student Form
  const [newStudent, setNewStudent] = useState({
    full_name: '',
    gender: 'Male',
    date_of_birth: '2005-01-15',
    email: '',
    phone: '',
    state_of_origin: 'Kano State',
    lga: 'Nassarawa',
    faculty_id: '',
    department_id: '',
    programme_id: '',
    admission_year: 2026,
    current_level: '100L',
    guardian_name: '',
    guardian_phone: '',
    guardian_address: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [stuRes, facRes, deptRes, progRes] = await Promise.all([
        api.getStudents(),
        api.getFaculties(),
        api.getDepartments(),
        api.getProgrammes(),
      ]);
      setStudents(stuRes);
      setFaculties(facRes);
      setDepartments(deptRes);
      setProgrammes(progRes);

      if (facRes.length > 0 && !newStudent.faculty_id) {
        setNewStudent(prev => ({
          ...prev,
          faculty_id: facRes[0].id,
          department_id: deptRes[0]?.id || '',
          programme_id: progRes[0]?.id || ''
        }));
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

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createStudent(newStudent);
      setShowAddModal(false);
      setAlert({
        type: 'success',
        text: `Student ${newStudent.full_name} enrolled! Automated Matriculation Number generated: ${res.matric_number}`
      });
      loadData();
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const filteredStudents = students.filter(s => {
    const matchesSearch = !searchQuery ||
      s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.matric_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = !selectedLevel || s.current_level === selectedLevel;
    const matchesDept = !selectedDept || s.department_id === selectedDept;
    return matchesSearch && matchesLevel && matchesDept;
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
            <h2 className="text-lg font-bold text-slate-900">Student Information & Matriculation Management</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
              {students.length} Enrolled Students
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated Matriculation number generator format: FUD/DEPT/YEAR/SEQUENTIAL (e.g. FUD/SE/2026/000001).
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Enroll New Student</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by Matric Number, Full Name, or Email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
          >
            <option value="">All Academic Levels</option>
            <option value="100L">100 Level</option>
            <option value="200L">200 Level</option>
            <option value="300L">300 Level</option>
            <option value="400L">400 Level</option>
            <option value="500L">500 Level</option>
          </select>

          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 max-w-[200px]"
          >
            <option value="">All Departments</option>
            {departments.slice(0, 15).map(d => (
              <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b">
              <tr>
                <th className="py-2.5 px-3">Matriculation No</th>
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Department & Level</th>
                <th className="py-2.5 px-3">State / LGA</th>
                <th className="py-2.5 px-3 text-center">CGPA</th>
                <th className="py-2.5 px-3 text-center">Fees Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map(student => (
                <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-emerald-800">{student.matric_number}</td>
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    <p>{student.full_name}</p>
                    <p className="text-[10px] text-slate-500 font-normal">{student.email}</p>
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    {student.department_name} ({student.current_level})
                  </td>
                  <td className="py-3 px-3 text-slate-500">{student.state_of_origin} / {student.lga}</td>
                  <td className="py-3 px-3 text-center font-mono font-bold text-slate-900">
                    {student.cumulative_gpa?.toFixed(2) || '0.00'}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      student.fee_clearance ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {student.fee_clearance ? 'Cleared' : 'Unpaid'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => setSelectedStudent(student)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3 text-emerald-700" />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: View Student Full Biodata */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedStudent.full_name}</h3>
                <p className="text-xs font-mono text-emerald-700 font-bold">{selectedStudent.matric_number}</p>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 block mb-0.5">Faculty:</span>
                <span className="font-bold text-slate-800">{selectedStudent.faculty_name}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 block mb-0.5">Department:</span>
                <span className="font-bold text-slate-800">{selectedStudent.department_name}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 block mb-0.5">Level:</span>
                <span className="font-bold text-slate-800">{selectedStudent.current_level}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 block mb-0.5">CGPA:</span>
                <span className="font-bold font-mono text-emerald-700">{selectedStudent.cumulative_gpa?.toFixed(2)}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 block mb-0.5">State of Origin:</span>
                <span className="font-semibold text-slate-800">{selectedStudent.state_of_origin} ({selectedStudent.lga})</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-500 block mb-0.5">Guardian Phone:</span>
                <span className="font-semibold text-slate-800">{selectedStudent.guardian_phone || 'N/A'}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedStudent(null)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-xs text-slate-800"
            >
              Close Record
            </button>
          </div>
        </div>
      )}

      {/* Modal: Enroll New Student */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Enroll Student & Generate Matriculation Number</h3>
            <form onSubmit={handleCreateStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Surname Firstname"
                    value={newStudent.full_name}
                    onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="student@example.com"
                    value={newStudent.email}
                    onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={newStudent.gender}
                    onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Academic Level</label>
                  <select
                    value={newStudent.current_level}
                    onChange={(e) => setNewStudent({ ...newStudent, current_level: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="100L">100 Level</option>
                    <option value="200L">200 Level</option>
                    <option value="300L">300 Level</option>
                    <option value="400L">400 Level</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Admission Year</label>
                  <input
                    type="number"
                    value={newStudent.admission_year}
                    onChange={(e) => setNewStudent({ ...newStudent, admission_year: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Faculty</label>
                  <select
                    value={newStudent.faculty_id}
                    onChange={(e) => setNewStudent({ ...newStudent, faculty_id: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {faculties.map(f => (
                      <option key={f.id} value={f.id}>{f.name} ({f.code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={newStudent.department_id}
                    onChange={(e) => setNewStudent({ ...newStudent, department_id: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {departments
                      .filter(d => !newStudent.faculty_id || d.faculty_id === newStudent.faculty_id)
                      .map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                      ))}
                  </select>
                </div>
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
                  Enroll Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
