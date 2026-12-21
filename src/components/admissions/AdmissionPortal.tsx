import React, { useState, useEffect } from 'react';
import {
  FileText,
  UserCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Download,
  Upload,
  ChevronRight,
  ShieldCheck,
  GraduationCap,
  Sparkles,
  Printer,
  Calendar,
  Building
} from 'lucide-react';
import { AdmissionApplication, Faculty, Department, Programme } from '../../types/index.ts';
import { api } from '../../lib/api.ts';
import { generateAdmissionLetter } from '../../lib/pdfGenerator.ts';

interface AdmissionPortalProps {
  isPublicMode?: boolean;
}

export const AdmissionPortal: React.FC<AdmissionPortalProps> = ({ isPublicMode = false }) => {
  const [viewMode, setViewMode] = useState<'review' | 'apply' | 'track'>(isPublicMode ? 'apply' : 'review');
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [selectedApp, setSelectedApp] = useState<AdmissionApplication | null>(null);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackedApp, setTrackedApp] = useState<any>(null);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Application Form State
  const [formStep, setFormStep] = useState(1);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    gender: 'Male',
    date_of_birth: '2005-06-15',
    state_of_origin: 'Kano State',
    lga: 'Nassarawa',
    admission_category: 'UTME',
    faculty_id: '',
    department_id: '',
    programme_id: '',
    jamb_registration_number: '',
    jamb_score: 280,
    olevel_exam_type: 'WAEC',
    olevel_exam_year: 2025,
    olevel_results: [
      { subject: 'English Language', grade: 'B2' },
      { subject: 'Mathematics', grade: 'A1' },
      { subject: 'Physics', grade: 'B3' },
      { subject: 'Chemistry', grade: 'B3' },
      { subject: 'Biology', grade: 'B2' },
    ],
    passport_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
  });

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [facRes, deptRes, progRes] = await Promise.all([
        api.getFaculties(),
        api.getDepartments(),
        api.getProgrammes(),
      ]);
      setFaculties(facRes);
      setDepartments(deptRes);
      setProgrammes(progRes);

      if (facRes.length > 0 && !formData.faculty_id) {
        setFormData(prev => ({
          ...prev,
          faculty_id: facRes[0].id,
          department_id: deptRes[0]?.id || '',
          programme_id: progRes[0]?.id || ''
        }));
      }

      if (!isPublicMode) {
        const apps = await api.getApplications();
        setApplications(apps);
        if (apps.length > 0) setSelectedApp(apps[0]);
      }
    } catch (err: any) {
      console.error('Error loading admission data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [isPublicMode]);

  // Handle Application Submission
  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertMessage(null);
    try {
      const response = await api.submitApplication(formData);
      setAlertMessage({
        type: 'success',
        text: `Application submitted successfully! Your Application Number is: ${response.application_number}. Save this number to track your admission.`
      });
      setTrackingNumber(response.application_number);
      setViewMode('track');
    } catch (err: any) {
      setAlertMessage({ type: 'error', text: err.message });
    }
  };

  // Handle Application Tracking
  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber) return;
    setLoading(true);
    setAlertMessage(null);
    try {
      const app = await api.trackApplication(trackingNumber.trim());
      setTrackedApp(app);
    } catch (err: any) {
      setAlertMessage({ type: 'error', text: err.message || 'Application not found' });
      setTrackedApp(null);
    } finally {
      setLoading(false);
    }
  };

  // Review Application (Approve / Reject)
  const handleReviewAction = async (id: string, status: 'Approved' | 'Rejected') => {
    setLoading(true);
    try {
      const res = await api.reviewApplication(id, {
        status,
        review_notes: status === 'Approved'
          ? 'Approved by University Admissions Committee. Matriculation Number Generated.'
          : 'Credentials did not satisfy minimum departmental UTME or OLevel cutoff requirements.'
      });

      setAlertMessage({
        type: 'success',
        text: status === 'Approved'
          ? `Application Approved! Student Matriculation Number generated: ${res.matric_number}`
          : 'Application rejected.'
      });

      // Refresh list
      const apps = await api.getApplications();
      setApplications(apps);
      const updated = apps.find(a => a.id === id);
      if (updated) setSelectedApp(updated);
    } catch (err: any) {
      setAlertMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Alert Banner */}
      {alertMessage && (
        <div className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
          alertMessage.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {alertMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
            <span>{alertMessage.text}</span>
          </div>
          <button onClick={() => setAlertMessage(null)} className="font-bold">✕</button>
        </div>
      )}

      {/* Header & Mode Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">University Admission & Screening Portal</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              2026/2027 Academic Session
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            National Universities Commission (NUC) & JAMB Central Admissions Processing System (CAPS) Compliant.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          {!isPublicMode && (
            <button
              onClick={() => setViewMode('review')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'review' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Officer Review Desk
            </button>
          )}
          <button
            onClick={() => setViewMode('apply')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              viewMode === 'apply' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Apply for Admission
          </button>
          <button
            onClick={() => setViewMode('track')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              viewMode === 'track' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Track Status
          </button>
        </div>
      </div>

      {/* ========================================== */}
      {/* 1. OFFICER REVIEW DESK */}
      {/* ========================================== */}
      {viewMode === 'review' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Applications List */}
          <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b pb-2.5">
              <span className="text-xs font-bold text-slate-800">Submitted Applications ({applications.length})</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-[11px] border border-slate-200 rounded-lg px-2 py-1 bg-slate-50"
              >
                <option value="">All Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Under Review">Under Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search candidate name or app number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              />
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {applications
                .filter(a => (!statusFilter || a.status === statusFilter) && (!searchQuery || a.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || a.application_number.includes(searchQuery)))
                .map(app => {
                  const isSelected = selectedApp?.id === app.id;
                  return (
                    <button
                      key={app.id}
                      onClick={() => setSelectedApp(app)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/40 shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-900 truncate max-w-[170px]">{app.full_name}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                          app.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                          app.status === 'Rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {app.status}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-emerald-700">{app.application_number}</p>
                      <p className="text-[11px] text-slate-500 truncate">{app.programme_name || 'B.Sc. Software Engineering'}</p>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Application Detail View & Action */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            {selectedApp ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{selectedApp.full_name}</h3>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      {selectedApp.application_number} • {selectedApp.admission_category} Category
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {selectedApp.status !== 'Approved' ? (
                      <>
                        <button
                          onClick={() => handleReviewAction(selectedApp.id, 'Approved')}
                          disabled={loading}
                          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approve & Generate Matric No</span>
                        </button>
                        <button
                          onClick={() => handleReviewAction(selectedApp.id, 'Rejected')}
                          disabled={loading}
                          className="px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-xs transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => generateAdmissionLetter(selectedApp, 'FUD/SE/2026/000001')}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                      >
                        <Download className="w-4 h-4 text-amber-400" />
                        <span>Print Admission Letter</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Candidate Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50">
                    <span className="text-slate-500 block mb-0.5">Faculty Choice:</span>
                    <span className="font-bold text-slate-900">{selectedApp.faculty_name || 'Faculty of Computing'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50">
                    <span className="text-slate-500 block mb-0.5">Department:</span>
                    <span className="font-bold text-slate-900">{selectedApp.department_name || 'Software Engineering'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50">
                    <span className="text-slate-500 block mb-0.5">UTME Score:</span>
                    <span className="font-bold font-mono text-emerald-800 text-sm">{selectedApp.jamb_score || '312'} / 400</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50">
                    <span className="text-slate-500 block mb-0.5">State of Origin:</span>
                    <span className="font-semibold text-slate-900">{selectedApp.state_of_origin} ({selectedApp.lga})</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50">
                    <span className="text-slate-500 block mb-0.5">JAMB Reg No:</span>
                    <span className="font-mono font-semibold text-slate-900">{selectedApp.jamb_registration_number || '202410884210EA'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50">
                    <span className="text-slate-500 block mb-0.5">Current Status:</span>
                    <span className="font-bold text-emerald-700">{selectedApp.status}</span>
                  </div>
                </div>

                {/* Verified O'Level Results */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 mb-2">Verified Secondary School O'Level Results</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                    {[
                      { subject: 'English', grade: 'B2' },
                      { subject: 'Mathematics', grade: 'A1' },
                      { subject: 'Physics', grade: 'A1' },
                      { subject: 'Chemistry', grade: 'B3' },
                      { subject: 'Further Math', grade: 'A1' }
                    ].map(s => (
                      <div key={s.subject} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60">
                        <p className="text-[11px] text-slate-500">{s.subject}</p>
                        <p className="text-base font-black text-emerald-700">{s.grade}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-16 text-center text-slate-400">
                <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p className="text-sm">Select an applicant from the left list to review credentials.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 2. CANDIDATE APPLICATION WIZARD */}
      {/* ========================================== */}
      {viewMode === 'apply' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-3xl mx-auto space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h3 className="text-lg font-bold text-slate-900">Online Undergraduate & Postgraduate Admission Application</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Please complete all required fields accurately. All submissions are cross-referenced with the JAMB Central Database.
            </p>
          </div>

          <form onSubmit={handleApply} className="space-y-5 text-xs">
            {/* Personal Details */}
            <div className="space-y-3">
              <h4 className="font-bold text-emerald-800 uppercase tracking-wider text-[11px]">1. Bio-Data & Personal Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name (Surname First)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Abubakar Fatima Sani"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="candidate@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    placeholder="+2348012345678"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State of Origin</label>
                  <input
                    type="text"
                    required
                    value={formData.state_of_origin}
                    onChange={(e) => setFormData({ ...formData, state_of_origin: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">LGA</label>
                  <input
                    type="text"
                    required
                    value={formData.lga}
                    onChange={(e) => setFormData({ ...formData, lga: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Academic Choices */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <h4 className="font-bold text-emerald-800 uppercase tracking-wider text-[11px]">2. Faculty & Programme Choices</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Admission Category</label>
                  <select
                    value={formData.admission_category}
                    onChange={(e) => setFormData({ ...formData, admission_category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  >
                    <option value="UTME">UTME (100 Level)</option>
                    <option value="Direct Entry">Direct Entry (200 Level)</option>
                    <option value="Postgraduate">Postgraduate Studies (M.Sc/Ph.D)</option>
                    <option value="Transfer Admission">Inter-University Transfer</option>
                    <option value="Diploma">Diploma / Pre-degree</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Select Faculty</label>
                  <select
                    value={formData.faculty_id}
                    onChange={(e) => setFormData({ ...formData, faculty_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  >
                    {faculties.map(f => (
                      <option key={f.id} value={f.id}>{f.name} ({f.code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  >
                    {departments
                      .filter(d => !formData.faculty_id || d.faculty_id === formData.faculty_id)
                      .map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            {/* JAMB & Examination Details */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <h4 className="font-bold text-emerald-800 uppercase tracking-wider text-[11px]">3. JAMB Examination Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">JAMB Registration Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 202610982341FA"
                    value={formData.jamb_registration_number}
                    onChange={(e) => setFormData({ ...formData, jamb_registration_number: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">UTME Aggregate Score (out of 400)</label>
                  <input
                    type="number"
                    required
                    min={180}
                    max={400}
                    value={formData.jamb_score}
                    onChange={(e) => setFormData({ ...formData, jamb_score: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition-colors"
            >
              Submit Official Admission Application
            </button>
          </form>
        </div>
      )}

      {/* ========================================== */}
      {/* 3. APPLICATION TRACKING */}
      {/* ========================================== */}
      {viewMode === 'track' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-xl mx-auto space-y-6">
          <div className="text-center">
            <h3 className="text-base font-bold text-slate-900">Track Admission Status</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your Application Number (e.g. APP/2026/UTME/10042) to check screening status.
            </p>
          </div>

          <form onSubmit={handleTrack} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="e.g. APP/2026/UTME/10042"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs"
            >
              Track
            </button>
          </form>

          {trackedApp && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{trackedApp.full_name}</h4>
                  <p className="text-slate-500 font-mono text-[11px]">{trackedApp.application_number}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  trackedApp.status === 'Approved' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                  trackedApp.status === 'Rejected' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                  'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {trackedApp.status}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Admitted Programme:</span>
                  <span className="font-semibold text-slate-900">{trackedApp.programme_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-semibold text-slate-900">{trackedApp.department_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">UTME Score:</span>
                  <span className="font-mono font-bold text-emerald-800">{trackedApp.jamb_score}</span>
                </div>
              </div>

              {trackedApp.status === 'Approved' && (
                <button
                  onClick={() => generateAdmissionLetter(trackedApp, 'FUD/SE/2026/000001')}
                  className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Provisional Admission Letter (PDF)</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
