import React, { useState } from 'react';
import { Download, Trash2, BarChart2, Calendar, Users, ArrowLeft, FileSpreadsheet } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../ToastProvider';

// Dynamically import xlsx on demand to keep initial app bundle super fast
export async function exportReportToExcel(report) {
  const XLSX = await import('xlsx');
  const questions = report.questions || [];
  const students = report.students || [];

  const headers = [
    'Student Name',
    'Score (%)',
    'Correct',
    'Tab Switches',
    ...questions.map((_, idx) => `Q${idx + 1}`),
  ];

  const rows = students.map((s) => [
    s.name || '',
    s.percentage ?? 0,
    s.score ?? 0,
    s.cheatCount ?? 0,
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
    { wch: 13 },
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

  const safeName = (report.title || 'GalileQuizz_Report').replace(/[\\/:*?"<>|]/g, '_');
  XLSX.writeFile(wb, `${safeName}.xlsx`);
}

export function exportReportToCsv(report) {
  const headers = [
    'Student Name',
    'Score (%)',
    'Correct',
    'Tab Switches',
    ...(report.questions || []).map((_, idx) => `Q${idx + 1}`),
  ];

  const rows = (report.students || []).map((s) => [
    `"${(s.name || '').replace(/"/g, '""')}"`,
    `${s.percentage ?? 0}%`,
    s.score ?? 0,
    s.cheatCount ?? 0,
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
  a.download = `${(report.title || 'report').replace(/[\\/:*?"<>|]/g, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsTab({ reports, onRefresh }) {
  const showToast = useToast();
  const [selectedReport, setSelectedReport] = useState(null);

  const handleDelete = async (id) => {
    if (!confirm('Delete this report?')) return;
    await apiRequest(`/api/reports/${id}`, { method: 'DELETE' });
    if (selectedReport?.id === id) setSelectedReport(null);
    await onRefresh();
    showToast('ลบรายงานเรียบร้อยแล้ว', 'info');
  };

  const handleExcel = async (rep) => {
    await exportReportToExcel(rep);
    showToast('ดาวน์โหลดไฟล์ Excel (.xlsx) แล้ว');
  };

  if (selectedReport) {
    const questions = selectedReport.questions || [];
    const students = selectedReport.students || [];

    return (
      <div className="space-y-5 animate-fade-up">
        <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedReport(null)}
              className="p-2 rounded-xl hover:bg-white/10 text-slate-300 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h3 className="text-lg font-bold text-white">{selectedReport.title}</h3>
              <p className="text-xs text-slate-400">
                Room: <span className="font-mono text-cyan-300">{selectedReport.roomCode}</span> ·{' '}
                {new Date(selectedReport.finishedAt || selectedReport.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExcel(selectedReport)}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold flex items-center gap-2 cursor-pointer transition"
            >
              <FileSpreadsheet className="w-4 h-4" /> Excel (.xlsx)
            </button>
            <button
              onClick={() => {
                exportReportToCsv(selectedReport);
                showToast('ดาวน์โหลดไฟล์ CSV แล้ว');
              }}
              className="px-4 py-2 rounded-xl bg-indigo-500/25 border border-indigo-400/30 hover:bg-indigo-500/35 text-cyan-200 text-sm font-bold flex items-center gap-2 cursor-pointer transition"
            >
              <Download className="w-4 h-4" /> CSV
            </button>
          </div>
        </div>

        {/* Results Table */}
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-950/60 border-b border-indigo-500/20 text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3 min-w-[160px]">Student Name</th>
                <th className="px-4 py-3 text-center">Score %</th>
                {questions.map((q, idx) => (
                  <th key={q.id} className="px-3 py-3 text-center min-w-[70px]">
                    #{idx + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-500/15">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-indigo-500/10">
                  <td className="px-4 py-3 font-semibold text-white">
                    {s.name}
                    {(s.cheatCount || 0) > 0 && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                        ⚠️ {s.cheatCount}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-cyan-300">
                    {s.percentage ?? 0}%
                  </td>
                  {questions.map((q) => {
                    const ans = s.answers?.[q.id];
                    let cellClass = 'bg-slate-800/70 text-slate-500';
                    if (ans) {
                      if (ans.isCorrect === true)
                        cellClass = 'bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-bold';
                      else if (ans.isCorrect === false)
                        cellClass = 'bg-rose-500/20 border border-rose-400/30 text-rose-300 font-bold';
                      else cellClass = 'bg-sky-500/20 border border-sky-400/30 text-sky-200 font-medium';
                    }
                    return (
                      <td key={q.id} className="px-2 py-2 text-center">
                        <div className={`px-2 py-1.5 rounded-lg text-xs truncate max-w-[100px] mx-auto ${cellClass}`}>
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
    <div className="glass-card rounded-2xl overflow-hidden animate-fade-up">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-950/50 border-b border-indigo-500/20 text-xs font-bold uppercase tracking-wider text-slate-400">
            <th className="px-5 py-3.5">Activity</th>
            <th className="px-5 py-3.5 hidden sm:table-cell">Date</th>
            <th className="px-5 py-3.5 hidden md:table-cell">Participants</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-indigo-500/15 text-sm">
          {reports.map((rep) => (
            <tr key={rep.id} className="hover:bg-indigo-500/10 transition">
              <td className="px-5 py-4">
                <button
                  onClick={() => setSelectedReport(rep)}
                  className="font-bold text-white hover:text-cyan-300 text-left flex items-center gap-2 cursor-pointer transition"
                >
                  <BarChart2 className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>{rep.title}</span>
                </button>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 ml-6">
                  {rep.activityType}
                </span>
              </td>
              <td className="px-5 py-4 text-slate-400 hidden sm:table-cell">
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(rep.finishedAt || rep.createdAt).toLocaleDateString()}
                </span>
              </td>
              <td className="px-5 py-4 text-slate-300 hidden md:table-cell">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  {(rep.students || []).length} students
                </span>
              </td>
              <td className="px-5 py-4 text-right">
                <div className="inline-flex items-center gap-1">
                  <button
                    onClick={() => handleExcel(rep)}
                    title="Download Excel (.xlsx)"
                    className="p-2 rounded-lg hover:bg-emerald-500/20 text-emerald-400 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      exportReportToCsv(rep);
                      showToast('ดาวน์โหลดไฟล์ CSV แล้ว');
                    }}
                    title="Download CSV"
                    className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-cyan-300 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(rep.id)}
                    title="Delete Report"
                    className="p-2 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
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
