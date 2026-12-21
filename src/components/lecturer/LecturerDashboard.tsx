import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Award,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Save,
  Send,
  FolderOpen,
  Plus
} from 'lucide-react';
import { Course, CourseMaterial } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

interface LecturerDashboardProps {
  initialTab?: string;
}

export const LecturerDashboard: React.FC<LecturerDashboardProps> = ({ initialTab = 'courses' }) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [roster, setRoster] = useState<any[]>([]);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Material form
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialDesc, setMaterialDesc] = useState('');
  const [materialFileName, setMaterialFileName] = useState('');

  const loadLecturerCourses = async () => {
    setLoading(true);
    try {
      const allCourses = await api.getCourses();
      setCourses(allCourses);
      if (allCourses.length > 0) {
        setSelectedCourse(allCourses[0]);
        loadCourseRoster(allCourses[0].id);
        loadMaterials(allCourses[0].id);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadCourseRoster = async (courseId: string) => {
    try {
      const data = await api.getCourseRoster(courseId);
      // Initialize scores roster with defaults if needed
      setRoster(data.roster || []);
    } catch (err: any) {
      console.error(err);
    }
  };

  const loadMaterials = async (courseId: string) => {
    try {
      const mats = await api.getCourseMaterials(courseId);
      setMaterials(mats);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadLecturerCourses();
  }, []);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const handleSelectCourse = (course: Course) => {
    setSelectedCourse(course);
    loadCourseRoster(course.id);
    loadMaterials(course.id);
  };

  const updateScore = (index: number, field: 'ca_score' | 'exam_score', value: number) => {
    const updated = [...roster];
    const item = { ...updated[index] };
    item[field] = Math.max(0, value);
    const ca = field === 'ca_score' ? value : (item.ca_score || 0);
    const exam = field === 'exam_score' ? value : (item.exam_score || 0);
    const total = ca + exam;
    item.total_score = total;

    let letter = 'F';
    let point = 0.0;
    if (total >= 70) { letter = 'A'; point = 5.0; }
    else if (total >= 60) { letter = 'B'; point = 4.0; }
    else if (total >= 50) { letter = 'C'; point = 3.0; }
    else if (total >= 45) { letter = 'D'; point = 2.0; }
    else if (total >= 40) { letter = 'E'; point = 1.0; }

    item.grade_letter = letter;
    item.grade_point = point;
    updated[index] = item;
    setRoster(updated);
  };

  const handleSaveScores = async () => {
    if (!selectedCourse) return;
    setSaving(true);
    setAlert(null);
    try {
      const payload = roster.map(r => ({
        student_id: r.student_id,
        ca_score: r.ca_score || 0,
        exam_score: r.exam_score || 0,
      }));

      await api.uploadScores({
        course_id: selectedCourse.id,
        scores: payload,
      });

      setAlert({
        type: 'success',
        text: `Scores successfully saved and published for ${selectedCourse.course_code}. Student GPAs have been recalculated.`
      });
      loadCourseRoster(selectedCourse.id);
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  // Bulk CSV Simulation
  const handleDownloadCsvTemplate = () => {
    if (!selectedCourse) return;
    let csvContent = 'data:text/csv;charset=utf-8,Student ID,Matric Number,Student Name,CA Score (40),Exam Score (60)\n';
    roster.forEach(r => {
      csvContent += `${r.student_id},${r.matric_number},"${r.full_name}",${r.ca_score || 0},${r.exam_score || 0}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${selectedCourse.course_code}_Score_Template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUploadMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !materialTitle) return;
    try {
      await api.uploadCourseMaterial(selectedCourse.id, {
        title: materialTitle,
        description: materialDesc,
        file_name: materialFileName || 'Lecture_Notes.pdf',
        file_url: '#',
        file_size_kb: 3120,
      });
      setMaterialTitle('');
      setMaterialDesc('');
      setMaterialFileName('');
      loadMaterials(selectedCourse.id);
      setAlert({ type: 'success', text: 'Course material successfully published for students.' });
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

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

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Lecturer Academic Portal & Score Grading</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage course rosters, enter Continuous Assessment & Exam scores, and distribute syllabi.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('courses')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'courses' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Assigned Courses
          </button>
          <button
            onClick={() => setActiveTab('scores')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'scores' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Grade Roster
          </button>
          <button
            onClick={() => setActiveTab('materials')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'materials' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Course Materials
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Course Selector Column */}
        <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <span className="text-xs font-bold text-slate-800 block border-b pb-2">My Assigned Courses</span>
          <div className="space-y-2">
            {courses.slice(0, 5).map(course => {
              const isSelected = selectedCourse?.id === course.id;
              return (
                <button
                  key={course.id}
                  onClick={() => handleSelectCourse(course)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-bold font-mono text-emerald-800">{course.course_code}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                      {course.credit_units} Units
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 truncate">{course.course_title}</p>
                  <p className="text-[10px] text-slate-500 mt-1">{course.academic_level} • {course.semester}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Panel Column */}
        <div className="lg:col-span-3 space-y-6">
          {selectedCourse && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              {/* Selected Course Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      {selectedCourse.course_code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{selectedCourse.course_title}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedCourse.academic_level} • {selectedCourse.semester} • {selectedCourse.credit_units} Credit Units
                  </p>
                </div>

                {activeTab === 'scores' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleDownloadCsvTemplate}
                      className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span>Download CSV</span>
                    </button>
                    <button
                      onClick={handleSaveScores}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{saving ? 'Publishing...' : 'Save & Publish Scores'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* View 1: Score Grading Roster */}
              {activeTab === 'scores' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-center justify-between">
                    <span>
                      Grading Scale: <strong>A (70-100)</strong>, <strong>B (60-69)</strong>, <strong>C (50-59)</strong>, <strong>D (45-49)</strong>, <strong>E (40-44)</strong>, <strong>F (0-39)</strong>
                    </span>
                    <span className="font-semibold text-amber-800">CA Max: 40 | Exam Max: 60</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                        <tr>
                          <th className="py-2.5 px-3">Matric No</th>
                          <th className="py-2.5 px-3">Student Full Name</th>
                          <th className="py-2.5 px-3 w-28 text-center">CA Score (40)</th>
                          <th className="py-2.5 px-3 w-28 text-center">Exam Score (60)</th>
                          <th className="py-2.5 px-3 text-center">Total (100)</th>
                          <th className="py-2.5 px-3 text-center">Grade</th>
                          <th className="py-2.5 px-3 text-center">Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {roster.map((student, idx) => (
                          <tr key={student.student_id}>
                            <td className="py-2.5 px-3 font-mono font-bold text-emerald-800">{student.matric_number}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">{student.full_name}</td>
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="number"
                                min={0}
                                max={40}
                                step="0.5"
                                value={student.ca_score ?? 0}
                                onChange={(e) => updateScore(idx, 'ca_score', parseFloat(e.target.value) || 0)}
                                className="w-18 text-center py-1 border border-slate-300 rounded font-mono focus:ring-1 focus:ring-emerald-600"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="number"
                                min={0}
                                max={60}
                                step="0.5"
                                value={student.exam_score ?? 0}
                                onChange={(e) => updateScore(idx, 'exam_score', parseFloat(e.target.value) || 0)}
                                className="w-18 text-center py-1 border border-slate-300 rounded font-mono focus:ring-1 focus:ring-emerald-600"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono font-extrabold text-slate-900">
                              {(student.total_score || 0).toFixed(1)}
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold">
                              <span className={`px-2 py-0.5 rounded ${
                                student.grade_letter === 'A' ? 'bg-emerald-100 text-emerald-800' :
                                student.grade_letter === 'B' ? 'bg-blue-100 text-blue-800' :
                                student.grade_letter === 'C' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {student.grade_letter || 'F'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">
                              {(student.grade_point || 0).toFixed(1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* View 2: Course Materials Upload */}
              {activeTab === 'materials' && (
                <div className="space-y-6">
                  {/* Upload Form */}
                  <form onSubmit={handleUploadMaterial} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                    <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-emerald-700" />
                      <span>Upload New Course Material / Syllabus</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Material Title</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Chapter 4: Object-Oriented Architecture"
                          value={materialTitle}
                          onChange={(e) => setMaterialTitle(e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">File Name</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. SEN301_Lecture4.pdf"
                          value={materialFileName}
                          onChange={(e) => setMaterialFileName(e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Description</label>
                      <textarea
                        rows={2}
                        placeholder="Detailed overview for enrolled students..."
                        value={materialDesc}
                        onChange={(e) => setMaterialDesc(e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs"
                    >
                      Publish Material
                    </button>
                  </form>

                  {/* Published Materials List */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-xs text-slate-800">Published Materials ({materials.length})</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {materials.map(mat => (
                        <div key={mat.id} className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-start gap-2.5">
                          <FolderOpen className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0 text-xs">
                            <p className="font-bold text-slate-900 truncate">{mat.title}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{mat.description}</p>
                            <p className="text-[10px] text-slate-400 font-mono mt-1">{mat.file_name}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* View 3: Course Overview */}
              {activeTab === 'courses' && (
                <div className="space-y-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <h4 className="font-bold text-slate-900 text-sm">Course Syllabus & Description</h4>
                    <p className="text-slate-600 leading-relaxed">{selectedCourse.description || 'No description added.'}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-xl border bg-white">
                      <span className="text-slate-500 text-[11px] block">Enrolled Students</span>
                      <span className="text-lg font-bold font-mono text-emerald-800">{roster.length}</span>
                    </div>
                    <div className="p-3 rounded-xl border bg-white">
                      <span className="text-slate-500 text-[11px] block">Credit Weight</span>
                      <span className="text-lg font-bold font-mono text-slate-900">{selectedCourse.credit_units} Credits</span>
                    </div>
                    <div className="p-3 rounded-xl border bg-white">
                      <span className="text-slate-500 text-[11px] block">Category</span>
                      <span className="text-sm font-bold text-slate-800 mt-1 block">{selectedCourse.course_type}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
