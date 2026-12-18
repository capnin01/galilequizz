import React, { useEffect, useState } from 'react';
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

  const [studentState, setStudentState] = useState(null);
  const [activity, setActivity] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [shortInput, setShortInput] = useState('');
  const [votedIndex, setVotedIndex] = useState(null);
  const [cheatCount, setCheatCount] = useState(0);
  const [showCheatBanner, setShowCheatBanner] = useState(false);
  const [draftChoices, setDraftChoices] = useState({});

  const studentId = getOrCreateStudentId();

  useEffect(() => {
    const handleUpdate = (payload) => {
      setStudentState(payload.student);
      setActivity(payload.activity);
      if (!payload.activity) {
        setCurrentIdx(0);
        setShortInput('');
        setVotedIndex(null);
        setCheatCount(0);
        setShowCheatBanner(false);
        setDraftChoices({});
      }
    };

    const handleError = ({ message }) => {
      setError(message);
      setJoined(false);
    };

    const handleKicked = () => {
      alert('You were removed from the room by the teacher.');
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

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const code = roomCode.trim().toUpperCase();
    const name = studentName.trim();
    if (!code || !name) {
      setError('Please enter both Room Name and Your Name.');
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
      roomCode,
      studentId,
      questionId,
      answerValue: value,
      answerLabel: label,
      answerText: text,
    });
  };

  const handleFinishQuiz = () => {
    socket.emit('student:finish-quiz', { roomCode, studentId });
  };

  // ==================== JOIN FORM ====================
  if (!joined) {
    return (
      <div className="min-h-screen space-bg flex flex-col text-slate-100">
        <header className="bg-[#0D132E]/90 backdrop-blur-md border-b border-indigo-500/25 text-white px-6 py-4 flex items-center justify-between">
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
            className="bg-[#131B3A]/95 backdrop-blur-md rounded-2xl border border-indigo-500/30 shadow-xl max-w-md w-full p-8 space-y-5"
          >
            <div className="text-center">
              <h1 className="text-2xl font-extrabold text-white">Join GalileQuizz</h1>
              <p className="text-sm text-slate-400 mt-1">
                Enter your Room Name and your full name
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">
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
                className="w-full px-4 py-2.5 rounded-xl bg-[#0B1026] border border-indigo-500/30 text-white font-mono font-bold uppercase text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-cyan-400"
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
                placeholder="e.g. ด.ช. กาลิเลโอ"
                className="w-full px-4 py-2.5 rounded-xl bg-[#0B1026] border border-indigo-500/30 text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-cyan-400"
                autoFocus
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-base transition cursor-pointer"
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

  // Space Race team info
  const myTeam = activity?.spaceRace?.teams?.find((t) => t.id === studentState?.teamId);

  return (
    <div className="min-h-screen space-bg flex flex-col">
      {/* Student Top Header */}
      <header className="bg-[#0D132E]/95 backdrop-blur-md border-b border-indigo-500/25 text-white px-4 sm:px-6 py-3.5 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <SocrativeLogo light showText={false} />
          <div>
            <p className="text-xs text-cyan-300 font-mono font-bold uppercase">{roomCode}</p>
            <p className="text-sm font-bold leading-tight">{studentState?.name || studentName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {myTeam && (
            <span
              className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-xs"
              style={{ backgroundColor: myTeam.color }}
            >
              Team {myTeam.name}
            </span>
          )}
          <button
            onClick={handleLeave}
            className="p-2 rounded-lg hover:bg-white/15 text-white/90 cursor-pointer"
            title="Leave Room"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Student Body */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 text-[#2B3A42]">
        {/* WAITING SCREEN */}
        {!activity && (
          <div className="text-center max-w-md mx-auto py-12">
            <div className="relative w-24 h-24 mx-auto mb-8 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-cyan-400/25 animate-pulse-ring" />
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 text-white flex items-center justify-center shadow-lg shadow-cyan-500/30">
                <SocrativeLogo light showText={false} />
              </div>
            </div>
            <h2 className="text-2xl font-extrabold text-white mb-2">
              Waiting for the next mission...
            </h2>
            <p className="text-sm text-slate-300">
              You&apos;re in room <span className="font-mono font-bold text-cyan-300">{roomCode}</span>.
              Your screen will update automatically when your teacher launches an activity.
            </p>
          </div>
        )}

        {/* SPACE RACE: TEAM CHOICE */}
        {activity?.type === 'SPACE_RACE' &&
          !activity.spaceRace?.autoAssign &&
          !studentState?.teamId && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm max-w-lg w-full p-8 text-center">
              <h2 className="text-2xl font-extrabold text-[#2B3A42] mb-2">Choose Your Team</h2>
              <p className="text-sm text-slate-500 mb-6">Select a team color to join the Space Race!</p>
              <div className="grid grid-cols-2 gap-3">
                {activity.spaceRace.teams.map((t) => (
                  <button
                    key={t.id}
                    onClick={() =>
                      socket.emit('student:select-team', {
                        roomCode,
                        studentId,
                        teamId: t.id,
                      })
                    }
                    className="py-3.5 px-4 rounded-xl text-white font-bold text-sm shadow-xs hover:opacity-90 transition cursor-pointer"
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
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm max-w-xl w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 text-[#F26522] font-bold text-xs uppercase tracking-wider">
              <Vote className="w-4 h-4" /> Class Vote
            </div>
            <h2 className="text-xl font-bold text-[#2B3A42]">Vote for the best response:</h2>
            <div className="space-y-2.5">
              {activity.shortAnswerVote.options.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setVotedIndex(idx);
                    socket.emit('student:submit-vote', {
                      roomCode,
                      studentId,
                      optionIndex: idx,
                    });
                  }}
                  className={`w-full p-4 rounded-xl border text-left font-medium text-sm transition cursor-pointer ${
                    votedIndex === idx
                      ? 'border-[#007A87] bg-[#E6F4F5] text-[#007A87] font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-[#2B3A42]'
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
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm max-w-md w-full p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#2ECC71] flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#2B3A42] mb-2">
              You&apos;ve completed the current activity!
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Waiting for the next activity to begin...
            </p>
            {activity.settings?.showFinalScore !== false && (
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Your Score
                </p>
                <p className="text-3xl font-extrabold text-[#007A87] mt-1">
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
              className="bg-white rounded-xl border border-slate-200 shadow-sm max-w-2xl w-full overflow-hidden select-none"
            >
              {/* Progress / Question Header */}
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#007A87]">
                  {activity.title}
                </span>
              </div>

              {showCheatBanner && (
                <div className="bg-rose-50 border-b border-rose-200 px-6 py-2.5 text-rose-700 text-xs font-bold">
                  ⚠️ ตรวจพบการสลับหน้าต่าง/ออกจากหน้าจอสอบ ({cheatCount} ครั้ง) — ระบบได้แจ้งเตือนไปยังผู้สอนแล้ว กรุณาอยู่ในหน้าจอสอบตลอดเวลา
                </div>
              )}

              <div className="p-6 sm:p-8 space-y-6">
                <h2 className="text-lg sm:text-xl font-bold text-[#2B3A42] leading-snug">
                  {currentQ.question}
                </h2>

                {/* MC / TF Choices */}
                {(currentQ.type === 'MC' || currentQ.type === 'TF') && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      {(currentQ.choices || []).map((choice, cIdx) => {
                        const draft = draftChoices[currentQ.id];
                        const activeValue = draft ? draft.value : myAnswers[currentQ.id]?.value;
                        const selected = activeValue === choice.id;
                        const letter =
                          currentQ.type === 'MC' ? String.fromCharCode(65 + cIdx) : choice.text;
                        const isLocked = isInstant && Boolean(myAnswers[currentQ.id]);

                        let btnStyle =
                          'border-slate-200 hover:border-[#007A87] hover:bg-[#E6F4F5]/40';
                        if (selected) {
                          btnStyle = 'border-[#007A87] bg-[#E6F4F5] ring-1 ring-[#007A87]';
                        }
                        if (isLocked && choice.isCorrect === true) {
                          btnStyle = 'border-[#2ECC71] bg-emerald-50 text-emerald-900';
                        } else if (isLocked && selected && choice.isCorrect === false) {
                          btnStyle = 'border-[#E74C3C] bg-red-50 text-red-900';
                        }

                        return (
                          <button
                            key={choice.id}
                            type="button"
                            disabled={isLocked}
                            onClick={() =>
                              setDraftChoices((prev) => ({
                                ...prev,
                                [currentQ.id]: {
                                  value: choice.id,
                                  label: letter,
                                  text: choice.text,
                                },
                              }))
                            }
                            className={`w-full p-4 rounded-xl border text-left flex items-center gap-3.5 transition cursor-pointer disabled:cursor-default ${btnStyle}`}
                          >
                            {currentQ.type === 'MC' && (
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                                  selected
                                    ? 'bg-[#007A87] text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {letter}
                              </span>
                            )}
                            <span className="font-semibold text-sm sm:text-base flex-1">
                              {choice.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {!(isInstant && Boolean(myAnswers[currentQ.id])) && (
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          disabled={!draftChoices[currentQ.id]}
                          onClick={() => {
                            const d = draftChoices[currentQ.id];
                            if (!d) return;
                            submitAnswer(currentQ.id, d.value, d.label, d.text);
                            setDraftChoices((prev) => {
                              const next = { ...prev };
                              delete next[currentQ.id];
                              return next;
                            });
                          }}
                          className="px-5 py-2.5 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Send className="w-4 h-4" /> ส่งคำตอบ
                        </button>
                        {myAnswers[currentQ.id] && !draftChoices[currentQ.id] && (
                          <span className="text-xs font-semibold text-emerald-600">
                            ✓ ส่งคำตอบแล้ว (เลือกใหม่เพื่อเปลี่ยนคำตอบได้)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Short Answer Input */}
                {currentQ.type === 'SA' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!shortInput.trim()) return;
                      submitAnswer(currentQ.id, shortInput.trim(), shortInput.trim(), shortInput.trim());
                    }}
                    className="space-y-3"
                  >
                    <textarea
                      rows={3}
                      value={shortInput || myAnswers[currentQ.id]?.text || ''}
                      onChange={(e) => setShortInput(e.target.value)}
                      placeholder="Type your answer here..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#007A87]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" /> Submit Answer
                    </button>
                    {myAnswers[currentQ.id] && (
                      <p className="text-xs font-semibold text-emerald-600">
                        ✓ Answer submitted!
                      </p>
                    )}
                  </form>
                )}

                {/* Instant Feedback Box */}
                {isInstant &&
                  activity.settings?.showQuestionFeedback !== false &&
                  myAnswers[currentQ.id] && (
                    <div
                      className={`p-4 rounded-xl border ${
                        myAnswers[currentQ.id].isCorrect
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-red-50 border-red-200 text-red-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm mb-1">
                        {myAnswers[currentQ.id].isCorrect ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-[#2ECC71]" /> Correct!
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-[#E74C3C]" /> Incorrect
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
                <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                  {activity.settings?.deliveryMethod === 'OPEN_NAVIGATION' ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {questions.map((q, idx) => (
                        <button
                          key={q.id}
                          onClick={() => {
                            setCurrentIdx(idx);
                            setShortInput('');
                          }}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition cursor-pointer ${
                            idx === activeIdx
                              ? 'bg-[#007A87] text-white'
                              : myAnswers[q.id]
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-white border border-slate-200 text-slate-500'
                          }`}
                        >
                          {idx + 1}
                        </button>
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
                        className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Prev
                      </button>
                    )}

                    {activeIdx < questions.length - 1 ? (
                      <button
                        onClick={() => {
                          setCurrentIdx(activeIdx + 1);
                          setShortInput('');
                        }}
                        disabled={isInstant && !myAnswers[currentQ.id]}
                        className="px-5 py-2 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                      >
                        Next <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={handleFinishQuiz}
                        disabled={isInstant && !myAnswers[currentQ.id]}
                        className="px-5 py-2 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-bold disabled:opacity-40 cursor-pointer"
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
