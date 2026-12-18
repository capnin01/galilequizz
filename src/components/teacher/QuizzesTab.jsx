import React, { useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Copy,
  Trash2,
  Download,
  Upload,
  ArrowLeft,
  Check,
  ChevronUp,
  ChevronDown,
  Save,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../ToastProvider';

function createEmptyQuestion(type = 'MC') {
  const id = 'q-' + Math.random().toString(36).slice(2, 9);
  if (type === 'MC') {
    return {
      id,
      type: 'MC',
      question: '',
      choices: [
        { id: id + '-a', text: '', isCorrect: true },
        { id: id + '-b', text: '', isCorrect: false },
        { id: id + '-c', text: '', isCorrect: false },
        { id: id + '-d', text: '', isCorrect: false },
      ],
      explanation: '',
    };
  }
  if (type === 'TF') {
    return {
      id,
      type: 'TF',
      question: '',
      choices: [
        { id: 'true', text: 'True', isCorrect: true },
        { id: 'false', text: 'False', isCorrect: false },
      ],
      explanation: '',
    };
  }
  return {
    id,
    type: 'SA',
    question: '',
    correctAnswers: [],
    explanation: '',
  };
}

export default function QuizzesTab({ quizzes, onRefresh }) {
  const showToast = useToast();
  const [search, setSearch] = useState('');
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [importModal, setImportModal] = useState(false);
  const [socInput, setSocInput] = useState('');
  const [importError, setImportError] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = quizzes.filter(
    (q) =>
      q.title.toLowerCase().includes(search.toLowerCase()) ||
      q.socCode.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateNew = () => {
    setEditingQuiz({
      id: null,
      title: 'Untitled Quiz',
      subject: 'General',
      questions: [createEmptyQuestion('MC')],
    });
  };

  const handleSaveQuiz = async () => {
    if (!editingQuiz.title.trim()) return;
    setSaving(true);
    try {
      if (editingQuiz.id) {
        await apiRequest(`/api/quizzes/${editingQuiz.id}`, {
          method: 'PUT',
          body: JSON.stringify(editingQuiz),
        });
      } else {
        await apiRequest('/api/quizzes', {
          method: 'POST',
          body: JSON.stringify(editingQuiz),
        });
      }
      await onRefresh();
      setEditingQuiz(null);
      showToast('บันทึกชุดข้อสอบเรียบร้อยแล้ว');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async (id) => {
    await apiRequest(`/api/quizzes/${id}/copy`, { method: 'POST' });
    await onRefresh();
    showToast('คัดลอกชุดข้อสอบแล้ว');
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this quiz?')) return;
    await apiRequest(`/api/quizzes/${id}`, { method: 'DELETE' });
    await onRefresh();
    showToast('ลบชุดข้อสอบแล้ว', 'info');
  };

  const handleExport = (quiz) => {
    const blob = new Blob([JSON.stringify(quiz, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quiz.title.replace(/[\\/:*?"<>|]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ดาวน์โหลดไฟล์ JSON แล้ว');
  };

  const handleImportSoc = async (e) => {
    e.preventDefault();
    setImportError('');
    try {
      await apiRequest('/api/quizzes/import', {
        method: 'POST',
        body: JSON.stringify({ socCode: socInput }),
      });
      await onRefresh();
      setImportModal(false);
      setSocInput('');
      showToast('นำเข้าชุดข้อสอบสำเร็จ');
    } catch (err) {
      setImportError(err.message);
    }
  };

  // ==================== QUIZ EDITOR ====================
  if (editingQuiz) {
    const updateQuestion = (idx, patch) => {
      const next = [...editingQuiz.questions];
      next[idx] = { ...next[idx], ...patch };
      setEditingQuiz({ ...editingQuiz, questions: next });
    };

    const moveQuestion = (idx, dir) => {
      const target = idx + dir;
      if (target < 0 || target >= editingQuiz.questions.length) return;
      const next = [...editingQuiz.questions];
      [next[idx], next[target]] = [next[target], next[idx]];
      setEditingQuiz({ ...editingQuiz, questions: next });
    };

    const removeQuestion = (idx) => {
      const next = editingQuiz.questions.filter((_, i) => i !== idx);
      setEditingQuiz({ ...editingQuiz, questions: next });
    };

    return (
      <div className="space-y-6 animate-fade-up">
        {/* Editor Header */}
        <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <button
              onClick={() => setEditingQuiz(null)}
              className="p-2 rounded-xl hover:bg-white/10 text-slate-300 cursor-pointer"
              title="Back to Quizzes"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={editingQuiz.title}
              onChange={(e) => setEditingQuiz({ ...editingQuiz, title: e.target.value })}
              placeholder="Quiz Title"
              className="text-xl font-bold text-white bg-transparent border-b border-indigo-500/30 focus:border-cyan-400 focus:outline-none px-1 py-1 w-full"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setEditingQuiz(null)}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveQuiz}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save and Exit'}
            </button>
          </div>
        </div>

        {/* Question Cards */}
        <div className="space-y-4">
          {editingQuiz.questions.map((q, qIdx) => (
            <div key={q.id} className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-bold flex items-center justify-center">
                    {qIdx + 1}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-200">
                    {q.type === 'MC'
                      ? 'Multiple Choice'
                      : q.type === 'TF'
                      ? 'True / False'
                      : 'Short Answer'}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => moveQuestion(qIdx, -1)}
                    disabled={qIdx === 0}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveQuestion(qIdx, 1)}
                    disabled={qIdx === editingQuiz.questions.length - 1}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeQuestion(qIdx)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer ml-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Question Text */}
              <textarea
                rows={2}
                value={q.question}
                onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                placeholder="Enter your question here..."
                className="w-full px-3.5 py-2.5 rounded-xl cosmic-input text-sm font-medium mb-4"
              />

              {/* Choices for MC / TF */}
              {(q.type === 'MC' || q.type === 'TF') && (
                <div className="space-y-2.5 mb-4">
                  {(q.choices || []).map((choice, cIdx) => (
                    <div key={choice.id} className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const nextChoices = q.choices.map((c, i) => ({
                            ...c,
                            isCorrect: q.type === 'TF' ? i === cIdx : i === cIdx ? !c.isCorrect : c.isCorrect,
                          }));
                          updateQuestion(qIdx, { choices: nextChoices });
                        }}
                        title="Mark as Correct Answer"
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition cursor-pointer ${
                          choice.isCorrect
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-sm shadow-emerald-500/40'
                            : 'bg-slate-900 border-indigo-500/30 text-slate-500 hover:border-emerald-400'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>

                      {q.type === 'MC' && (
                        <span className="w-6 text-xs font-bold text-slate-400 text-center">
                          {String.fromCharCode(65 + cIdx)}
                        </span>
                      )}

                      <input
                        type="text"
                        value={choice.text}
                        disabled={q.type === 'TF'}
                        onChange={(e) => {
                          const nextChoices = [...q.choices];
                          nextChoices[cIdx] = { ...choice, text: e.target.value };
                          updateQuestion(qIdx, { choices: nextChoices });
                        }}
                        placeholder={`Answer choice ${String.fromCharCode(65 + cIdx)}`}
                        className="flex-1 px-3 py-2 rounded-xl cosmic-input text-sm disabled:opacity-60"
                      />

                      {q.type === 'MC' && q.choices.length > 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextChoices = q.choices.filter((_, i) => i !== cIdx);
                            updateQuestion(qIdx, { choices: nextChoices });
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}

                  {q.type === 'MC' && q.choices.length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(qIdx, {
                          choices: [
                            ...q.choices,
                            { id: q.id + '-' + Date.now(), text: '', isCorrect: false },
                          ],
                        })
                      }
                      className="text-xs font-semibold text-cyan-300 hover:underline mt-1 cursor-pointer"
                    >
                      + Add Answer Choice
                    </button>
                  )}
                </div>
              )}

              {/* Short Answer Accepted Answers */}
              {q.type === 'SA' && (
                <div className="mb-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Correct Answers (Optional, comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(q.correctAnswers || []).join(', ')}
                    onChange={(e) =>
                      updateQuestion(qIdx, {
                        correctAnswers: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="e.g. 10000, 10,000 K"
                    className="w-full px-3 py-2 rounded-xl cosmic-input text-sm"
                  />
                </div>
              )}

              {/* Explanation */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Explanation / Model Answer (Optional)
                </label>
                <input
                  type="text"
                  value={q.explanation || ''}
                  onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                  placeholder="Shown to students in Instant Feedback mode..."
                  className="w-full px-3 py-2 rounded-xl cosmic-input text-sm"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Add Question Bar */}
        <div className="glass-card rounded-2xl border-dashed border-indigo-400/40 p-5 flex flex-wrap items-center justify-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-2">
            Add Question:
          </span>
          <button
            onClick={() =>
              setEditingQuiz({
                ...editingQuiz,
                questions: [...editingQuiz.questions, createEmptyQuestion('MC')],
              })
            }
            className="px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/30 hover:bg-cyan-500/25 text-cyan-200 text-sm font-bold cursor-pointer"
          >
            + Multiple Choice
          </button>
          <button
            onClick={() =>
              setEditingQuiz({
                ...editingQuiz,
                questions: [...editingQuiz.questions, createEmptyQuestion('TF')],
              })
            }
            className="px-4 py-2 rounded-xl bg-purple-500/15 border border-purple-400/30 hover:bg-purple-500/25 text-purple-200 text-sm font-bold cursor-pointer"
          >
            + True / False
          </button>
          <button
            onClick={() =>
              setEditingQuiz({
                ...editingQuiz,
                questions: [...editingQuiz.questions, createEmptyQuestion('SA')],
              })
            }
            className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/30 hover:bg-amber-500/25 text-amber-200 text-sm font-bold cursor-pointer"
          >
            + Short Answer
          </button>
        </div>
      </div>
    );
  }

  // ==================== QUIZ LIBRARY ====================
  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quizzes or SOC code..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl cosmic-input text-sm"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setImportModal(true)}
            className="px-4 py-2.5 rounded-xl glass-card hover:border-cyan-400/50 text-sm font-semibold text-slate-200 flex items-center gap-2 cursor-pointer transition"
          >
            <Upload className="w-4 h-4 text-cyan-300" /> Import Quiz
          </button>
          <button
            onClick={handleCreateNew}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Quiz
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950/50 border-b border-indigo-500/20 text-xs font-bold uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3.5">Quiz Name</th>
              <th className="px-5 py-3.5 hidden sm:table-cell">SOC Code</th>
              <th className="px-5 py-3.5 hidden md:table-cell">Questions</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-indigo-500/15 text-sm">
            {filtered.map((q) => (
              <tr key={q.id} className="hover:bg-indigo-500/10 transition">
                <td className="px-5 py-4">
                  <button
                    onClick={() => setEditingQuiz(JSON.parse(JSON.stringify(q)))}
                    className="font-bold text-white hover:text-cyan-300 text-left cursor-pointer transition"
                  >
                    {q.title}
                  </button>
                  <p className="text-xs text-slate-400 mt-0.5 sm:hidden">
                    {q.socCode} · {q.questions.length} Qs
                  </p>
                </td>
                <td className="px-5 py-4 hidden sm:table-cell">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(q.socCode);
                      showToast(`คัดลอกรหัส ${q.socCode} แล้ว`);
                    }}
                    title="Click to copy SOC Code"
                    className="font-mono text-xs px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/25 text-cyan-200 font-semibold hover:bg-indigo-500/30 cursor-pointer"
                  >
                    {q.socCode}
                  </button>
                </td>
                <td className="px-5 py-4 text-slate-300 hidden md:table-cell">
                  {q.questions.length} questions
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={() => setEditingQuiz(JSON.parse(JSON.stringify(q)))}
                      title="Edit"
                      className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleCopy(q.id)}
                      title="Duplicate"
                      className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleExport(q)}
                      title="Download JSON"
                      className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(q.id)}
                      title="Delete"
                      className="p-2 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-slate-400">
                  No quizzes match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Import Modal */}
      {importModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleImportSoc}
            className="bg-[#0F1630] border border-indigo-400/30 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fade-up"
          >
            <div className="px-6 py-4 border-b border-indigo-500/20 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-display">Import Quiz</h3>
              <button
                type="button"
                onClick={() => setImportModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {importError && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">
                  {importError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  GalileQuizz SOC Number
                </label>
                <input
                  type="text"
                  value={socInput}
                  onChange={(e) => setSocInput(e.target.value)}
                  placeholder="e.g. SOC-406854"
                  className="w-full px-3.5 py-2.5 rounded-xl cosmic-input text-sm font-mono uppercase"
                  required
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-950/60 border-t border-indigo-500/20 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setImportModal(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-sm font-bold cursor-pointer"
              >
                Import Quiz
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
