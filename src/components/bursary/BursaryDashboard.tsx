import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  FileCheck,
  Download,
  Search,
  CheckCircle2,
  Calendar,
  Building,
  Printer
} from 'lucide-react';
import { FeeStructure, Payment } from '../../types/index.ts';
import { api } from '../../lib/api.ts';
import { generatePaymentReceipt } from '../../lib/pdfGenerator.ts';

export const BursaryDashboard: React.FC = () => {
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'ledger' | 'schedules'>('overview');

  useEffect(() => {
    Promise.all([
      api.getFeeStructures(),
      api.getStudentPayments('std_1'), // sample ledger
    ]).then(([structures, payList]) => {
      setFeeStructures(structures);
      setPayments(payList);
      setLoading(false);
    }).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Bursary Department & Treasury Services</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Bursar: Chief Kenneth Okorie FCA • Institutional revenue tracking, payment verification & fee schedules.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'overview' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Financial Overview
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'ledger' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Payment Verification Ledger
          </button>
          <button
            onClick={() => setActiveTab('schedules')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'schedules' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            Fee Schedules
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold block mb-1">Total Fee Revenue (2026/2027)</span>
          <span className="text-2xl font-black font-mono text-emerald-800">₦148,250,000</span>
          <span className="text-[11px] text-emerald-700 block mt-1">Verified via Paystack/Remita</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold block mb-1">Outstanding Student Balances</span>
          <span className="text-2xl font-black font-mono text-amber-700">₦12,400,000</span>
          <span className="text-[11px] text-slate-500 block mt-1">42 Returning students</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold block mb-1">Total Transactions Processed</span>
          <span className="text-2xl font-black font-mono text-slate-900">1,180 Receipts</span>
          <span className="text-[11px] text-slate-500 block mt-1">100% Reconciliation rate</span>
        </div>
      </div>

      {/* Payment Ledger */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Bank & Gateway Transaction Verification Ledger</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="py-2.5 px-3">Receipt No</th>
                  <th className="py-2.5 px-3">Payment Reference</th>
                  <th className="py-2.5 px-3">Channel / Gateway</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map(p => (
                  <tr key={p.id}>
                    <td className="py-3 px-3 font-mono font-bold text-emerald-800">{p.receipt_number}</td>
                    <td className="py-3 px-3 font-mono text-slate-700">{p.payment_reference}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{p.payment_method}</td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">₦{Number(p.amount).toLocaleString('en-NG')}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">{new Date(p.paid_at).toLocaleString()}</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => generatePaymentReceipt(p)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3 text-emerald-700" />
                        <span>Print</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Fee Schedules Tab */}
      {(activeTab === 'schedules' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-base font-bold text-slate-900">Approved Institutional Fee Schedule (2026/2027)</h3>
            <span className="text-xs text-slate-500">Approved by Governing Council</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                <tr>
                  <th className="py-2.5 px-3">Fee Item</th>
                  <th className="py-2.5 px-3">Level Applicable</th>
                  <th className="py-2.5 px-3">Obligation</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3 text-right">Amount (NGN)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feeStructures.map(f => (
                  <tr key={f.id}>
                    <td className="py-3 px-3 font-bold text-slate-800">{f.fee_type}</td>
                    <td className="py-3 px-3 font-mono text-slate-600">{f.academic_level || 'ALL'}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {f.is_compulsory ? 'Compulsory' : 'Optional'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">{f.description}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-800">
                      ₦{Number(f.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
