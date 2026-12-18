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
  });

  // Space Race state
  const [numTeams, setNumTeams] = useState(4);
  const [autoAssign, setAutoAssign] = useState(true);
  const [raceIcon, setRaceIcon] = useState('rocket');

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
    <div className="space-y-8">
      {/* Active Activity Banner */}
      {activeActivity && (
        <div className="bg-[#E6F4F5] border border-[#007A87]/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F26522] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#F26522]"></span>
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#007A87]">
                Activity Currently Running
              </p>
              <p className="text-sm font-bold text-[#2B3A42]">{activeActivity.title}</p>
            </div>
          </div>
          <button
            onClick={onGoToResults}
            className="px-4 py-2 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-semibold transition cursor-pointer"
          >
            View Live Results
          </button>
        </div>
      )}

      {/* Primary Launch Section */}
      <section>
        <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300/80 mb-4">
          Start an Activity
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Quiz */}
          <button
            onClick={openQuizWizard}
            className="bg-white rounded-xl border border-slate-200 p-7 shadow-sm hover:shadow-md hover:border-[#F26522] transition text-center group cursor-pointer flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#F26522] flex items-center justify-center mb-4 group-hover:scale-105 transition">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#2B3A42]">Quiz</h3>
            <p className="text-xs text-slate-500 mt-1">
              Launch a pre-made quiz with instant feedback or teacher pacing
            </p>
          </button>

          {/* Space Race */}
          <button
            onClick={openSpaceRaceWizard}
            className="bg-white rounded-xl border border-slate-200 p-7 shadow-sm hover:shadow-md hover:border-[#007A87] transition text-center group cursor-pointer flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-[#E6F4F5] text-[#007A87] flex items-center justify-center mb-4 group-hover:scale-105 transition">
              <Rocket className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#2B3A42]">Space Race</h3>
            <p className="text-xs text-slate-500 mt-1">
              Gamified team quiz where rockets race as students answer correctly
            </p>
          </button>

          {/* Exit Ticket */}
          <button
            onClick={handleLaunchExitTicket}
            className="bg-white rounded-xl border border-slate-200 p-7 shadow-sm hover:shadow-md hover:border-emerald-500 transition text-center group cursor-pointer flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-105 transition">
              <ExitIcon className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#2B3A42]">Exit Ticket</h3>
            <p className="text-xs text-slate-500 mt-1">
              3-question check-out for understanding at the end of class
            </p>
          </button>
        </div>
      </section>

      {/* Quick Question Section */}
      <section>
        <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300/80 mb-4">
          Quick Question
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <button
            onClick={() => handleQuickLaunch('QUICK_MC')}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-[#3498DB] transition flex items-center gap-4 text-left cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-[#3498DB] flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-[#2B3A42]">Multiple Choice</h3>
              <p className="text-xs text-slate-500">Poll students A, B, C, D, E</p>
            </div>
          </button>

          <button
            onClick={() => handleQuickLaunch('QUICK_TF')}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-purple-500 transition flex items-center gap-4 text-left cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <ToggleLeft className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-[#2B3A42]">True / False</h3>
              <p className="text-xs text-slate-500">Instant True or False vote</p>
            </div>
          </button>

          <button
            onClick={() => handleQuickLaunch('QUICK_SA')}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-amber-500 transition flex items-center gap-4 text-left cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-[#2B3A42]">Short Answer</h3>
              <p className="text-xs text-slate-500">Open responses &amp; class voting</p>
            </div>
          </button>
        </div>
      </section>

      {/* ==================== MODALS ==================== */}

      {/* Quiz Step 1: Select Quiz */}
      {modal === 'QUIZ_SELECT' && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2B3A42]">Launch Quiz — 1. Choose Quiz</h3>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-2">
              {quizzes.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  No quizzes found. Create one in the Quizzes tab first.
                </p>
              ) : (
                quizzes.map((q) => (
                  <label
                    key={q.id}
                    className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition ${
                      selectedQuizId === q.id
                        ? 'border-[#007A87] bg-[#E6F4F5]/60'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="quizSelect"
                        checked={selectedQuizId === q.id}
                        onChange={() => setSelectedQuizId(q.id)}
                        className="accent-[#007A87]"
                      />
                      <div>
                        <p className="font-semibold text-sm text-[#2B3A42]">{q.title}</p>
                        <p className="text-xs text-slate-500">
                          {q.questions.length} questions · {q.socCode}
                        </p>
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => setModal('QUIZ_SETTINGS')}
                disabled={!selectedQuizId}
                className="px-5 py-2 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-semibold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Step 2: Delivery Method & Settings */}
      {modal === 'QUIZ_SETTINGS' && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setModal('QUIZ_SELECT')}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h3 className="text-lg font-bold text-[#2B3A42]">
                  Launch Quiz — 2. Delivery Method &amp; Settings
                </h3>
              </div>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Delivery Methods */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Choose Delivery Method
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'INSTANT_FEEDBACK',
                      title: 'Instant Feedback',
                      desc: 'Students answer in order and get immediate right/wrong feedback & explanations.',
                    },
                    {
                      id: 'OPEN_NAVIGATION',
                      title: 'Open Navigation',
                      desc: 'Students can answer questions in any order and change answers before finishing.',
                    },
                    {
                      id: 'TEACHER_PACED',
                      title: 'Teacher Paced',
                      desc: 'You control the flow of questions one by one for the whole class.',
                    },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDeliveryMethod(m.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                        deliveryMethod === m.id
                          ? 'border-[#007A87] bg-[#E6F4F5]/70 ring-1 ring-[#007A87]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <p className="font-bold text-sm text-[#2B3A42] mb-1">{m.title}</p>
                      <p className="text-xs text-slate-500 leading-relaxed">{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Additional Settings */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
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
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50"
                    >
                      <span className="text-sm font-medium text-[#2B3A42]">{opt.label}</span>
                      <input
                        type="checkbox"
                        checked={settings[opt.key]}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#007A87]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleLaunchQuiz}
                className="px-6 py-2 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-bold transition cursor-pointer"
              >
                Start Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Space Race Wizard */}
      {modal === 'SPACE_RACE' && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-xl w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Rocket className="w-5 h-5 text-[#007A87]" />
                <h3 className="text-lg font-bold text-[#2B3A42]">Launch Space Race</h3>
              </div>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Select Quiz
                </label>
                <select
                  value={selectedQuizId}
                  onChange={(e) => setSelectedQuizId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#007A87]"
                >
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title} ({q.questions.length} Qs)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Number of Teams (2–10)
                  </label>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={numTeams}
                      onChange={(e) => setNumTeams(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Team Assignment
                  </label>
                  <select
                    value={autoAssign ? 'auto' : 'choice'}
                    onChange={(e) => setAutoAssign(e.target.value === 'auto')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                  >
                    <option value="auto">Auto-Assign</option>
                    <option value="choice">Student Choice</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Choose Team Icon
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {RACE_ICONS.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => setRaceIcon(ic.id)}
                      className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                        raceIcon === ic.id
                          ? 'border-[#007A87] bg-[#E6F4F5] ring-1 ring-[#007A87]'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-2xl mb-1">{ic.emoji}</div>
                      <div className="text-[11px] font-semibold text-slate-600">{ic.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleLaunchSpaceRace}
                disabled={!selectedQuizId}
                className="px-6 py-2 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" /> Start Space Race
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Question Prompt Modal */}
      {modal === 'QUICK_PROMPT' && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={confirmQuickLaunch}
            className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2B3A42]">
                {quickType === 'QUICK_MC' && 'Quick Multiple Choice'}
                {quickType === 'QUICK_TF' && 'Quick True / False'}
                {quickType === 'QUICK_SA' && 'Quick Short Answer'}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Question Prompt (Optional — leave blank if asking verbally or on board)
              </label>
              <textarea
                rows={3}
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="e.g. Which graph best represents acceleration?"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#007A87]"
                autoFocus
              />
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-bold transition cursor-pointer"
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
