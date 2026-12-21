import React, { useState } from 'react';
import { Hash, Sparkles, Copy, Check, Search, ShieldCheck, X, RefreshCw, Database, Award, UserCheck, Layers } from 'lucide-react';
import { api } from '../../lib/api.ts';

interface UniqueIdModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UniqueIdModal: React.FC<UniqueIdModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'generate' | 'verify'>('generate');
  
  // Generator states
  const [idType, setIdType] = useState<string>('matric_number');
  const [deptCode, setDeptCode] = useState<string>('SE');
  const [staffCategory, setStaffCategory] = useState<string>('Academic');
  const [degreeLevel, setDegreeLevel] = useState<string>('Undergraduate');
  const [generatedResult, setGeneratedResult] = useState<string>('MSU/SE/2026/000001');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Verifier states
  const [searchId, setSearchId] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await api.generateUniqueId(idType, {
        deptCode,
        category: staffCategory,
        degreeLevel,
        year: 2026
      });
      const idStr = typeof res.generatedId === 'object' && res.generatedId ? (res.generatedId as any).id : String(res.generatedId);
      setGeneratedResult(idStr);
      setCopied(false);
    } catch (err: any) {
      alert(err.message || 'Failed to generate ID');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchId.trim()) return;
    setIsVerifying(true);
    setVerifyResult(null);
    try {
      const res = await api.verifyUniqueId(searchId.trim());
      setVerifyResult(res);
    } catch (err: any) {
      setVerifyResult({ valid: false, message: err.message || 'Verification failed.' });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden relative text-white">
        {/* Top accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-600" />

        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Hash className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-lg text-slate-100 flex items-center gap-2">
                MSU Unique ID Engine
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Collision-Free
                </span>
              </h3>
              <p className="text-xs text-slate-400">Muhammad Solution University Identification & Cryptographic Registry</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-5 pt-3">
          <button
            onClick={() => setActiveTab('generate')}
            className={`pb-3 px-4 text-xs font-semibold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'generate'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Generate New ID
          </button>
          <button
            onClick={() => setActiveTab('verify')}
            className={`pb-3 px-4 text-xs font-semibold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'verify'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            Verify Registered ID
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'generate' ? (
            <div className="space-y-5">
              {/* ID Type Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Select University Entity Type
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { id: 'matric_number', label: 'Student Matric Number', desc: 'e.g. MSU/SE/2026/000001' },
                    { id: 'staff_id', label: 'Official Staff ID', desc: 'e.g. MSU/STAFF/ACAD/2026/000001' },
                    { id: 'user_id', label: 'UMIS User UUID', desc: 'e.g. MSU-UID-9F8A2B...' },
                    { id: 'application_number', label: 'Admission App Number', desc: 'e.g. MSU/APP/2026/0001' },
                    { id: 'invoice_rrr', label: 'Remita RRR Invoice', desc: 'e.g. MSU-RRR-2026-...' },
                    { id: 'biometric_token', label: 'Biometric Passkey Token', desc: 'e.g. BIO-MSU-882...' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setIdType(item.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        idType === item.id
                          ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200 ring-1 ring-emerald-500'
                          : 'border-slate-800 bg-slate-800/40 hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="font-semibold text-xs">{item.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Conditional Options */}
              {idType === 'matric_number' && (
                <div className="grid grid-cols-2 gap-3 bg-slate-800/30 p-3 rounded-xl border border-slate-800">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Department Code</label>
                    <select
                      value={deptCode}
                      onChange={(e) => setDeptCode(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="SE">SE (Software Engineering)</option>
                      <option value="CSC">CSC (Computer Science)</option>
                      <option value="CYB">CYB (Cyber Security)</option>
                      <option value="MTH">MTH (Mathematics)</option>
                      <option value="PHY">PHY (Physics)</option>
                      <option value="ACC">ACC (Accounting)</option>
                      <option value="NUR">NUR (Nursing Science)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Academic Level</label>
                    <select
                      value={degreeLevel}
                      onChange={(e) => setDegreeLevel(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="Undergraduate">Undergraduate (100L - 500L)</option>
                      <option value="Postgraduate">Postgraduate (PG)</option>
                      <option value="Direct Entry">Direct Entry (200L)</option>
                    </select>
                  </div>
                </div>
              )}

              {idType === 'staff_id' && (
                <div className="bg-slate-800/30 p-3 rounded-xl border border-slate-800">
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Staff Category</label>
                  <select
                    value={staffCategory}
                    onChange={(e) => setStaffCategory(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="Academic">Academic (Lecturer / Professor / Dean)</option>
                    <option value="Administrative">Administrative (Registry / Academic Affairs)</option>
                    <option value="Bursary">Bursary (Finance / Treasury)</option>
                    <option value="ICT">ICT (Technical & Information Systems)</option>
                  </select>
                </div>
              )}

              {/* Output Display */}
              <div className="bg-slate-950 p-4 rounded-xl border border-emerald-500/30 relative">
                <div className="text-[10px] uppercase font-bold text-slate-400 mb-1 flex items-center justify-between">
                  <span>Cryptographically Guaranteed Unique ID</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Zero Collision
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="font-mono text-lg font-bold text-emerald-400 tracking-wider truncate mr-2">
                    {generatedResult}
                  </div>
                  <button
                    onClick={handleCopy}
                    className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 text-xs shrink-0 transition-colors"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Action Button */}
              <button
                disabled={isGenerating}
                onClick={handleGenerate}
                className="w-full py-3 px-4 rounded-xl font-semibold text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Generate Another Unique ID
              </button>
            </div>
          ) : (
            /* Verify Tab */
            <div className="space-y-4">
              <form onSubmit={handleVerify} className="space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Enter Any ID to Check Institutional Validity
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                    placeholder="e.g. MSU/SE/2026/000001 or MSU/STAFF/ACAD/2026/000001"
                    className="flex-1 bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="px-4 py-2.5 rounded-xl font-semibold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5"
                  >
                    {isVerifying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    Verify
                  </button>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-500">Quick tests:</span>
                  {['MSU/SE/2026/000001', 'MSU/STAFF/ACAD/2020/000035', 'BIO-MSU-KEY-STUDENT-001'].map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setSearchId(id);
                        setTimeout(() => handleVerify(), 50);
                      }}
                      className="text-[10px] text-emerald-400 hover:underline bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900"
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </form>

              {/* Verify Results Box */}
              {verifyResult && (
                <div className="mt-4 p-4 rounded-xl border bg-slate-950 border-slate-800 animate-in fade-in">
                  {verifyResult.valid ? (
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                        <Check className="w-4 h-4" />
                        Verified Authentic Record
                        <span className="ml-auto px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px] border border-emerald-800">
                          {verifyResult.entityType}
                        </span>
                      </div>
                      <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-[11px] space-y-1 font-mono">
                        {Object.entries(verifyResult.record).map(([k, v]: [string, any]) => (
                          <div key={k} className="flex justify-between">
                            <span className="text-slate-400">{k}:</span>
                            <span className="text-slate-200 font-medium">{String(v)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-rose-400 flex items-center gap-2">
                      <X className="w-4 h-4" />
                      {verifyResult.message || 'ID not found in active records.'}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
