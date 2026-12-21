import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  FileSpreadsheet,
  Users,
  CreditCard,
  Award,
  Filter,
  CheckCircle2
} from 'lucide-react';
import { api } from '../../lib/api.ts';

export const ReportsManager: React.FC = () => {
  const [reportType, setReportType] = useState<'admissions' | 'students' | 'fees' | 'results'>('students');
  const [summaryData, setSummaryData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getReportsSummary().then(data => {
      setSummaryData(data);
      setLoading(false);
    }).catch(console.error);
  }, []);

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    if (reportType === 'students') {
      csvContent += 'Faculty Code,Faculty Name,Enrolled Students\n';
      summaryData?.facultyDistribution?.forEach((f: any) => {
        csvContent += `${f.code},"${f.name}",${f.student_count}\n`;
      });
    } else if (reportType === 'fees') {
      csvContent += 'Payment Gateway,Transaction Count,Total Revenue (NGN)\n';
      summaryData?.revenueByPaymentMethod?.forEach((r: any) => {
        csvContent += `"${r.payment_method}",${r.tx_count},${r.total_amount}\n`;
      });
    } else {
      csvContent += 'Category,Status,Count\n';
      summaryData?.admissionStats?.forEach((a: any) => {
        csvContent += `"${a.admission_category}","${a.status}",${a.count}\n`;
      });
    }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FUTAS_Report_${reportType.toUpperCase()}_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">University Management Information System Reports Suite</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Statistical analytics, NUC compliance metrics, revenue breakdown, and student enrollment figures.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Report Categories Switcher */}
      <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-semibold w-fit">
        <button
          onClick={() => setReportType('students')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            reportType === 'students' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Faculty Student Distribution
        </button>
        <button
          onClick={() => setReportType('fees')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            reportType === 'fees' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Fee Revenue Breakdown
        </button>
        <button
          onClick={() => setReportType('admissions')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            reportType === 'admissions' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          Admission Screening Stats
        </button>
      </div>

      {/* Report Tables */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        {reportType === 'students' && (
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-3">Student Enrollment by Faculty</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="py-2.5 px-3">Faculty Code</th>
                    <th className="py-2.5 px-3">Faculty Name</th>
                    <th className="py-2.5 px-3 text-right">Enrolled Students</th>
                    <th className="py-2.5 px-3 text-right">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaryData?.facultyDistribution?.map((f: any) => (
                    <tr key={f.code}>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-800">{f.code}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{f.name}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">{f.student_count || 1}</td>
                      <td className="py-3 px-3 text-right text-slate-500">
                        {Math.round(((f.student_count || 1) / 10) * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reportType === 'fees' && (
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-3">Institutional Revenue by Payment Method</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="py-2.5 px-3">Payment Channel</th>
                    <th className="py-2.5 px-3 text-center">Verified Transactions</th>
                    <th className="py-2.5 px-3 text-right">Total Collected (NGN)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaryData?.revenueByPaymentMethod?.map((r: any) => (
                    <tr key={r.payment_method}>
                      <td className="py-3 px-3 font-bold text-slate-800">{r.payment_method}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-700">{r.tx_count}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-800">
                        ₦{Number(r.total_amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reportType === 'admissions' && (
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-3">Admission Application Pipeline Summary</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                  <tr>
                    <th className="py-2.5 px-3">Admission Category</th>
                    <th className="py-2.5 px-3">Review Status</th>
                    <th className="py-2.5 px-3 text-right">Total Candidates</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaryData?.admissionStats?.map((a: any, i: number) => (
                    <tr key={i}>
                      <td className="py-3 px-3 font-bold text-slate-800">{a.admission_category}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          a.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">{a.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
