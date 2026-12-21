import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Course, Faculty, Department, Staff } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const CourseManager: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [newCourse, setNewCourse] = useState({
    course_code: '',
    course_title: '',
    description: '',
    faculty_id: '',
    department_id: '',
    academic_level: '300L',
    semester: 'First Semester',
    credit_units: 3,
    course_type: 'Compulsory' as const,
    assigned_lecturer_id: ''
  });

  const loadData = async () => {
    try {
      const [crsRes, facRes, deptRes, stfRes] = await Promise.all([
        api.getCourses(),
        api.getFaculties(),
        api.getDepartments(),
        api.getStaff(),
      ]);
      setCourses(crsRes);
      setFaculties(facRes);
      setDepartments(deptRes);
      setStaff(stfRes);

      if (facRes.length > 0 && !newCourse.faculty_id) {
        setNewCourse(prev => ({
          ...prev,
          faculty_id: facRes[0].id,
          department_id: deptRes[0]?.id || ''
        }));
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCourse(newCourse);
      setShowAddModal(false);
      setAlert({ type: 'success', text: `Course ${newCourse.course_code}: ${newCourse.course_title} created.` });
      loadData();
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const filteredCourses = courses.filter(c => {
    const matchesSearch = !searchQuery ||
      c.course_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.course_title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSemester = !selectedSemester || c.semester === selectedSemester;
    return matchesSearch && matchesSemester;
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
          <h2 className="text-lg font-bold text-slate-900">University Course Catalog & Credit Allocation</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure course codes, credit weights (1-6 units), compulsory/elective status, and lecturer assignments.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Course</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by code (e.g. SEN 301) or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
          />
        </div>

        <select
          value={selectedSemester}
          onChange={(e) => setSelectedSemester(e.target.value)}
          className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
        >
          <option value="">All Semesters</option>
          <option value="First Semester">First Semester</option>
          <option value="Second Semester">Second Semester</option>
        </select>
      </div>

      {/* Courses Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b">
              <tr>
                <th className="py-2.5 px-3">Course Code</th>
                <th className="py-2.5 px-3">Course Title</th>
                <th className="py-2.5 px-3 text-center">Credit Units</th>
                <th className="py-2.5 px-3">Level / Semester</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Assigned Lecturer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCourses.map(course => (
                <tr key={course.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-emerald-800">{course.course_code}</td>
                  <td className="py-3 px-3 font-semibold text-slate-900">{course.course_title}</td>
                  <td className="py-3 px-3 text-center font-mono font-bold text-slate-900">{course.credit_units} Units</td>
                  <td className="py-3 px-3 text-slate-600">{course.academic_level} • {course.semester}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      course.course_type === 'Compulsory'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    }`}>
                      {course.course_type}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-500">{course.department_name}</td>
                  <td className="py-3 px-3 font-medium text-slate-700">{course.lecturer_name || 'Department Staff'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add Course */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add New Academic Course</h3>
            <form onSubmit={handleCreateCourse} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Course Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SEN 306"
                    value={newCourse.course_code}
                    onChange={(e) => setNewCourse({ ...newCourse, course_code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Credit Units (1 - 6)</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    required
                    value={newCourse.credit_units}
                    onChange={(e) => setNewCourse({ ...newCourse, credit_units: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Operating Systems"
                  value={newCourse.course_title}
                  onChange={(e) => setNewCourse({ ...newCourse, course_title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Academic Level</label>
                  <select
                    value={newCourse.academic_level}
                    onChange={(e) => setNewCourse({ ...newCourse, academic_level: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="100L">100 Level</option>
                    <option value="200L">200 Level</option>
                    <option value="300L">300 Level</option>
                    <option value="400L">400 Level</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Semester</label>
                  <select
                    value={newCourse.semester}
                    onChange={(e) => setNewCourse({ ...newCourse, semester: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="First Semester">First Semester</option>
                    <option value="Second Semester">Second Semester</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Faculty</label>
                  <select
                    value={newCourse.faculty_id}
                    onChange={(e) => setNewCourse({ ...newCourse, faculty_id: e.target.value })}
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
                    value={newCourse.department_id}
                    onChange={(e) => setNewCourse({ ...newCourse, department_id: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {departments
                      .filter(d => !newCourse.faculty_id || d.faculty_id === newCourse.faculty_id)
                      .map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Lecturer</label>
                <select
                  value={newCourse.assigned_lecturer_id}
                  onChange={(e) => setNewCourse({ ...newCourse, assigned_lecturer_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">Select Course Lecturer</option>
                  {staff.map(s => (
                    <option key={s.id} value={s.id}>{s.full_name} ({s.position})</option>
                  ))}
                </select>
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
                  Save Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
