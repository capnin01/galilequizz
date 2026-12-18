import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  CheckCircle2,
  Rocket,
  Table,
  Users,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Vote,
  X,
  Flag,
  QrCode,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';
import { exportReportToExcel } from './ReportsTab';

const ICON_EMOJI = {
  rocket: '🚀',
  bear: '🐻',
  bee: '🐝',
  bicycle: '🚲',
  spaceship: '🛸',
  unicorn: '🦄',
};

export default function ResultsTab({
  roomState,
  onFinish,
  onSimulate,
  onSetQuestionIndex,
  onStartVote,
  onGoToLaunch,
  onOpenQr,
  onRemoveStudent,
}) {
  const [showNames, setShowNames] = useState(true);
  const [showAnswers, setShowAnswers] = useState(true);
  const [scoreMode, setScoreMode] = useState('PERCENT'); // 'PERCENT' | 'COUNT'
  const [spaceRaceView, setSpaceRaceView] = useState('RACE'); // 'RACE' | 'TABLE'
  const [inspectQuestionIdx, setInspectQuestionIdx] = useState(null);

  const activity = roomState?.activity;
  const students = roomState?.students || [];

  if (!activity) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
          <Table className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-[#2B3A42] mb-2">No Active Activity</h3>
        <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
          Launch a Quiz, Space Race, Exit Ticket, or Quick Question to see live student responses appear here in real time.
        </p>
        <button
          onClick={onGoToLaunch}
          className="px-6 py-2.5 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white font-bold text-sm transition cursor-pointer"
        >
          Go to Launch
        </button>
      </div>
    );
  }

  const questions = activity.questions || [];
  const isSpaceRace = activity.type === 'SPACE_RACE';
  const isQuickMC = activity.type === 'QUICK_MC';
  const isQuickTF = activity.type === 'QUICK_TF';
  const isQuickSA = activity.type === 'QUICK_SA';
  const isTeacherPaced = activity.settings?.deliveryMethod === 'TEACHER_PACED';

  // Compute class % per question
  const questionStats = questions.map((q) => {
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
    return { answered, correct, pct };
  });

  const inspectedQuestion =
    inspectQuestionIdx !== null ? questions[inspectQuestionIdx] : null;

  return (
    <div className="space-y-5">
      {/* Top Activity Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-orange-50 text-[#F26522]">
              <span className="w-2 h-2 rounded-full bg-[#F26522] animate-pulse" />
              Live {activity.type.replace('_', ' ')}
            </span>
            <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> {students.length} students
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#2B3A42] mt-1">{activity.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenQr && (
            <button
              onClick={onOpenQr}
              className="px-3.5 py-2 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              title="แสดง QR Code สำหรับการสอบรอบนี้"
            >
              <QrCode className="w-4 h-4" /> QR เข้าสอบ
            </button>
          )}

          <button
            onClick={() =>
              exportReportToExcel({
                title: activity.title,
                roomCode: roomState.roomCode,
                createdAt: activity.startedAt,
                questions,
                students,
              })
            }
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            title="ดาวน์โหลดผลสอบเป็นไฟล์ Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4" /> Excel
          </button>

          <button
            onClick={onSimulate}
            className="px-3.5 py-2 rounded-lg bg-[#E6F4F5] hover:bg-[#d1ebed] text-[#007A87] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            title="Add simulated students & responses to preview live results"
          >
            <Sparkles className="w-4 h-4" /> Simulate Students
          </button>

          <button
            onClick={onFinish}
            className="px-5 py-2 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Flag className="w-4 h-4" /> Finish
          </button>
        </div>
      </div>

      {/* Anti-Cheat Alert Banner */}
      {students.some((s) => (s.cheatCount || 0) > 0) && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-rose-800 text-xs font-bold">
          <span>
            ⚠️ แจ้งเตือนป้องกันการโกง: พบนักเรียนสลับแท็บ/ออกจากหน้าจอสอบ{' '}
            {students.filter((s) => (s.cheatCount || 0) > 0).length} คน
          </span>
          <span className="font-normal text-rose-600">
            ดูจำนวนครั้งได้ที่แถบสีแดงข้างชื่อนักเรียนในตาราง
          </span>
        </div>
      )}

      {/* Teacher Paced Controls */}
      {isTeacherPaced && (
        <div className="bg-[#2B3A42] text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-300 font-bold">
              Teacher Paced Mode
            </p>
            <p className="text-sm font-semibold">
              Question {(activity.currentTeacherQuestionIndex || 0) + 1} of {questions.length}:{' '}
              <span className="text-slate-200 font-normal">
                {questions[activity.currentTeacherQuestionIndex || 0]?.question}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSetQuestionIndex((activity.currentTeacherQuestionIndex || 0) - 1)}
              disabled={(activity.currentTeacherQuestionIndex || 0) <= 0}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sm font-semibold flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              onClick={() => onSetQuestionIndex((activity.currentTeacherQuestionIndex || 0) + 1)}
              disabled={(activity.currentTeacherQuestionIndex || 0) >= questions.length - 1}
              className="px-3 py-1.5 rounded-lg bg-[#F26522] hover:bg-[#D95416] disabled:opacity-30 text-sm font-bold flex items-center gap-1 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== QUICK QUESTION: MC / TF ==================== */}
      {(isQuickMC || isQuickTF) && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#2B3A42]">
              {questions[0]?.question || 'Live Poll Results'}
            </h3>
            <span className="text-xs font-bold text-slate-400 uppercase">
              {students.filter((s) => s.answers?.[questions[0]?.id]).length} / {students.length} answered
            </span>
          </div>

          <div className="space-y-3">
            {(questions[0]?.choices || []).map((choice) => {
              const totalAnswered = students.filter((s) => s.answers?.[questions[0].id]).length;
              const count = students.filter(
                (s) => s.answers?.[questions[0].id]?.value === choice.id
              ).length;
              const pct = totalAnswered > 0 ? Math.round((count / totalAnswered) * 100) : 0;

              return (
                <div key={choice.id} className="space-y-1">
                  <div className="flex justify-between text-sm font-semibold">
                    <span className="text-[#2B3A42]">{choice.text}</span>
                    <span className="text-[#007A87]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-8 bg-slate-100 rounded-lg overflow-hidden">
                    <div
                      className="h-full bg-[#007A87] transition-all duration-500 rounded-lg"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== QUICK QUESTION: SHORT ANSWER ==================== */}
      {isQuickSA && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#2B3A42]">
                {questions[0]?.question || 'Short Answer Responses'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {students.filter((s) => s.answers?.[questions[0]?.id]).length} responses received
              </p>
            </div>
            {!activity.shortAnswerVote?.active && (
              <button
                onClick={onStartVote}
                className="px-4 py-2 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Vote className="w-4 h-4" /> Start Vote
              </button>
            )}
          </div>

          {activity.shortAnswerVote?.active ? (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#F26522]">
                Live Class Voting Active
              </p>
              {activity.shortAnswerVote.options.map((opt, idx) => {
                const votes = Object.values(activity.shortAnswerVote.votes || {});
                const count = votes.filter((v) => v === idx).length;
                const pct = votes.length > 0 ? Math.round((count / votes.length) * 100) : 0;
                return (
                  <div key={idx} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="flex justify-between text-sm font-semibold mb-1.5">
                      <span>{opt}</span>
                      <span className="text-[#007A87]">
                        {count} votes ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#F26522] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {students
                .filter((s) => s.answers?.[questions[0]?.id])
                .map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <p className="text-sm font-medium text-[#2B3A42]">
                      &ldquo;{s.answers[questions[0].id].text}&rdquo;
                    </p>
                    {showNames && (
                      <p className="text-xs font-semibold text-slate-400 mt-2">— {s.name}</p>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== SPACE RACE VIEW ==================== */}
      {isSpaceRace && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <div className="inline-flex rounded-lg bg-white border border-slate-200 p-1">
              <button
                onClick={() => setSpaceRaceView('RACE')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  spaceRaceView === 'RACE' ? 'bg-[#007A87] text-white' : 'text-slate-600'
                }`}
              >
                <Rocket className="w-3.5 h-3.5" /> Race View
              </button>
              <button
                onClick={() => setSpaceRaceView('TABLE')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  spaceRaceView === 'TABLE' ? 'bg-[#007A87] text-white' : 'text-slate-600'
                }`}
              >
                <Table className="w-3.5 h-3.5" /> Results Table
              </button>
            </div>
          </div>

          {spaceRaceView === 'RACE' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              {(activity.spaceRace?.teams || []).map((team) => {
                const emoji = ICON_EMOJI[activity.spaceRace?.icon] || '🚀';
                return (
                  <div key={team.id} className="flex items-center gap-4">
                    <div className="w-24 shrink-0">
                      <span
                        className="inline-block w-full text-center py-1.5 px-2 rounded-lg text-xs font-bold text-white"
                        style={{ backgroundColor: team.color }}
                      >
                        {team.name}
                      </span>
                      <p className="text-[11px] text-slate-400 text-center mt-0.5">
                        {team.memberCount} {team.memberCount === 1 ? 'player' : 'players'}
                      </p>
                    </div>

                    <div
                      className="flex-1 h-12 rounded-xl relative overflow-hidden border border-slate-200 flex items-center px-3"
                      style={{ backgroundColor: team.bg }}
                    >
                      {/* Track dashed line */}
                      <div className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-slate-300/70" />
                      {/* Progress Fill */}
                      <div
                        className="absolute left-0 top-0 bottom-0 opacity-20 transition-all duration-700"
                        style={{ width: `${team.progress}%`, backgroundColor: team.color }}
                      />
                      {/* Moving Icon */}
                      <div
                        className="relative z-10 text-2xl transition-all duration-700 animate-rocket-bob"
                        style={{
                          marginLeft: `calc(${Math.min(team.progress, 92)}% )`,
                        }}
                      >
                        {emoji}
                      </div>
                    </div>

                    <div className="w-12 text-right font-extrabold text-sm text-[#2B3A42]">
                      {team.progress}%
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== LIVE RESULTS MATRIX TABLE ==================== */}
      {(!isQuickMC && !isQuickTF && !isQuickSA && (!isSpaceRace || spaceRaceView === 'TABLE')) && (
        <div className="space-y-3">
          {/* Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => setShowNames(!showNames)}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer transition ${
                  showNames
                    ? 'bg-[#E6F4F5] border-[#007A87]/30 text-[#007A87]'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                {showNames ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                Show Names
              </button>

              <button
                onClick={() => setShowAnswers(!showAnswers)}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer transition ${
                  showAnswers
                    ? 'bg-[#E6F4F5] border-[#007A87]/30 text-[#007A87]'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Show Answers
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
              <button
                onClick={() => setScoreMode('PERCENT')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  scoreMode === 'PERCENT' ? 'bg-white text-[#2B3A42] shadow-xs' : 'text-slate-500'
                }`}
              >
                Score %
              </button>
              <button
                onClick={() => setScoreMode('COUNT')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  scoreMode === 'COUNT' ? 'bg-white text-[#2B3A42] shadow-xs' : 'text-slate-500'
                }`}
              >
                Score #
              </button>
            </div>
          </div>

          {/* Matrix */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 min-w-[170px] sticky left-0 bg-slate-50 z-10">
                    Name
                  </th>
                  <th className="px-3 py-3 text-center min-w-[80px]">
                    {scoreMode === 'PERCENT' ? 'Score %' : 'Score #'}
                  </th>
                  {questions.map((q, idx) => (
                    <th key={q.id} className="px-2 py-2.5 text-center min-w-[72px]">
                      <button
                        onClick={() => setInspectQuestionIdx(idx)}
                        className="w-full py-1 px-2 rounded hover:bg-[#E6F4F5] text-[#007A87] font-extrabold transition cursor-pointer"
                        title="Click to inspect question breakdown"
                      >
                        <div>#{idx + 1}</div>
                        <div className="text-[10px] font-semibold text-slate-400">
                          {questionStats[idx]?.pct ?? 0}%
                        </div>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s, sIdx) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-[#2B3A42] sticky left-0 bg-white">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              s.connected ? 'bg-[#2ECC71]' : 'bg-slate-300'
                            }`}
                            title={s.connected ? 'ออนไลน์' : 'หลุดการเชื่อมต่อ'}
                          />
                          <span className="truncate">{showNames ? s.name : `Student ${sIdx + 1}`}</span>
                          {(s.cheatCount || 0) > 0 && (
                            <span
                              className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-extrabold shrink-0"
                              title={(s.cheatEvents || [])
                                .map(
                                  (ev) =>
                                    `${new Date(ev.timestamp).toLocaleTimeString()} - ${ev.detail}`
                                )
                                .join('\n')}
                            >
                              ⚠️ {s.cheatCount}
                            </span>
                          )}
                        </div>
                        {onRemoveStudent && (
                          <button
                            onClick={() => onRemoveStudent(s.id)}
                            title="ลบนักเรียนคนนี้ออกจากรอบสอบ"
                            className="p-1 rounded hover:bg-red-50 text-slate-300 hover:text-red-500 transition shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-[#007A87]">
                      {scoreMode === 'PERCENT'
                        ? `${s.percentage}%`
                        : `${s.score}/${s.gradableTotal}`}
                    </td>
                    {questions.map((q) => {
                      const ans = s.answers?.[q.id];
                      let cellStyle = 'bg-slate-100 text-slate-400';
                      if (ans) {
                        if (ans.isCorrect === true)
                          cellStyle = 'bg-[#2ECC71] text-white font-bold';
                        else if (ans.isCorrect === false)
                          cellStyle = 'bg-[#E74C3C] text-white font-bold';
                        else cellStyle = 'bg-[#3498DB]/15 text-sky-800 font-medium';
                      }
                      return (
                        <td key={q.id} className="px-1.5 py-2 text-center">
                          <div
                            className={`px-2 py-1.5 rounded-md text-xs truncate max-w-[90px] mx-auto ${cellStyle}`}
                            title={ans?.text || ''}
                          >
                            {ans ? (showAnswers ? ans.label || ans.text : '✓') : '—'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan={questions.length + 2} className="px-5 py-10 text-center text-slate-400">
                      Waiting for students to join room <span className="font-mono font-bold text-[#007A87]">{roomState.roomCode}</span>...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Question Detail Modal */}
      {inspectedQuestion && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2B3A42]">
                Question #{inspectQuestionIdx + 1} Breakdown
              </h3>
              <button
                onClick={() => setInspectQuestionIdx(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="font-semibold text-[#2B3A42]">{inspectedQuestion.question}</p>

              {(inspectedQuestion.type === 'MC' || inspectedQuestion.type === 'TF') && (
                <div className="space-y-2.5">
                  {(inspectedQuestion.choices || []).map((c, cIdx) => {
                    const count = students.filter(
                      (s) => s.answers?.[inspectedQuestion.id]?.value === c.id
                    ).length;
                    const total = students.filter(
                      (s) => s.answers?.[inspectedQuestion.id]
                    ).length;
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;

                    return (
                      <div
                        key={c.id}
                        className={`p-3 rounded-lg border ${
                          c.isCorrect
                            ? 'border-[#2ECC71] bg-emerald-50/60'
                            : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <div className="flex justify-between text-sm font-semibold mb-1">
                          <span>
                            {inspectedQuestion.type === 'MC'
                              ? `${String.fromCharCode(65 + cIdx)}. `
                              : ''}
                            {c.text}
                            {c.isCorrect && ' ✓'}
                          </span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${c.isCorrect ? 'bg-[#2ECC71]' : 'bg-slate-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {inspectedQuestion.type === 'SA' && (
                <div className="space-y-2">
                  {students
                    .filter((s) => s.answers?.[inspectedQuestion.id])
                    .map((s) => (
                      <div
                        key={s.id}
                        className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm flex justify-between"
                      >
                        <span>{s.answers[inspectedQuestion.id].text}</span>
                        {showNames && <span className="text-xs text-slate-400">{s.name}</span>}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
