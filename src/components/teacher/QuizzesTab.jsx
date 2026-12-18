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
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async (id) => {
    await apiRequest(`/api/quizzes/${id}/copy`, { method: 'POST' });
    await onRefresh();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this quiz?')) return;
    await apiRequest(`/api/quizzes/${id}`, { method: 'DELETE' });
    await onRefresh();
  };

  const handleExport = (quiz) => {
    const blob = new Blob([JSON.stringify(quiz, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quiz.title.replace(/[^a-z0-9]/gi, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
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
      <div className="space-y-6">
        {/* Editor Header */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <button
              onClick={() => setEditingQuiz(null)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              title="Back to Quizzes"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={editingQuiz.title}
              onChange={(e) => setEditingQuiz({ ...editingQuiz, title: e.target.value })}
              placeholder="Quiz Title"
              className="text-xl font-bold text-[#2B3A42] border-b border-transparent focus:border-[#007A87] focus:outline-none px-1 py-0.5 w-full"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setEditingQuiz(null)}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveQuiz}
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-bold flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save and Exit'}
            </button>
          </div>
        </div>

        {/* Question Cards */}
        <div className="space-y-4">
          {editingQuiz.questions.map((q, qIdx) => (
            <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-[#007A87] text-white text-xs font-bold flex items-center justify-center">
                    {qIdx + 1}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-slate-100 text-slate-600">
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
                    className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveQuestion(qIdx, 1)}
                    disabled={qIdx === editingQuiz.questions.length - 1}
                    className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeQuestion(qIdx)}
                    className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer ml-1"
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#007A87] mb-4"
              />

              {/* Choices for MC / TF */}
              {(q.type === 'MC' || q.type === 'TF') && (
                <div className="space-y-2 mb-4">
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
                            ? 'bg-[#2ECC71] border-[#2ECC71] text-white'
                            : 'bg-white border-slate-300 text-slate-300 hover:border-[#2ECC71]'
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
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#007A87] disabled:bg-slate-50"
                      />

                      {q.type === 'MC' && q.choices.length > 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextChoices = q.choices.filter((_, i) => i !== cIdx);
                            updateQuestion(qIdx, { choices: nextChoices });
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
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
                      className="text-xs font-semibold text-[#007A87] hover:underline mt-1 cursor-pointer"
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
                    placeholder="e.g. Paris, paris"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#007A87]"
                  />
                </div>
              )}

              {/* Explanation */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Explanation (Optional)
                </label>
                <input
                  type="text"
                  value={q.explanation || ''}
                  onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                  placeholder="Shown to students in Instant Feedback mode..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#007A87]"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Add Question Bar */}
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-5 flex flex-wrap items-center justify-center gap-3">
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
            className="px-4 py-2 rounded-lg bg-[#E6F4F5] hover:bg-[#d1ebed] text-[#007A87] text-sm font-bold cursor-pointer"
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
            className="px-4 py-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-sm font-bold cursor-pointer"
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
            className="px-4 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-sm font-bold cursor-pointer"
          >
            + Short Answer
          </button>
        </div>
      </div>
    );
  }

  // ==================== QUIZ LIBRARY ====================
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quizzes or SOC code..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#007A87]"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setImportModal(true)}
            className="px-4 py-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-[#2B3A42] flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#007A87]" /> Import Quiz
          </button>
          <button
            onClick={handleCreateNew}
            className="px-4 py-2.5 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-bold flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Quiz
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3.5">Quiz Name</th>
              <th className="px-5 py-3.5 hidden sm:table-cell">SOC Code</th>
              <th className="px-5 py-3.5 hidden md:table-cell">Questions</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.map((q) => (
              <tr key={q.id} className="hover:bg-slate-50/70 transition">
                <td className="px-5 py-4">
                  <button
                    onClick={() => setEditingQuiz(JSON.parse(JSON.stringify(q)))}
                    className="font-bold text-[#2B3A42] hover:text-[#007A87] text-left cursor-pointer"
                  >
                    {q.title}
                  </button>
                  <p className="text-xs text-slate-400 mt-0.5 sm:hidden">
                    {q.socCode} · {q.questions.length} Qs
                  </p>
                </td>
                <td className="px-5 py-4 hidden sm:table-cell">
                  <span className="font-mono text-xs px-2 py-1 rounded bg-slate-100 text-slate-600 font-semibold">
                    {q.socCode}
                  </span>
                </td>
                <td className="px-5 py-4 text-slate-500 hidden md:table-cell">
                  {q.questions.length} questions
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={() => setEditingQuiz(JSON.parse(JSON.stringify(q)))}
                      title="Edit"
                      className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-[#007A87] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleCopy(q.id)}
                      title="Duplicate"
                      className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-[#007A87] cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleExport(q)}
                      title="Download JSON"
                      className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-[#007A87] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(q.id)}
                      title="Delete"
                      className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleImportSoc}
            className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#2B3A42]">Import Quiz</h3>
              <button
                type="button"
                onClick={() => setImportModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {importError && (
                <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{importError}</div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Socrative SOC Number
                </label>
                <input
                  type="text"
                  value={socInput}
                  onChange={(e) => setSocInput(e.target.value)}
                  placeholder="e.g. SOC-104821"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#007A87]"
                  required
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setImportModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#007A87] hover:bg-[#005F6B] text-white text-sm font-bold cursor-pointer"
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
