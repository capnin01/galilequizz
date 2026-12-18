import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  LogOut,
  Trophy,
  Send,
  Vote,
  Clock,
  Wifi,
  WifiOff,
} from 'lucide-react';
import SocrativeLogo from '../components/SocrativeLogo';
import { socket } from '../lib/socket';
import { apiRequest } from '../lib/api';

function getOrCreateStudentId() {
  let id = sessionStorage.getItem('soc_student_id');
  if (!id) {
    id = 'stu-' + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem('soc_student_id', id);
  }
  return id;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function StudentView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRoom = (searchParams.get('room') || '').toUpperCase();
  const sessionToken = (searchParams.get('session') || '').toUpperCase();

  const [roomCode, setRoomCode] = useState(initialRoom || 'SOCRATIVE1');
  const [studentName, setStudentName] = useState(
    sessionStorage.getItem('soc_student_name') || ''
  );
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState('');
  const [wsConnected, setWsConnected] = useState(socket.connected);

  const [studentState, setStudentState] = useState(null);
  const [activity, setActivity] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [shortInput, setShortInput] = useState('');
  const [votedIndex, setVotedIndex] = useState(null);
  const [cheatCount, setCheatCount] = useState(0);
  const [showCheatBanner, setShowCheatBanner] = useState(false);
  const [draftChoices, setDraftChoices] = useState({});
  const [remainingSec, setRemainingSec] = useState(null);

  const studentId = getOrCreateStudentId();
  const autoFinishedRef = useRef(false);

  useEffect(() => {
    const onConn = () => setWsConnected(true);
    const onDisc = () => setWsConnected(false);
    socket.on('connect', onConn);
    socket.on('disconnect', onDisc);
    return () => {
      socket.off('connect', onConn);
      socket.off('disconnect', onDisc);
    };
  }, []);

  useEffect(() => {
    const handleUpdate = (payload) => {
      setStudentState(payload.student);
      setActivity((prev) => {
        const nextAct = payload.activity;
        if (!nextAct) {
          setCurrentIdx(0);
          setShortInput('');
          setVotedIndex(null);
          setCheatCount(0);
          setShowCheatBanner(false);
          setDraftChoices({});
          autoFinishedRef.current = false;
        } else if (prev?.id !== nextAct.id) {
          const savedIdx = Number(sessionStorage.getItem(`soc_idx_${nextAct.id}`));
          if (!Number.isNaN(savedIdx) && savedIdx >= 0 && savedIdx < (nextAct.questions?.length || 1)) {
            setCurrentIdx(savedIdx);
          } else {
            setCurrentIdx(0);
          }
          autoFinishedRef.current = false;
        }
        return nextAct;
      });
    };

    const handleError = ({ message }) => {
      setError(message);
      setJoined(false);
    };

    const handleKicked = () => {
      sessionStorage.removeItem('soc_student_name');
      setError('คุณถูกนำออกจากห้องสอบโดยผู้สอน');
      setJoined(false);
      setActivity(null);
    };

    socket.on('room:student-update', handleUpdate);
    socket.on('student:error', handleError);
    socket.on('student:kicked', handleKicked);

    return () => {
      socket.off('room:student-update', handleUpdate);
      socket.off('student:error', handleError);
      socket.off('student:kicked', handleKicked);
    };
  }, []);

  // Persist currentIdx per activity so refreshing mid-exam keeps the student's place
  useEffect(() => {
    if (activity?.id) {
      sessionStorage.setItem(`soc_idx_${activity.id}`, String(currentIdx));
    }
  }, [activity?.id, currentIdx]);

  // Re-join room automatically if socket reconnects
  useEffect(() => {
    if (!joined) return;
    const handleReconnect = () => {
      socket.emit('student:join-room', {
        roomCode: roomCode.trim().toUpperCase(),
        studentId,
        name: studentName.trim(),
        sessionToken: sessionToken || undefined,
      });
    };
    socket.on('connect', handleReconnect);
    return () => socket.off('connect', handleReconnect);
  }, [joined, roomCode, studentId, studentName, sessionToken]);

  // Auto-rejoin only on initial page load if name was already submitted in sessionStorage
  useEffect(() => {
    const savedName = sessionStorage.getItem('soc_student_name');
    if (initialRoom && savedName) {
      socket.emit('student:join-room', {
        roomCode: initialRoom,
        studentId,
        name: savedName,
        sessionToken: sessionToken || undefined,
      });
      setJoined(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Anti-cheat: count only when leaving the exam tab/window (never when returning)
  useEffect(() => {
    if (!joined || !activity || studentState?.finished) return;
    let isAway = false;
    let lastReport = 0;

    const reportLeave = (detail) => {
      if (isAway) return;
      const now = Date.now();
      if (now - lastReport < 800) return;
      isAway = true;
      lastReport = now;
      setCheatCount((c) => c + 1);
      setShowCheatBanner(true);
      socket.emit('student:cheat-event', {
        roomCode: roomCode.trim().toUpperCase(),
        studentId,
        type: 'TAB_SWITCH',
        detail,
      });
    };

    const onVisibility = () => {
      if (document.hidden) {
        reportLeave('สลับแท็บหรือพับหน้าต่างเบราว์เซอร์');
      } else {
        isAway = false;
      }
    };
    const onBlur = () => {
      reportLeave('ออกจากหน้าต่างข้อสอบ');
    };
    const onFocus = () => {
      isAway = false;
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [joined, activity, studentState?.finished, roomCode, studentId]);

  // Auto-hide cheat warning banner after 4 seconds
  useEffect(() => {
    if (!showCheatBanner) return;
    const timer = setTimeout(() => setShowCheatBanner(false), 4000);
    return () => clearTimeout(timer);
  }, [showCheatBanner, cheatCount]);

  // Synchronized Exam Countdown Timer + auto-finish when time hits 0
  useEffect(() => {
    if (!activity?.endsAt || studentState?.finished) {
      setRemainingSec(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(activity.endsAt).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0 && !autoFinishedRef.current) {
        autoFinishedRef.current = true;
        // Submit any unsent drafts before auto-finishing
        Object.entries(draftChoices).forEach(([qId, d]) => {
          if (d) {
            socket.emit('student:submit-answer', {
              roomCode: roomCode.trim().toUpperCase(),
              studentId,
              questionId: qId,
              answerValue: d.value,
              answerLabel: d.label,
              answerText: d.text,
            });
          }
        });
        socket.emit('student:finish-quiz', {
          roomCode: roomCode.trim().toUpperCase(),
          studentId,
        });
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activity?.endsAt, studentState?.finished, draftChoices, roomCode, studentId]);

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const code = roomCode.trim().toUpperCase();
    const name = studentName.trim();
    if (!code || !name) {
      setError('กรุณากรอกทั้งชื่อห้องและชื่อของคุณ');
      return;
    }
    try {
      await apiRequest(`/api/rooms/${encodeURIComponent(code)}/status`);
      sessionStorage.setItem('soc_student_name', name);
      socket.emit('student:join-room', {
        roomCode: code,
        studentId,
        name,
        sessionToken: sessionToken || undefined,
      });
      setJoined(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLeave = () => {
    sessionStorage.removeItem('soc_student_name');
    setJoined(false);
    setActivity(null);
    navigate('/');
  };

  const submitAnswer = (questionId, value, label, text) => {
    socket.emit('student:submit-answer', {
      roomCode: roomCode.trim().toUpperCase(),
      studentId,
      questionId,
      answerValue: value,
      answerLabel: label,
      answerText: text,
    });
  };

  const handleFinishQuiz = () => {
    socket.emit('student:finish-quiz', {
      roomCode: roomCode.trim().toUpperCase(),
      studentId,
    });
  };

  // ==================== JOIN FORM ====================
  if (!joined) {
    return (
      <div className="min-h-screen space-bg flex flex-col text-slate-100">
        <header className="bg-[#0A0F24]/90 backdrop-blur-xl border-b border-indigo-500/25 text-white px-6 py-4 flex items-center justify-between">
          <SocrativeLogo light />
          <button
            onClick={() => navigate('/')}
            className="text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer"
          >
            Back
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <form
            onSubmit={handleJoinSubmit}
            className="glass-card rounded-2xl max-w-md w-full p-8 space-y-5 animate-fade-up"
          >
            <div className="text-center">
              <h1 className="text-2xl font-extrabold text-white font-display">Join GalileQuizz</h1>
              <p className="text-sm text-slate-400 mt-1">
                กรอกรหัสห้องและชื่อ-นามสกุลเพื่อเข้าสู่ห้องสอบ
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Room Name
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="SOCRATIVE1"
                className="w-full px-4 py-2.5 rounded-xl cosmic-input font-mono font-bold uppercase text-center tracking-widest"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Enter Your Name
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="เช่น ด.ช. กาลิเลโอ ม.5/1"
                className="w-full px-4 py-2.5 rounded-xl cosmic-input text-sm font-medium"
                autoFocus
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-base transition cursor-pointer shadow-lg shadow-cyan-500/20"
            >
              Done
            </button>
          </form>
        </main>
      </div>
    );
  }

  const questions = activity?.questions || [];
  const isTeacherPaced = activity?.settings?.deliveryMethod === 'TEACHER_PACED';
  const isInstant = activity?.settings?.deliveryMethod === 'INSTANT_FEEDBACK';
  const activeIdx = isTeacherPaced ? activity?.currentTeacherQuestionIndex || 0 : currentIdx;
  const currentQ = questions[activeIdx];
  const myAnswers = studentState?.answers || {};
  const myTeam = activity?.spaceRace?.teams?.find((t) => t.id === studentState?.teamId);

  const progressPct =
    questions.length > 0 ? Math.round(((activeIdx + 1) / questions.length) * 100) : 0;

  return (
    <div className="min-h-screen space-bg flex flex-col text-slate-100">
      {/* Student Top Header */}
      <header className="bg-[#0A0F24]/90 backdrop-blur-xl border-b border-indigo-500/25 text-white px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-lg sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <SocrativeLogo light showText={false} />
          <div>
            <p className="text-[11px] text-cyan-300 font-mono font-bold uppercase tracking-wider">
              {roomCode}
            </p>
            <p className="text-sm font-bold leading-tight text-white">
              {studentState?.name || studentName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {remainingSec !== null && !studentState?.finished && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${
                remainingSec <= 60
                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-200 animate-pulse'
                  : 'bg-cyan-500/15 border-cyan-400/30 text-cyan-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> {formatTime(remainingSec)}
            </span>
          )}

          {myTeam && (
            <span
              className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-xs"
              style={{ backgroundColor: myTeam.color }}
            >
              Team {myTeam.name}
            </span>
          )}

          <span
            className={`w-2.5 h-2.5 rounded-full ${
              wsConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
            }`}
            title={wsConnected ? 'Connected' : 'Reconnecting...'}
          >
            {wsConnected ? (
              <Wifi className="w-0 h-0 opacity-0" />
            ) : (
              <WifiOff className="w-0 h-0 opacity-0" />
            )}
          </span>

          <button
            onClick={handleLeave}
            className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
            title="Leave Room"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Student Body */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {/* WAITING SCREEN */}
        {!activity && (
          <div className="text-center max-w-md mx-auto py-12 animate-fade-up">
            <div className="relative w-24 h-24 mx-auto mb-8 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-cyan-400/25 animate-pulse-ring" />
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 text-white flex items-center justify-center shadow-lg shadow-cyan-500/30">
                <SocrativeLogo light showText={false} />
              </div>
            </div>
            <h2 className="text-2xl font-extrabold text-white font-display mb-2">
              Waiting for the next mission...
            </h2>
            <p className="text-sm text-slate-400">
              คุณอยู่ในห้อง <span className="font-mono font-bold text-cyan-300">{roomCode}</span>{' '}
              หน้าจอจะอัปเดตอัตโนมัติทันทีที่ผู้สอนเริ่มกิจกรรม
            </p>
          </div>
        )}

        {/* SPACE RACE: TEAM CHOICE */}
        {activity?.type === 'SPACE_RACE' &&
          !activity.spaceRace?.autoAssign &&
          !studentState?.teamId && (
            <div className="glass-card rounded-2xl max-w-lg w-full p-8 text-center animate-fade-up">
              <h2 className="text-2xl font-extrabold text-white font-display mb-2">
                Choose Your Team
              </h2>
              <p className="text-sm text-slate-400 mb-6">
                เลือกสีทีมของคุณเพื่อเข้าร่วมการแข่งขัน Space Race!
              </p>
              <div className="grid grid-cols-2 gap-3">
                {activity.spaceRace.teams.map((t) => (
                  <button
                    key={t.id}
                    onClick={() =>
                      socket.emit('student:select-team', {
                        roomCode: roomCode.trim().toUpperCase(),
                        studentId,
                        teamId: t.id,
                      })
                    }
                    className="py-3.5 px-4 rounded-xl text-white font-bold text-sm shadow-md hover:opacity-90 transition cursor-pointer"
                    style={{ backgroundColor: t.color }}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          )}

        {/* SHORT ANSWER VOTE SCREEN */}
        {activity?.type === 'QUICK_SA' && activity.shortAnswerVote?.active && (
          <div className="glass-card rounded-2xl max-w-xl w-full p-6 sm:p-8 space-y-5 animate-fade-up">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
              <Vote className="w-4 h-4" /> Class Vote
            </div>
            <h2 className="text-xl font-bold text-white">โหวตคำตอบที่ดีที่สุด:</h2>
            <div className="space-y-2.5">
              {activity.shortAnswerVote.options.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setVotedIndex(idx);
                    socket.emit('student:submit-vote', {
                      roomCode: roomCode.trim().toUpperCase(),
                      studentId,
                      optionIndex: idx,
                    });
                  }}
                  className={`w-full p-4 rounded-xl border text-left font-medium text-sm transition cursor-pointer ${
                    votedIndex === idx
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 font-bold'
                      : 'border-indigo-500/25 bg-slate-900/50 hover:border-cyan-400/50 text-slate-200'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FINISHED SUMMARY SCREEN */}
        {activity && studentState?.finished && (
          <div className="glass-card rounded-2xl max-w-md w-full p-8 text-center animate-fade-up">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-white font-display mb-2">
              Mission Complete!
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              ส่งคำตอบครบเรียบร้อยแล้ว กรุณารอผู้สอนเริ่มกิจกรรมถัดไป
            </p>
            {activity.settings?.showFinalScore !== false && (
              <div className="bg-slate-950/70 rounded-2xl p-5 border border-indigo-500/25">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Your Score
                </p>
                <p className="text-4xl font-extrabold text-cyan-300 font-display mt-1">
                  {Object.values(myAnswers).filter((a) => a.isCorrect === true).length} /{' '}
                  {questions.length}
                </p>
              </div>
            )}
          </div>
        )}

        {/* ACTIVE QUESTION PLAYER */}
        {activity &&
          !studentState?.finished &&
          !(activity.type === 'SPACE_RACE' && !activity.spaceRace?.autoAssign && !studentState?.teamId) &&
          !(activity.type === 'QUICK_SA' && activity.shortAnswerVote?.active) &&
          currentQ && (
            <div
              onCopy={(e) => e.preventDefault()}
              onCut={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              className="glass-card rounded-2xl max-w-2xl w-full overflow-hidden select-none animate-fade-up"
            >
              {/* Sleek Animated Progress Bar (no question numbers) */}
              <div className="h-1.5 bg-slate-900 w-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-amber-400 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Question Header */}
              <div className="bg-slate-950/50 border-b border-indigo-500/20 px-6 py-3.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  {activity.title}
                </span>
              </div>

              {/* Auto-hiding Anti-Cheat Toast Banner (4s) */}
              {showCheatBanner && (
                <div className="bg-rose-950/90 border-b border-rose-500/40 px-6 py-2.5 text-rose-200 text-xs font-bold animate-fade-up">
                  ⚠️ ตรวจพบการสลับหน้าต่าง/ออกจากหน้าจอสอบ ({cheatCount} ครั้ง) — ระบบได้แจ้งเตือนไปยังผู้สอนแล้ว กรุณาอยู่ในหน้าจอสอบตลอดเวลา
                </div>
              )}

              <div className="p-6 sm:p-8 space-y-6">
                <h2 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
                  {currentQ.question}
                </h2>

                {/* MC / TF Choices */}
                {(currentQ.type === 'MC' || currentQ.type === 'TF') && (
                  <div className="space-y-3">
                    {(currentQ.choices || []).map((choice, cIdx) => {
                      const draft = draftChoices[currentQ.id];
                      const activeValue = draft ? draft.value : myAnswers[currentQ.id]?.value;
                      const selected = activeValue === choice.id;
                      const letter =
                        currentQ.type === 'MC' ? String.fromCharCode(65 + cIdx) : choice.text;
                      const isLocked = isInstant && Boolean(myAnswers[currentQ.id]);

                      let btnStyle =
                        'border-indigo-500/25 bg-slate-900/55 text-slate-100 hover:border-cyan-400/60 hover:bg-cyan-500/10';
                      if (selected) {
                        btnStyle =
                          'border-cyan-400 bg-cyan-500/20 text-white ring-1 ring-cyan-400/60 shadow-md shadow-cyan-500/10';
                      }
                      if (isLocked && choice.isCorrect === true) {
                        btnStyle =
                          'border-emerald-400 bg-emerald-500/20 text-emerald-100';
                      } else if (isLocked && selected && choice.isCorrect === false) {
                        btnStyle = 'border-rose-400 bg-rose-500/20 text-rose-100';
                      }

                      return (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={isLocked}
                          onClick={() => {
                            setDraftChoices((prev) => ({
                              ...prev,
                              [currentQ.id]: {
                                value: choice.id,
                                label: letter,
                                text: choice.text,
                              },
                            }));
                            if (!isInstant) {
                              submitAnswer(currentQ.id, choice.id, letter, choice.text);
                            }
                          }}
                          className={`w-full p-4 rounded-xl border text-left flex items-center gap-3.5 transition cursor-pointer disabled:cursor-default ${btnStyle}`}
                        >
                          {currentQ.type === 'MC' && (
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 transition ${
                                selected
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-300 border border-indigo-500/20'
                              }`}
                            >
                              {letter}
                            </span>
                          )}
                          <span className="font-medium text-sm sm:text-base flex-1 leading-snug">
                            {choice.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Short Answer Input */}
                {currentQ.type === 'SA' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!shortInput.trim()) return;
                      submitAnswer(
                        currentQ.id,
                        shortInput.trim(),
                        shortInput.trim(),
                        shortInput.trim()
                      );
                    }}
                    className="space-y-3"
                  >
                    <textarea
                      rows={4}
                      value={shortInput || myAnswers[currentQ.id]?.text || ''}
                      onChange={(e) => setShortInput(e.target.value)}
                      placeholder="พิมพ์คำตอบหรือวิธีทำของคุณที่นี่..."
                      className="w-full px-4 py-3 rounded-xl cosmic-input text-sm select-text"
                    />
                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition"
                      >
                        <Send className="w-4 h-4" /> บันทึกคำตอบ
                      </button>
                      {myAnswers[currentQ.id] && (
                        <span className="text-xs font-semibold text-emerald-400">
                          ✓ บันทึกแล้ว
                        </span>
                      )}
                    </div>
                  </form>
                )}

                {/* Instant Feedback Box */}
                {isInstant &&
                  activity.settings?.showQuestionFeedback !== false &&
                  myAnswers[currentQ.id] && (
                    <div
                      className={`p-4 rounded-xl border ${
                        myAnswers[currentQ.id].isCorrect
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                          : 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm mb-1">
                        {myAnswers[currentQ.id].isCorrect ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" /> Correct!
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-rose-400" /> Incorrect
                          </>
                        )}
                      </div>
                      {currentQ.explanation && (
                        <p className="text-xs leading-relaxed opacity-90">{currentQ.explanation}</p>
                      )}
                    </div>
                  )}
              </div>

              {/* Footer Navigation */}
              {!isTeacherPaced && (
                <div className="bg-slate-950/50 border-t border-indigo-500/20 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                  {activity.settings?.deliveryMethod === 'OPEN_NAVIGATION' ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {questions.map((q, idx) => (
                        <button
                          key={q.id}
                          onClick={() => {
                            setCurrentIdx(idx);
                            setShortInput('');
                          }}
                          className={`w-3.5 h-3.5 rounded-full transition cursor-pointer ${
                            idx === activeIdx
                              ? 'bg-cyan-400 scale-125'
                              : myAnswers[q.id]
                              ? 'bg-emerald-400/70'
                              : 'bg-slate-700 hover:bg-slate-500'
                          }`}
                          title="ไปยังข้ออื่น"
                        />
                      ))}
                    </div>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2 ml-auto">
                    {activity.settings?.deliveryMethod === 'OPEN_NAVIGATION' && activeIdx > 0 && (
                      <button
                        onClick={() => {
                          setCurrentIdx(activeIdx - 1);
                          setShortInput('');
                        }}
                        className="px-3.5 py-2 rounded-xl border border-indigo-400/30 text-xs font-bold text-slate-200 hover:bg-white/10 flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Prev
                      </button>
                    )}

                    {activeIdx < questions.length - 1 ? (
                      <button
                        onClick={() => {
                          if (currentQ.type === 'SA' && shortInput.trim()) {
                            submitAnswer(
                              currentQ.id,
                              shortInput.trim(),
                              shortInput.trim(),
                              shortInput.trim()
                            );
                          }
                          const d = draftChoices[currentQ.id];
                          if (d && myAnswers[currentQ.id]?.value !== d.value) {
                            submitAnswer(currentQ.id, d.value, d.label, d.text);
                          }
                          setCurrentIdx(activeIdx + 1);
                          setShortInput('');
                        }}
                        disabled={
                          isInstant &&
                          !myAnswers[currentQ.id] &&
                          !draftChoices[currentQ.id] &&
                          !(currentQ.type === 'SA' && shortInput.trim())
                        }
                        className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer transition shadow-sm shadow-cyan-500/20"
                      >
                        Next <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (currentQ.type === 'SA' && shortInput.trim()) {
                            submitAnswer(
                              currentQ.id,
                              shortInput.trim(),
                              shortInput.trim(),
                              shortInput.trim()
                            );
                          }
                          const d = draftChoices[currentQ.id];
                          if (d && myAnswers[currentQ.id]?.value !== d.value) {
                            submitAnswer(currentQ.id, d.value, d.label, d.text);
                          }
                          handleFinishQuiz();
                        }}
                        disabled={
                          isInstant &&
                          !myAnswers[currentQ.id] &&
                          !draftChoices[currentQ.id] &&
                          !(currentQ.type === 'SA' && shortInput.trim())
                        }
                        className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold disabled:opacity-40 cursor-pointer transition shadow-sm shadow-amber-500/20"
                      >
                        Finish Quiz
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
      </main>
    </div>
  );
}
