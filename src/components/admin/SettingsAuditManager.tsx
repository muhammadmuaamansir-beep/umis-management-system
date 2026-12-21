import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Database,
  Clock,
  CheckCircle2,
  AlertCircle,
  Save,
  KeyRound,
  FileText
} from 'lucide-react';
import { AuditLog } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const SettingsAuditManager: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'audit' | 'settings'>('audit');
  const [institutionName, setInstitutionName] = useState('');
  const [institutionShort, setInstitutionShort] = useState('');
  const [maxCredits, setMaxCredits] = useState('24');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      const [logRes, setRes] = await Promise.all([
        api.getAuditLogs(100),
        api.getSettings(),
      ]);
      setLogs(logRes);
      setSettings(setRes);

      const nameSet = setRes.find((s: any) => s.key === 'institution_name');
      const shortSet = setRes.find((s: any) => s.key === 'institution_short');
      const creditSet = setRes.find((s: any) => s.key === 'max_credit_units');
      if (nameSet) setInstitutionName(nameSet.value);
      if (shortSet) setInstitutionShort(shortSet.value);
      if (creditSet) setMaxCredits(creditSet.value);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSetting('institution_name', institutionName);
      await api.updateSetting('institution_short', institutionShort);
      await api.updateSetting('max_credit_units', maxCredits);
      setAlert({ type: 'success', text: 'Institutional settings updated.' });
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

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Security Audit Logs & Institutional Configuration</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tamper-evident audit trail of system transactions, grade updates, admissions, and platform parameters.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'audit' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Audit Logs Trail
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'settings' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            System Parameters
          </button>
        </div>
      </div>

      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-base font-bold text-slate-900">Cryptographic Security Audit Log</h3>
            <span className="text-xs text-slate-500 font-mono">SQLite WAL Transaction Log</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Action Type</th>
                  <th className="py-2.5 px-3">Entity</th>
                  <th className="py-2.5 px-3">Operational Details</th>
                  <th className="py-2.5 px-3">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-slate-500">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-emerald-800 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{log.entity_type}</td>
                    <td className="py-2.5 px-3 text-slate-800 font-sans font-medium">{log.details}</td>
                    <td className="py-2.5 px-3 text-slate-400">{log.ip_address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-xl space-y-4">
          <h3 className="text-base font-bold text-slate-900">Institutional Brand & Academic Rules</h3>
          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Official University Name</label>
              <input
                type="text"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">University Acronym</label>
              <input
                type="text"
                value={institutionShort}
                onChange={(e) => setInstitutionShort(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Maximum Allowed Credit Units / Semester</label>
              <input
                type="number"
                value={maxCredits}
                onChange={(e) => setMaxCredits(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs shadow-xs flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Save System Parameters</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
