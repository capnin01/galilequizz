import React, { useState } from 'react';
import { Download, Trash2, BarChart2, Calendar, Users, ArrowLeft, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import { apiRequest } from '../../lib/api';

export function exportReportToExcel(report) {
  const questions = report.questions || [];
  const students = report.students || [];

  const headers = [
    'Student Name',
    'Score (%)',
    'Correct',
    ...questions.map((_, idx) => `Q${idx + 1}`),
  ];

  const rows = students.map((s) => [
    s.name || '',
    s.percentage ?? 0,
    s.score ?? 0,
    ...questions.map((q) => {
      const ans = s.answers?.[q.id];
      return ans ? ans.text || ans.label || '' : '';
    }),
  ]);

  const wsResults = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  wsResults['!cols'] = [
    { wch: 24 },
    { wch: 12 },
    { wch: 10 },
    ...questions.map(() => ({ wch: 18 })),
  ];

  const avgPct =
    students.length > 0
      ? Math.round(students.reduce((sum, s) => sum + (s.percentage ?? 0), 0) / students.length)
      : 0;

  const summaryRows = [
    ['Activity Title', report.title || ''],
    ['Room Code', report.roomCode || ''],
    ['Date', new Date(report.finishedAt || report.createdAt || Date.now()).toLocaleString()],
    ['Total Students', students.length],
    ['Class Average (%)', avgPct],
    [],
    ['Question #', 'Question Text', 'Correct (%)'],
    ...questions.map((q, idx) => {
      let answered = 0;
      let correct = 0;
      students.forEach((s) => {
        const ans = s.answers?.[q.id];
        if (ans) {
          answered++;
          if (ans.isCorrect === true) correct++;
        }
      });
      const pct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
      return [`Q${idx + 1}`, q.question || '', pct];
    }),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 18 }, { wch: 60 }, { wch: 14 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsResults, 'Results');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  const safeName = (report.title || 'Socrative_Report').replace(/[\\/:*?"<>|]/g, '_');
  XLSX.writeFile(wb, `${safeName}.xlsx`);
}

export function exportReportToCsv(report) {
  const headers = [
    'Student Name',
    'Score (%)',
    'Correct',
    ...(report.questions || []).map((_, idx) => `Q${idx + 1}`),
  ];

  const rows = (report.students || []).map((s) => [
    `"${(s.name || '').replace(/"/g, '""')}"`,
    `${s.percentage ?? 0}%`,
    s.score ?? 0,
    ...(report.questions || []).map((q) => {
      const ans = s.answers?.[q.id];
      const val = ans ? ans.text || ans.label || '' : '';
      return `"${String(val).replace(/"/g, '""')}"`;
    }),
  ]);

  const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(report.title || 'report').replace(/[^a-z0-9]/gi, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsTab({ reports, onRefresh }) {
  const [selectedReport, setSelectedReport] = useState(null);

  const handleDelete = async (id) => {
    if (!confirm('Delete this report?')) return;
    await apiRequest(`/api/reports/${id}`, { method: 'DELETE' });
    if (selectedReport?.id === id) setSelectedReport(null);
    await onRefresh();
  };

  if (selectedReport) {
    const questions = selectedReport.questions || [];
    const students = selectedReport.students || [];

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedReport(null)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h3 className="text-lg font-bold text-[#2B3A42]">{selectedReport.title}</h3>
              <p className="text-xs text-slate-500">
                Room: {selectedReport.roomCode} · {new Date(selectedReport.finishedAt || selectedReport.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => exportReportToExcel(selectedReport)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" /> Download Excel (.xlsx)
            </button>
            <button
              onClick={() => exportReportToCsv(selectedReport)}
              className="px-4 py-2 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" /> CSV
            </button>
          </div>
        </div>

        {/* Results Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 min-w-[160px]">Student Name</th>
                <th className="px-4 py-3 text-center">Score %</th>
                {questions.map((q, idx) => (
                  <th key={q.id} className="px-3 py-3 text-center min-w-[70px]">
                    #{idx + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#2B3A42]">{s.name}</td>
                  <td className="px-4 py-3 text-center font-bold text-[#007A87]">
                    {s.percentage ?? 0}%
                  </td>
                  {questions.map((q) => {
                    const ans = s.answers?.[q.id];
                    let cellClass = 'bg-slate-100 text-slate-400';
                    if (ans) {
                      if (ans.isCorrect === true) cellClass = 'bg-[#2ECC71]/20 text-emerald-800 font-bold';
                      else if (ans.isCorrect === false) cellClass = 'bg-[#E74C3C]/20 text-red-800 font-bold';
                      else cellClass = 'bg-[#3498DB]/15 text-sky-800 font-medium';
                    }
                    return (
                      <td key={q.id} className="px-2 py-2 text-center">
                        <div className={`px-2 py-1.5 rounded text-xs truncate max-w-[100px] mx-auto ${cellClass}`}>
                          {ans ? ans.label || ans.text : '—'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={questions.length + 2} className="px-4 py-8 text-center text-slate-400">
                    No student responses recorded in this report.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
            <th className="px-5 py-3.5">Activity</th>
            <th className="px-5 py-3.5 hidden sm:table-cell">Date</th>
            <th className="px-5 py-3.5 hidden md:table-cell">Participants</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {reports.map((rep) => (
            <tr key={rep.id} className="hover:bg-slate-50 transition">
              <td className="px-5 py-4">
                <button
                  onClick={() => setSelectedReport(rep)}
                  className="font-bold text-[#2B3A42] hover:text-[#007A87] text-left flex items-center gap-2 cursor-pointer"
                >
                  <BarChart2 className="w-4 h-4 text-[#007A87] shrink-0" />
                  <span>{rep.title}</span>
                </button>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 ml-6">
                  {rep.activityType}
                </span>
              </td>
              <td className="px-5 py-4 text-slate-500 hidden sm:table-cell">
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(rep.finishedAt || rep.createdAt).toLocaleDateString()}
                </span>
              </td>
              <td className="px-5 py-4 text-slate-500 hidden md:table-cell">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Users className="w-3.5 h-3.5" />
                  {(rep.students || []).length} students
                </span>
              </td>
              <td className="px-5 py-4 text-right">
                <div className="inline-flex items-center gap-1">
                  <button
                    onClick={() => exportReportToExcel(rep)}
                    title="Download Excel (.xlsx)"
                    className="p-2 rounded-lg hover:bg-emerald-50 text-emerald-600 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => exportReportToCsv(rep)}
                    title="Download CSV"
                    className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-[#007A87] cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(rep.id)}
                    title="Delete Report"
                    className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {reports.length === 0 && (
            <tr>
              <td colSpan={4} className="px-5 py-10 text-center text-slate-400">
                No reports yet. Finish an activity to save a report here.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
