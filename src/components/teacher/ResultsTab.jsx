import React, { useState, useEffect } from 'react';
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
  Clock,
  UserX,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { exportReportToExcel } from './ReportsTab';
import { useToast } from '../ToastProvider';

const ICON_EMOJI = {
  rocket: '🚀',
  bear: '🐻',
  bee: '🐝',
  bicycle: '🚲',
  spaceship: '🛸',
  unicorn: '🦄',
};

function useCountdown(endsAt) {
  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    if (!endsAt) {
      setRemaining(null);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000));
      setRemaining(diff);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return remaining;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ResultsTab({
  roomState,
  onFinish,
  onSimulate,
  onSetQuestionIndex,
  onStartVote,
  onGoToLaunch,
  onOpenQr,
  onRemoveStudent,
  onRemoveDisconnected,
}) {
  const showToast = useToast();
  const [showNames, setShowNames] = useState(true);
  const [showAnswers, setShowAnswers] = useState(true);
  const [scoreMode, setScoreMode] = useState('PERCENT'); // 'PERCENT' | 'COUNT'
  const [spaceRaceView, setSpaceRaceView] = useState('RACE'); // 'RACE' | 'TABLE'
  const [inspectQuestionIdx, setInspectQuestionIdx] = useState(null);

  const activity = roomState?.activity;
  const students = roomState?.students || [];
  const remainingSec = useCountdown(activity?.endsAt);

  if (!activity) {
    return (
      <div className="glass-card rounded-2xl p-12 text-center animate-fade-up">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-400/25 text-cyan-300 flex items-center justify-center mx-auto mb-4">
          <Table className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-white font-display mb-2">No Active Mission</h3>
        <p className="text-sm text-slate-400 mb-6 max-w-md mx-auto">
          Launch a Quiz, Space Race, Exit Ticket, or Quick Question to monitor live student responses in real time.
        </p>
        <button
          onClick={onGoToLaunch}
          className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition cursor-pointer"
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

  const disconnectedCount = students.filter((s) => !s.connected).length;
  const cheatedStudents = students.filter((s) => (s.cheatCount || 0) > 0);
  const avgScore =
    students.length > 0
      ? Math.round(students.reduce((sum, s) => sum + (s.percentage || 0), 0) / students.length)
      : 0;
  const avgProgress =
    students.length > 0
      ? Math.round(students.reduce((sum, s) => sum + (s.progress || 0), 0) / students.length)
      : 0;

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

  const handleExportExcel = async () => {
    await exportReportToExcel({
      title: activity.title,
      roomCode: roomState.roomCode,
      createdAt: activity.startedAt,
      questions,
      students,
    });
    showToast('ดาวน์โหลดไฟล์ Excel (.xlsx) แล้ว');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Activity Bar */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              Live {activity.type.replace('_', ' ')}
            </span>
            {remainingSec !== null && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  remainingSec <= 60
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-300 animate-pulse'
                    : 'bg-cyan-500/15 border-cyan-400/30 text-cyan-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" /> {formatTime(remainingSec)}
              </span>
            )}
          </div>
          <h2 className="text-xl font-extrabold text-white mt-1.5 font-display">{activity.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenQr && (
            <button
              onClick={onOpenQr}
              className="px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm shadow-cyan-500/20"
              title="แสดง QR Code สำหรับการสอบรอบนี้"
            >
              <QrCode className="w-4 h-4" /> QR เข้าสอบ
            </button>
          )}

          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            title="ดาวน์โหลดผลสอบเป็นไฟล์ Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4" /> Excel
          </button>

          <button
            onClick={onSimulate}
            className="px-3.5 py-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 hover:bg-indigo-500/30 text-indigo-100 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            title="จำลองนักเรียนเข้ามาตอบเพื่อทดสอบ"
          >
            <Sparkles className="w-4 h-4 text-cyan-300" /> Simulate
          </button>

          <button
            onClick={onFinish}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Flag className="w-4 h-4" /> Finish
          </button>
        </div>
      </div>

      {/* Live Telemetry KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/15 text-cyan-300 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Students</p>
            <p className="text-lg font-extrabold text-white font-display">
              {students.filter((s) => s.connected).length}
              <span className="text-xs font-normal text-slate-400"> / {students.length}</span>
            </p>
          </div>
        </div>

        <div className="glass-card rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Class Avg</p>
            <p className="text-lg font-extrabold text-emerald-300 font-display">{avgScore}%</p>
          </div>
        </div>

        <div className="glass-card rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Progress</p>
            <p className="text-lg font-extrabold text-indigo-200 font-display">{avgProgress}%</p>
          </div>
        </div>

        <div className="glass-card rounded-xl px-4 py-3 flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              cheatedStudents.length > 0
                ? 'bg-rose-500/20 text-rose-400'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Tab Alerts</p>
            <p
              className={`text-lg font-extrabold font-display ${
                cheatedStudents.length > 0 ? 'text-rose-400' : 'text-slate-300'
              }`}
            >
              {cheatedStudents.length}
            </p>
          </div>
        </div>
      </div>

      {/* Anti-Cheat Alert Banner */}
      {cheatedStudents.length > 0 && (
        <div className="bg-rose-950/70 border border-rose-500/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-rose-200 text-xs font-bold">
          <span>
            ⚠️ แจ้งเตือนป้องกันการโกง: พบนักเรียนสลับแท็บ/ออกจากหน้าจอสอบ {cheatedStudents.length} คน
          </span>
          <span className="font-normal text-rose-300/80">
            เอาเมาส์ชี้ที่ป้าย ⚠️ ข้างชื่อเพื่อดูเวลาแต่ละครั้ง
          </span>
        </div>
      )}

      {/* Teacher Paced Controls */}
      {isTeacherPaced && (
        <div className="glass-card border-amber-400/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-amber-300 font-bold">
              Teacher Paced Mode
            </p>
            <p className="text-sm font-semibold text-white mt-0.5">
              Question {(activity.currentTeacherQuestionIndex || 0) + 1} of {questions.length}:{' '}
              <span className="text-slate-300 font-normal">
                {questions[activity.currentTeacherQuestionIndex || 0]?.question}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSetQuestionIndex((activity.currentTeacherQuestionIndex || 0) - 1)}
              disabled={(activity.currentTeacherQuestionIndex || 0) <= 0}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sm font-semibold text-white flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              onClick={() => onSetQuestionIndex((activity.currentTeacherQuestionIndex || 0) + 1)}
              disabled={(activity.currentTeacherQuestionIndex || 0) >= questions.length - 1}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-950 text-sm font-bold flex items-center gap-1 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== QUICK QUESTION: MC / TF ==================== */}
      {(isQuickMC || isQuickTF) && (
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">
              {questions[0]?.question || 'Live Poll Results'}
            </h3>
            <span className="text-xs font-bold text-cyan-300 uppercase">
              {students.filter((s) => s.answers?.[questions[0]?.id]).length} / {students.length} answered
            </span>
          </div>

          <div className="space-y-3.5">
            {(questions[0]?.choices || []).map((choice) => {
              const totalAnswered = students.filter((s) => s.answers?.[questions[0].id]).length;
              const count = students.filter(
                (s) => s.answers?.[questions[0].id]?.value === choice.id
              ).length;
              const pct = totalAnswered > 0 ? Math.round((count / totalAnswered) * 100) : 0;

              return (
                <div key={choice.id} className="space-y-1.5">
                  <div className="flex justify-between text-sm font-semibold">
                    <span className="text-white">{choice.text}</span>
                    <span className="text-cyan-300 font-mono">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-9 bg-slate-900/80 border border-indigo-500/20 rounded-xl overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500 rounded-xl"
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
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white">
                {questions[0]?.question || 'Short Answer Responses'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {students.filter((s) => s.answers?.[questions[0]?.id]).length} responses received
              </p>
            </div>
            {!activity.shortAnswerVote?.active && (
              <button
                onClick={onStartVote}
                className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Vote className="w-4 h-4" /> Start Vote
              </button>
            )}
          </div>

          {activity.shortAnswerVote?.active ? (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Live Class Voting Active
              </p>
              {activity.shortAnswerVote.options.map((opt, idx) => {
                const votes = Object.values(activity.shortAnswerVote.votes || {});
                const count = votes.filter((v) => v === idx).length;
                const pct = votes.length > 0 ? Math.round((count / votes.length) * 100) : 0;
                return (
                  <div key={idx} className="p-3.5 rounded-xl border border-indigo-500/25 bg-slate-900/60">
                    <div className="flex justify-between text-sm font-semibold mb-1.5 text-white">
                      <span>{opt}</span>
                      <span className="text-cyan-300 font-mono">
                        {count} votes ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-cyan-400 transition-all duration-500"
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
                    className="p-4 rounded-xl border border-indigo-500/25 bg-slate-900/60"
                  >
                    <p className="text-sm font-medium text-white">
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
            <div className="inline-flex rounded-xl glass-card p-1">
              <button
                onClick={() => setSpaceRaceView('RACE')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  spaceRaceView === 'RACE' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                <Rocket className="w-3.5 h-3.5" /> Race View
              </button>
              <button
                onClick={() => setSpaceRaceView('TABLE')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  spaceRaceView === 'TABLE' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                <Table className="w-3.5 h-3.5" /> Results Table
              </button>
            </div>
          </div>

          {spaceRaceView === 'RACE' && (
            <div className="glass-card rounded-2xl p-6 space-y-4">
              {(activity.spaceRace?.teams || []).map((team) => {
                const emoji = ICON_EMOJI[activity.spaceRace?.icon] || '🚀';
                return (
                  <div key={team.id} className="flex items-center gap-4">
                    <div className="w-24 shrink-0">
                      <span
                        className="inline-block w-full text-center py-1.5 px-2 rounded-xl text-xs font-bold text-white shadow-sm"
                        style={{ backgroundColor: team.color }}
                      >
                        {team.name}
                      </span>
                      <p className="text-[11px] text-slate-400 text-center mt-0.5">
                        {team.memberCount} {team.memberCount === 1 ? 'player' : 'players'}
                      </p>
                    </div>

                    <div className="flex-1 h-14 rounded-xl relative overflow-hidden bg-slate-950/80 border border-indigo-500/25 flex items-center px-3">
                      {/* Track dashed orbit line */}
                      <div className="absolute inset-x-4 top-1/2 border-t border-dashed border-indigo-400/25" />
                      {/* Thruster Glow Progress Fill */}
                      <div
                        className="absolute left-0 top-0 bottom-0 opacity-35 transition-all duration-700"
                        style={{
                          width: `${team.progress}%`,
                          background: `linear-gradient(90deg, transparent, ${team.color})`,
                        }}
                      />
                      {/* Moving Vessel */}
                      <div
                        className="relative z-10 text-2xl transition-all duration-700 animate-rocket-bob drop-shadow"
                        style={{
                          marginLeft: `calc(${Math.min(team.progress, 92)}%)`,
                        }}
                      >
                        {emoji}
                      </div>
                    </div>

                    <div className="w-12 text-right font-extrabold text-sm text-cyan-300 font-mono">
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
          <div className="glass-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setShowNames(!showNames)}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border cursor-pointer transition ${
                  showNames
                    ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                    : 'bg-slate-900/60 border-indigo-500/20 text-slate-400'
                }`}
              >
                {showNames ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                Show Names
              </button>

              <button
                onClick={() => setShowAnswers(!showAnswers)}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border cursor-pointer transition ${
                  showAnswers
                    ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                    : 'bg-slate-900/60 border-indigo-500/20 text-slate-400'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Show Answers
              </button>

              {disconnectedCount > 0 && onRemoveDisconnected && (
                <button
                  onClick={() => {
                    onRemoveDisconnected();
                    showToast(`ลบนักเรียนที่หลุดแล้ว ${disconnectedCount} คน`, 'info');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border bg-rose-500/15 border-rose-400/35 text-rose-200 hover:bg-rose-500/25 cursor-pointer transition"
                >
                  <UserX className="w-3.5 h-3.5" /> ลบคนที่หลุด ({disconnectedCount})
                </button>
              )}
            </div>

            <div className="inline-flex rounded-xl bg-slate-950/70 border border-indigo-500/20 p-0.5 text-xs font-bold">
              <button
                onClick={() => setScoreMode('PERCENT')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  scoreMode === 'PERCENT' ? 'bg-cyan-400 text-slate-950' : 'text-slate-400'
                }`}
              >
                Score %
              </button>
              <button
                onClick={() => setScoreMode('COUNT')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  scoreMode === 'COUNT' ? 'bg-cyan-400 text-slate-950' : 'text-slate-400'
                }`}
              >
                Score #
              </button>
            </div>
          </div>

          {/* Matrix */}
          <div className="glass-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950/70 border-b border-indigo-500/20 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3 min-w-[200px] sticky left-0 bg-[#0B1128] z-10">
                    Name
                  </th>
                  <th className="px-3 py-3 text-center min-w-[82px]">
                    {scoreMode === 'PERCENT' ? 'Score %' : 'Score #'}
                  </th>
                  {questions.map((q, idx) => (
                    <th key={q.id} className="px-2 py-2.5 text-center min-w-[72px]">
                      <button
                        onClick={() => setInspectQuestionIdx(idx)}
                        className="w-full py-1 px-2 rounded-lg hover:bg-cyan-500/15 text-cyan-300 font-extrabold transition cursor-pointer"
                        title="คลิกเพื่อดูสถิติรายข้อ"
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
              <tbody className="divide-y divide-indigo-500/15">
                {students.map((s, sIdx) => (
                  <tr key={s.id} className="hover:bg-indigo-500/10 transition">
                    <td className="px-4 py-3 font-semibold text-white sticky left-0 bg-[#0F1630]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              s.connected ? 'bg-emerald-400 shadow-xs shadow-emerald-400' : 'bg-slate-600'
                            }`}
                            title={s.connected ? 'ออนไลน์' : 'หลุดการเชื่อมต่อ'}
                          />
                          <span className="truncate">{showNames ? s.name : `Student ${sIdx + 1}`}</span>
                          {(s.cheatCount || 0) > 0 && (
                            <span
                              className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/35 text-rose-300 text-[10px] font-extrabold shrink-0"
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
                            onClick={() => {
                              onRemoveStudent(s.id);
                              showToast(`ลบ ${s.name} ออกจากรอบสอบแล้ว`, 'info');
                            }}
                            title="ลบนักเรียนคนนี้ออกจากรอบสอบ"
                            className="p-1 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-cyan-300 font-mono">
                      {scoreMode === 'PERCENT'
                        ? `${s.percentage}%`
                        : `${s.score}/${s.gradableTotal}`}
                    </td>
                    {questions.map((q) => {
                      const ans = s.answers?.[q.id];
                      let cellStyle = 'bg-slate-900/70 text-slate-600';
                      if (ans) {
                        if (ans.isCorrect === true)
                          cellStyle = 'bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-bold';
                        else if (ans.isCorrect === false)
                          cellStyle = 'bg-rose-500/25 border border-rose-400/40 text-rose-200 font-bold';
                        else cellStyle = 'bg-sky-500/20 border border-sky-400/30 text-sky-200 font-medium';
                      }
                      return (
                        <td key={q.id} className="px-1.5 py-2 text-center">
                          <div
                            className={`px-2 py-1.5 rounded-lg text-xs truncate max-w-[90px] mx-auto ${cellStyle}`}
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
                    <td colSpan={questions.length + 2} className="px-5 py-12 text-center text-slate-400">
                      กำลังรอนักเรียนเข้าห้อง{' '}
                      <span className="font-mono font-bold text-cyan-300">{roomState.roomCode}</span>...
                      กดปุ่ม <strong className="text-white">QR เข้าสอบ</strong> เพื่อให้นักเรียนสแกนได้เลย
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F1630] border border-indigo-400/30 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-fade-up">
            <div className="px-6 py-4 border-b border-indigo-500/20 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-display">
                Question #{inspectQuestionIdx + 1} Breakdown
              </h3>
              <button
                onClick={() => setInspectQuestionIdx(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="font-semibold text-white leading-relaxed">{inspectedQuestion.question}</p>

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
                        className={`p-3 rounded-xl border ${
                          c.isCorrect
                            ? 'border-emerald-400/40 bg-emerald-500/15'
                            : 'border-indigo-500/20 bg-slate-900/50'
                        }`}
                      >
                        <div className="flex justify-between text-sm font-semibold mb-1.5 text-slate-100">
                          <span>
                            {inspectedQuestion.type === 'MC'
                              ? `${String.fromCharCode(65 + cIdx)}. `
                              : ''}
                            {c.text}
                            {c.isCorrect && ' ✓'}
                          </span>
                          <span className="font-mono text-cyan-300 shrink-0 ml-2">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${c.isCorrect ? 'bg-emerald-400' : 'bg-indigo-400'}`}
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
                        className="p-3 rounded-xl bg-slate-900/70 border border-indigo-500/20 text-sm flex justify-between text-slate-200"
                      >
                        <span>{s.answers[inspectedQuestion.id].text}</span>
                        {showNames && <span className="text-xs text-slate-400 ml-3">{s.name}</span>}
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
