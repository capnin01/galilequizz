import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, Telescope, ArrowRight, Sparkles } from 'lucide-react';
import SocrativeLogo from '../components/SocrativeLogo';
import { apiRequest } from '../lib/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('choice'); // 'choice' | 'student' | 'teacher'
  const [isRegister, setIsRegister] = useState(false);
  const [roomCode, setRoomCode] = useState('SOCRATIVE1');
  const [teacherName, setTeacherName] = useState('');
  const [email, setEmail] = useState('demo@socrative.com');
  const [password, setPassword] = useState('demo');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleStudentJoin = async (e) => {
    e.preventDefault();
    setError('');
    const code = roomCode.trim().toUpperCase();
    if (!code) {
      setError('Please enter a Room Name.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest(`/api/rooms/${encodeURIComponent(code)}/status`);
      navigate(`/student?room=${encodeURIComponent(code)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherLogin = async (e, forceDemo = false) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isRegister && !forceDemo ? '/api/auth/register' : '/api/auth/login';
      const body = forceDemo
        ? { email: 'demo@socrative.com', password: 'demo' }
        : isRegister
        ? { name: teacherName, email, password }
        : { email, password };

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      localStorage.setItem('soc_token', data.token);
      localStorage.setItem('soc_teacher', JSON.stringify(data.teacher));
      navigate('/teacher');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen space-bg flex flex-col text-slate-100">
      {/* Top Bar */}
      <header className="bg-[#0D132E]/85 backdrop-blur-md border-b border-indigo-500/20 px-6 py-4 flex items-center justify-between">
        <button onClick={() => setMode('choice')} className="cursor-pointer">
          <SocrativeLogo light />
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setMode('student');
              setError('');
            }}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
              mode === 'student'
                ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/30'
                : 'text-cyan-300 hover:bg-cyan-500/10'
            }`}
          >
            Student Login
          </button>
          <button
            onClick={() => {
              setMode('teacher');
              setError('');
            }}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
              mode === 'teacher'
                ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            Teacher Login
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        {mode === 'choice' && (
          <div className="max-w-3xl w-full">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-cyan-300 text-xs font-bold uppercase tracking-wider mb-4">
                <Sparkles className="w-3.5 h-3.5" /> Interactive Space Classroom
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold bg-gradient-to-r from-white via-cyan-100 to-indigo-200 bg-clip-text text-transparent mb-3">
                Welcome to GalileQuizz
              </h1>
              <p className="text-slate-400 text-base sm:text-lg">
                Launch live quizzes, Space Races, Exit Tickets, and real-time cosmic assessments.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Student Card */}
              <div
                onClick={() => setMode('student')}
                className="bg-[#131B3A]/90 backdrop-blur-md rounded-2xl border border-indigo-500/25 p-8 shadow-lg hover:shadow-cyan-500/15 hover:border-cyan-400/60 transition cursor-pointer group flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mb-5 group-hover:scale-105 transition">
                  <Rocket className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Student Login</h2>
                <p className="text-sm text-slate-400 mb-6">
                  Enter your mission Room Name to join quizzes, Space Races, and live polls.
                </p>
                <span className="mt-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm group-hover:bg-cyan-400 transition">
                  Board Ship <ArrowRight className="w-4 h-4" />
                </span>
              </div>

              {/* Teacher Card */}
              <div
                onClick={() => setMode('teacher')}
                className="bg-[#131B3A]/90 backdrop-blur-md rounded-2xl border border-indigo-500/25 p-8 shadow-lg hover:shadow-amber-500/15 hover:border-amber-400/60 transition cursor-pointer group flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mb-5 group-hover:scale-105 transition">
                  <Telescope className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Teacher Login</h2>
                <p className="text-sm text-slate-400 mb-6">
                  Command center for launching quizzes, tracking Space Races, and exporting results.
                </p>
                <span className="mt-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm group-hover:bg-amber-400 transition">
                  Mission Control <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>
        )}

        {mode === 'student' && (
          <div className="bg-[#131B3A]/95 backdrop-blur-md rounded-2xl border border-indigo-500/30 shadow-xl w-full max-w-md p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mx-auto mb-3">
                <Rocket className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-white">Student Login</h2>
              <p className="text-sm text-slate-400 mt-1">Enter your teacher&apos;s Room Name</p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleStudentJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Room Name
                </label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SOCRATIVE1"
                  className="w-full px-4 py-3 rounded-xl bg-[#0B1026] border border-indigo-500/30 text-white text-center text-lg font-bold tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-base transition cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Checking Room...' : 'Join Mission'}
              </button>
            </form>

            <p className="text-xs text-center text-slate-500 mt-5">
              Default room: <span className="font-mono font-semibold text-cyan-300">SOCRATIVE1</span>
            </p>
          </div>
        )}

        {mode === 'teacher' && (
          <div className="bg-[#131B3A]/95 backdrop-blur-md rounded-2xl border border-indigo-500/30 shadow-xl w-full max-w-md p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto mb-3">
                <Telescope className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-white">
                {isRegister ? 'Create Teacher Account' : 'Teacher Sign In'}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {isRegister
                  ? 'Register to get your own GalileQuizz classroom'
                  : 'Sign in to GalileQuizz Mission Control'}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={(e) => handleTeacherLogin(e, false)} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    placeholder="e.g. Kru Somchai"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B1026] border border-indigo-500/30 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B1026] border border-indigo-500/30 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B1026] border border-indigo-500/30 text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base transition cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? isRegister
                    ? 'Creating Account...'
                    : 'Signing In...'
                  : isRegister
                  ? 'Create Account'
                  : 'Sign In'}
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError('');
                  if (!isRegister) {
                    setEmail('');
                    setPassword('');
                  } else {
                    setEmail('demo@socrative.com');
                    setPassword('demo');
                  }
                }}
                className="text-xs font-semibold text-cyan-300 hover:underline cursor-pointer"
              >
                {isRegister
                  ? 'Already have an account? Sign In'
                  : 'New teacher? Create a free account'}
              </button>
            </div>

            <div className="mt-5 pt-5 border-t border-indigo-500/20">
              <button
                type="button"
                onClick={() => handleTeacherLogin(null, true)}
                className="w-full py-2.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-cyan-200 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                One-Click Demo Teacher Login
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
