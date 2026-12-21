import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  Play,
  Archive,
  Layers
} from 'lucide-react';
import { AcademicSession } from '../../types/index.ts';
import { api } from '../../lib/api.ts';

export const SessionManager: React.FC = () => {
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [newSessionName, setNewSessionName] = useState('');
  const [newStartDate, setNewStartDate] = useState('2027-10-10');
  const [newEndDate, setNewEndDate] = useState('2028-08-15');

  const loadSessions = async () => {
    try {
      const data = await api.getSessions();
      setSessions(data);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleActivate = async (id: string, name: string) => {
    try {
      await api.activateSession(id);
      setAlert({
        type: 'success',
        text: `Academic Session ${name} is now the active institutional session.`
      });
      loadSessions();
    } catch (err: any) {
      setAlert({ type: 'error', text: err.message });
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createSession({
        name: newSessionName,
        start_date: newStartDate,
        end_date: newEndDate,
      });
      setShowAddModal(false);
      setNewSessionName('');
      setAlert({ type: 'success', text: `Session ${newSessionName} created.` });
      loadSessions();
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
          <h2 className="text-lg font-bold text-slate-900">Academic Session & Calendar Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Activate academic sessions, open/close course registration windows, and manage university examination terms.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>New Academic Session</span>
        </button>
      </div>

      {/* Sessions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sessions.map(session => (
          <div
            key={session.id}
            className={`p-5 rounded-2xl border bg-white shadow-xs space-y-4 transition-all ${
              session.is_active ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                {session.name}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                session.is_active ? 'bg-emerald-100 text-emerald-800' :
                session.status === 'upcoming' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
              }`}>
                {session.is_active ? 'ACTIVE SESSION' : session.status}
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Start Date:</span>
                <span className="font-semibold text-slate-900">{session.start_date}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>End Date:</span>
                <span className="font-semibold text-slate-900">{session.end_date}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Registration Window:</span>
                <span className="font-bold text-emerald-700">{session.registration_open ? 'OPEN' : 'CLOSED'}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">2 Semesters</span>
              {!session.is_active ? (
                <button
                  onClick={() => handleActivate(session.id, session.name)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1"
                >
                  <Play className="w-3 h-3 text-emerald-600 fill-emerald-600" />
                  <span>Activate Session</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Current Live</span>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Add Session */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Create Academic Session</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Session Name (e.g. 2027/2028)</label>
                <input
                  type="text"
                  required
                  placeholder="2027/2028"
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={newStartDate}
                    onChange={(e) => setNewStartDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={newEndDate}
                    onChange={(e) => setNewEndDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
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
                  Create Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
