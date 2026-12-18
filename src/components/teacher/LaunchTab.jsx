import React, { useState } from 'react';
import {
  FileText,
  Rocket,
  LogOut as ExitIcon,
  CheckSquare,
  ToggleLeft,
  MessageSquare,
  ChevronRight,
  X,
  ArrowLeft,
  Sparkles,
  Users,
  Clock,
} from 'lucide-react';

const RACE_ICONS = [
  { id: 'rocket', label: 'Rocket', emoji: '🚀' },
  { id: 'bear', label: 'Bear', emoji: '🐻' },
  { id: 'bee', label: 'Bee', emoji: '🐝' },
  { id: 'bicycle', label: 'Bicycle', emoji: '🚲' },
  { id: 'spaceship', label: 'UFO', emoji: '🛸' },
  { id: 'unicorn', label: 'Unicorn', emoji: '🦄' },
];

export default function LaunchTab({ quizzes, activeActivity, onLaunch, onGoToResults }) {
  const [modal, setModal] = useState(null); // null | 'QUIZ_SELECT' | 'QUIZ_SETTINGS' | 'SPACE_RACE' | 'QUICK_PROMPT'
  const [selectedQuizId, setSelectedQuizId] = useState(quizzes[0]?.id || '');
  const [deliveryMethod, setDeliveryMethod] = useState('INSTANT_FEEDBACK');
  const [settings, setSettings] = useState({
    requireNames: true,
    shuffleQuestions: false,
    shuffleAnswers: false,
    showQuestionFeedback: true,
    showFinalScore: true,
    timeLimitMinutes: 0,
  });

  // Space Race state
  const [numTeams, setNumTeams] = useState(4);
  const [autoAssign, setAutoAssign] = useState(true);
  const [raceIcon, setRaceIcon] = useState('rocket');
  const [raceTimeLimit, setRaceTimeLimit] = useState(0);

  // Quick Question state
  const [quickType, setQuickType] = useState('QUICK_MC');
  const [quickPrompt, setQuickPrompt] = useState('');

  const openQuizWizard = () => {
    setSelectedQuizId(quizzes[0]?.id || '');
    setModal('QUIZ_SELECT');
  };

  const openSpaceRaceWizard = () => {
    setSelectedQuizId(quizzes[0]?.id || '');
    setModal('SPACE_RACE');
  };

  const handleLaunchQuiz = () => {
    if (!selectedQuizId) return;
    onLaunch({
      type: 'QUIZ',
      quizId: selectedQuizId,
      settings: {
        ...settings,
        deliveryMethod,
      },
    });
    setModal(null);
  };

  const handleLaunchSpaceRace = () => {
    if (!selectedQuizId) return;
    onLaunch({
      type: 'SPACE_RACE',
      quizId: selectedQuizId,
      numTeams,
      autoAssign,
      icon: raceIcon,
      settings: {
        deliveryMethod: 'INSTANT_FEEDBACK',
        requireNames: true,
        shuffleQuestions: false,
        shuffleAnswers: false,
        showQuestionFeedback: false,
        showFinalScore: true,
        timeLimitMinutes: raceTimeLimit,
      },
    });
    setModal(null);
  };

  const handleLaunchExitTicket = () => {
    onLaunch({
      type: 'EXIT_TICKET',
      settings: {
        deliveryMethod: 'OPEN_NAVIGATION',
        requireNames: true,
        showQuestionFeedback: false,
        showFinalScore: false,
      },
    });
  };

  const handleQuickLaunch = (type) => {
    setQuickType(type);
    setQuickPrompt('');
    setModal('QUICK_PROMPT');
  };

  const confirmQuickLaunch = (e) => {
    e.preventDefault();
    onLaunch({
      type: quickType,
      prompt: quickPrompt.trim(),
      settings: {
        deliveryMethod: 'OPEN_NAVIGATION',
        requireNames: false,
        showQuestionFeedback: false,
        showFinalScore: false,
      },
    });
    setModal(null);
  };

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Active Activity Banner */}
      {activeActivity && (
        <div className="glass-card rounded-2xl p-4 sm:p-5 border-cyan-400/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="relative flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-400"></span>
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Mission Currently Live
              </p>
              <p className="text-base font-bold text-white">{activeActivity.title}</p>
            </div>
          </div>
          <button
            onClick={onGoToResults}
            className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-bold transition cursor-pointer"
          >
            View Live Results
          </button>
        </div>
      )}

      {/* Primary Launch Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-300/80 font-display">
            Launch Mission
          </h2>
          <span className="text-xs text-slate-400">{quizzes.length} quizzes ready</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Quiz */}
          <button
            onClick={openQuizWizard}
            className="glass-card glass-card-hover rounded-2xl p-7 text-center group cursor-pointer flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mb-4 group-hover:scale-105 transition shadow-lg shadow-amber-500/10">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white font-display">Quiz</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Launch an assessment with instant feedback, open navigation, or teacher pacing
            </p>
          </button>

          {/* Space Race */}
          <button
            onClick={openSpaceRaceWizard}
            className="glass-card glass-card-hover rounded-2xl p-7 text-center group cursor-pointer flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mb-4 group-hover:scale-105 transition shadow-lg shadow-cyan-500/10">
              <Rocket className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white font-display">Space Race</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Gamified team rocket race advancing across the cosmos on correct answers
            </p>
          </button>

          {/* Exit Ticket */}
          <button
            onClick={handleLaunchExitTicket}
            className="glass-card glass-card-hover rounded-2xl p-7 text-center group cursor-pointer flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mb-4 group-hover:scale-105 transition shadow-lg shadow-emerald-500/10">
              <ExitIcon className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white font-display">Exit Ticket</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              3-question check-out pulse for understanding at the end of class
            </p>
          </button>
        </div>
      </section>

      {/* Quick Question Section */}
      <section>
        <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-300/80 font-display mb-4">
          Quick Question
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <button
            onClick={() => handleQuickLaunch('QUICK_MC')}
            className="glass-card glass-card-hover rounded-2xl p-5 flex items-center gap-4 text-left cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-white">Multiple Choice</h3>
              <p className="text-xs text-slate-400">Instant poll A, B, C, D, E</p>
            </div>
          </button>

          <button
            onClick={() => handleQuickLaunch('QUICK_TF')}
            className="glass-card glass-card-hover rounded-2xl p-5 flex items-center gap-4 text-left cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-purple-500/15 border border-purple-400/30 text-purple-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <ToggleLeft className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-white">True / False</h3>
              <p className="text-xs text-slate-400">Live binary vote</p>
            </div>
          </button>

          <button
            onClick={() => handleQuickLaunch('QUICK_SA')}
            className="glass-card glass-card-hover rounded-2xl p-5 flex items-center gap-4 text-left cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-white">Short Answer</h3>
              <p className="text-xs text-slate-400">Open responses &amp; class vote</p>
            </div>
          </button>
        </div>
      </section>

      {/* ==================== MODALS ==================== */}

      {/* Quiz Step 1: Select Quiz */}
      {modal === 'QUIZ_SELECT' && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F1630] border border-indigo-400/30 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-fade-up">
            <div className="px-6 py-4 border-b border-indigo-500/20 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-display">Launch Quiz — 1. Choose Quiz</h3>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-2.5">
              {quizzes.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">
                  No quizzes found. Create one in the Quizzes tab first.
                </p>
              ) : (
                quizzes.map((q) => (
                  <label
                    key={q.id}
                    className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition ${
                      selectedQuizId === q.id
                        ? 'border-cyan-400 bg-cyan-500/10'
                        : 'border-indigo-500/20 bg-slate-900/50 hover:border-indigo-400/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="quizSelect"
                        checked={selectedQuizId === q.id}
                        onChange={() => setSelectedQuizId(q.id)}
                        className="accent-cyan-400"
                      />
                      <div>
                        <p className="font-semibold text-sm text-white">{q.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {q.questions.length} questions · <span className="font-mono text-cyan-300">{q.socCode}</span>
                        </p>
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>
            <div className="px-6 py-4 bg-slate-950/60 border-t border-indigo-500/20 flex justify-end gap-3">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/10 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => setModal('QUIZ_SETTINGS')}
                disabled={!selectedQuizId}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Step 2: Delivery Method & Settings */}
      {modal === 'QUIZ_SETTINGS' && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F1630] border border-indigo-400/30 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden animate-fade-up">
            <div className="px-6 py-4 border-b border-indigo-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setModal('QUIZ_SELECT')}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h3 className="text-lg font-bold text-white font-display">
                  Launch Quiz — 2. Mission Settings
                </h3>
              </div>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[72vh] overflow-y-auto">
              {/* Delivery Methods */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-300/80 mb-3">
                  Choose Delivery Method
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'INSTANT_FEEDBACK',
                      title: 'Instant Feedback',
                      desc: 'Students answer in sequence and advance with Next.',
                    },
                    {
                      id: 'OPEN_NAVIGATION',
                      title: 'Open Navigation',
                      desc: 'Students jump freely between questions and edit before finishing.',
                    },
                    {
                      id: 'TEACHER_PACED',
                      title: 'Teacher Paced',
                      desc: 'You control the question flow one by one for the class.',
                    },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDeliveryMethod(m.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                        deliveryMethod === m.id
                          ? 'border-cyan-400 bg-cyan-500/15 ring-1 ring-cyan-400/50'
                          : 'border-indigo-500/20 bg-slate-900/40 hover:border-indigo-400/40'
                      }`}
                    >
                      <p className="font-bold text-sm text-white mb-1">{m.title}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Additional Settings */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-300/80 mb-3">
                  Additional Settings
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'requireNames', label: 'Require Names' },
                    { key: 'shuffleQuestions', label: 'Shuffle Questions' },
                    { key: 'shuffleAnswers', label: 'Shuffle Answers' },
                    { key: 'showQuestionFeedback', label: 'Show Question Feedback' },
                    { key: 'showFinalScore', label: 'Show Final Score' },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center justify-between p-3 rounded-xl border border-indigo-500/20 bg-slate-900/40 cursor-pointer hover:border-indigo-400/40"
                    >
                      <span className="text-sm font-medium text-slate-200">{opt.label}</span>
                      <input
                        type="checkbox"
                        checked={settings[opt.key]}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-cyan-400"
                      />
                    </label>
                  ))}

                  {/* Optional Exam Countdown Timer */}
                  <div className="flex items-center justify-between p-3 rounded-xl border border-indigo-500/20 bg-slate-900/40">
                    <span className="text-sm font-medium text-slate-200 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-cyan-300" /> Time Limit (min)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={180}
                      value={settings.timeLimitMinutes}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          timeLimitMinutes: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-20 px-2.5 py-1 rounded-lg cosmic-input text-sm font-bold text-center"
                      title="0 = No time limit"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-950/60 border-t border-indigo-500/20 flex justify-end gap-3">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/10 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleLaunchQuiz}
                className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition cursor-pointer"
              >
                Launch Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Space Race Wizard */}
      {modal === 'SPACE_RACE' && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F1630] border border-indigo-400/30 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden animate-fade-up">
            <div className="px-6 py-4 border-b border-indigo-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Rocket className="w-5 h-5 text-cyan-300" />
                <h3 className="text-lg font-bold text-white font-display">Launch Space Race</h3>
              </div>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Select Quiz
                </label>
                <select
                  value={selectedQuizId}
                  onChange={(e) => setSelectedQuizId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl cosmic-input text-sm font-medium"
                >
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id} className="bg-[#0F1630]">
                      {q.title} ({q.questions.length} Qs)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Teams (2–10)
                  </label>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={numTeams}
                      onChange={(e) => setNumTeams(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl cosmic-input text-sm font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Assignment
                  </label>
                  <select
                    value={autoAssign ? 'auto' : 'choice'}
                    onChange={(e) => setAutoAssign(e.target.value === 'auto')}
                    className="w-full px-3 py-2 rounded-xl cosmic-input text-sm font-medium"
                  >
                    <option value="auto" className="bg-[#0F1630]">Auto-Assign</option>
                    <option value="choice" className="bg-[#0F1630]">Student Choice</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Timer (min)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={raceTimeLimit}
                    onChange={(e) => setRaceTimeLimit(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl cosmic-input text-sm font-bold"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Choose Vessel Icon
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {RACE_ICONS.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => setRaceIcon(ic.id)}
                      className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                        raceIcon === ic.id
                          ? 'border-cyan-400 bg-cyan-500/15 ring-1 ring-cyan-400/50'
                          : 'border-indigo-500/20 bg-slate-900/40 hover:border-indigo-400/40'
                      }`}
                    >
                      <div className="text-2xl mb-1">{ic.emoji}</div>
                      <div className="text-[11px] font-semibold text-slate-300">{ic.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-950/60 border-t border-indigo-500/20 flex justify-end gap-3">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/10 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleLaunchSpaceRace}
                disabled={!selectedQuizId}
                className="px-6 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" /> Start Space Race
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Question Prompt Modal */}
      {modal === 'QUICK_PROMPT' && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={confirmQuickLaunch}
            className="bg-[#0F1630] border border-indigo-400/30 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fade-up"
          >
            <div className="px-6 py-4 border-b border-indigo-500/20 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-display">
                {quickType === 'QUICK_MC' && 'Quick Multiple Choice'}
                {quickType === 'QUICK_TF' && 'Quick True / False'}
                {quickType === 'QUICK_SA' && 'Quick Short Answer'}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Question Prompt (Optional — leave blank if asking verbally)
              </label>
              <textarea
                rows={3}
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="e.g. ดาวเคราะห์ดวงใดมีดวงจันทร์บริวารมากที่สุด?"
                className="w-full px-3.5 py-2.5 rounded-xl cosmic-input text-sm"
                autoFocus
              />
            </div>
            <div className="px-6 py-4 bg-slate-950/60 border-t border-indigo-500/20 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/10 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition cursor-pointer"
              >
                Launch Now
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
