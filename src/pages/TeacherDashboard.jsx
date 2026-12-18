import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Rocket,
  FileText,
  DoorOpen,
  BarChart2,
  Activity,
  Users,
  Copy,
  Check,
  LogOut,
  ExternalLink,
  Share2,
  QrCode,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import SocrativeLogo from '../components/SocrativeLogo';
import { socket } from '../lib/socket';
import { apiRequest } from '../lib/api';
import LaunchTab from '../components/teacher/LaunchTab';
import QuizzesTab from '../components/teacher/QuizzesTab';
import RoomsTab from '../components/teacher/RoomsTab';
import ReportsTab from '../components/teacher/ReportsTab';
import ResultsTab from '../components/teacher/ResultsTab';

const TABS = [
  { id: 'LAUNCH', label: 'Launch', icon: Rocket },
  { id: 'QUIZZES', label: 'Quizzes', icon: FileText },
  { id: 'ROOMS', label: 'Rooms', icon: DoorOpen },
  { id: 'REPORTS', label: 'Reports', icon: BarChart2 },
  { id: 'RESULTS', label: 'Results', icon: Activity },
];

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('LAUNCH');
  const [rooms, setRooms] = useState([]);
  const [activeRoomCode, setActiveRoomCode] = useState('SOCRATIVE1');
  const [quizzes, setQuizzes] = useState([]);
  const [reports, setReports] = useState([]);
  const [roomState, setRoomState] = useState(null);
  const [copied, setCopied] = useState(false);
  const [shareModal, setShareModal] = useState(false);
  const [lanUrls, setLanUrls] = useState([]);
  const [qrBaseUrl, setQrBaseUrl] = useState(window.location.origin);

  useEffect(() => {
    if (!localStorage.getItem('soc_token')) {
      navigate('/');
    }
  }, [navigate]);

  const loadData = useCallback(async () => {
    const [rData, qData, repData] = await Promise.all([
      apiRequest('/api/rooms'),
      apiRequest('/api/quizzes'),
      apiRequest('/api/reports'),
    ]);
    setRooms(rData);
    setQuizzes(qData);
    setReports(repData);
    if (rData.length > 0 && !rData.some((r) => r.code === activeRoomCode)) {
      setActiveRoomCode(rData[0].code);
    }
  }, [activeRoomCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!activeRoomCode) return;
    const joinTeacher = () => {
      socket.emit('teacher:join-room', { roomCode: activeRoomCode });
    };
    joinTeacher();

    const handleUpdate = (snapshot) => {
      if (snapshot.roomCode === activeRoomCode) {
        setRoomState(snapshot);
      }
    };
    const handleFinished = () => {
      loadData();
    };

    socket.on('connect', joinTeacher);
    socket.on('room:teacher-update', handleUpdate);
    socket.on('room:activity-finished', handleFinished);

    return () => {
      socket.off('connect', joinTeacher);
      socket.off('room:teacher-update', handleUpdate);
      socket.off('room:activity-finished', handleFinished);
    };
  }, [activeRoomCode, loadData]);

  const handleLaunch = (activityConfig) => {
    socket.emit('teacher:launch-activity', {
      roomCode: activeRoomCode,
      activityConfig,
    });
    setActiveTab('RESULTS');
  };

  const handleFinishActivity = () => {
    socket.emit('teacher:finish-activity', { roomCode: activeRoomCode });
  };

  const handleSimulate = () => {
    socket.emit('teacher:simulate-students', { roomCode: activeRoomCode, count: 6 });
  };

  const handleSetQuestionIndex = (index) => {
    socket.emit('teacher:set-question-index', { roomCode: activeRoomCode, index });
  };

  const handleStartVote = () => {
    socket.emit('teacher:start-vote', { roomCode: activeRoomCode });
  };

  const handleClearRoom = () => {
    if (!confirm('Remove all students from this room?')) return;
    socket.emit('teacher:clear-room', { roomCode: activeRoomCode });
  };

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(activeRoomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const openShareModal = async () => {
    setShareModal(true);
    try {
      const info = await apiRequest('/api/network-info');
      const urls = info.lanUrls || [];
      setLanUrls(urls);
      if (
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
        urls.length > 0
      ) {
        setQrBaseUrl(urls[0]);
      } else {
        setQrBaseUrl(window.location.origin);
      }
    } catch {
      setLanUrls([]);
      setQrBaseUrl(window.location.origin);
    }
  };

  const liveCount = roomState?.studentCount || 0;
  const hasActiveActivity = Boolean(roomState?.activity);
  const sessionToken = roomState?.activity?.sessionToken || '';
  const examQrUrl = `${qrBaseUrl}/student?room=${activeRoomCode}${
    sessionToken ? `&session=${sessionToken}` : ''
  }`;

  useEffect(() => {
    if (!hasActiveActivity && shareModal) {
      setShareModal(false);
    }
  }, [hasActiveActivity, shareModal]);

  return (
    <div className="min-h-screen space-bg flex flex-col">
      {/* GalileQuizz Space Navbar */}
      <header className="bg-[#0D132E]/95 backdrop-blur-md text-white border-b border-indigo-500/30 shadow-lg sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Left: Logo + Room Badge */}
            <div className="flex items-center gap-4">
              <button onClick={() => setActiveTab('LAUNCH')} className="cursor-pointer">
                <SocrativeLogo light />
              </button>

              <button
                onClick={copyRoomCode}
                title="Click to copy Room Name"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 hover:bg-indigo-500/30 transition text-sm font-mono font-bold tracking-wider text-cyan-200 cursor-pointer"
              >
                <span>{activeRoomCode}</span>
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5 opacity-80" />}
              </button>
            </div>

            {/* Right: Student Count + Open Student Tab + Sign Out */}
            <div className="flex items-center gap-3">
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/25 text-xs font-bold text-cyan-200"
                title="Students currently in room"
              >
                <Users className="w-4 h-4" />
                <span>{liveCount}</span>
              </div>

              <a
                href={`/student?room=${activeRoomCode}`}
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition"
              >
                Student View <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                onClick={() => {
                  localStorage.removeItem('soc_token');
                  localStorage.removeItem('soc_teacher');
                  navigate('/');
                }}
                className="p-2 rounded-lg hover:bg-white/15 text-white/90 hover:text-white cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto -mb-px">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const showPulse = tab.id === 'RESULTS' && hasActiveActivity;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'border-cyan-400 text-cyan-300 bg-indigo-500/15 rounded-t-lg'
                      : 'border-transparent text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {showPulse && (
                    <span className="w-2 h-2 rounded-full bg-[#F26522] animate-pulse" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 text-[#2B3A42]">
        {activeTab === 'LAUNCH' && (
          <LaunchTab
            quizzes={quizzes}
            activeActivity={roomState?.activity}
            onLaunch={handleLaunch}
            onGoToResults={() => setActiveTab('RESULTS')}
          />
        )}

        {activeTab === 'QUIZZES' && (
          <QuizzesTab quizzes={quizzes} onRefresh={loadData} />
        )}

        {activeTab === 'ROOMS' && (
          <RoomsTab
            rooms={rooms}
            activeRoomCode={activeRoomCode}
            onSelectRoom={(code) => {
              setActiveRoomCode(code);
              setActiveTab('LAUNCH');
            }}
            onRefresh={loadData}
            onClearRoom={handleClearRoom}
            liveStudentsCount={liveCount}
          />
        )}

        {activeTab === 'REPORTS' && (
          <ReportsTab reports={reports} onRefresh={loadData} />
        )}

        {activeTab === 'RESULTS' && (
          <ResultsTab
            roomState={roomState}
            onFinish={handleFinishActivity}
            onSimulate={handleSimulate}
            onSetQuestionIndex={handleSetQuestionIndex}
            onStartVote={handleStartVote}
            onGoToLaunch={() => setActiveTab('LAUNCH')}
            onOpenQr={openShareModal}
            onRemoveStudent={(studentId) =>
              socket.emit('teacher:remove-student', { roomCode: activeRoomCode, studentId })
            }
          />
        )}
      </main>

      {/* Share Classroom & QR Modal (Active Exam Only) */}
      {shareModal && hasActiveActivity && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-[#2B3A42]">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[#007A87]" />
                <h3 className="text-lg font-bold text-[#2B3A42]">QR Code ห้องสอบที่เปิดอยู่</h3>
              </div>
              <button
                onClick={() => setShareModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* QR Code Box */}
              <div className="bg-white border-2 border-[#007A87]/20 rounded-2xl p-5 flex flex-col items-center text-center shadow-xs">
                <p className="text-xs font-bold text-[#F26522] mb-2">
                  {roomState?.activity?.title}
                </p>
                <QRCodeSVG
                  value={examQrUrl}
                  size={200}
                  level="M"
                  includeMargin={true}
                />
                <p className="text-xs text-slate-500 mt-2">
                  QR นี้ใช้ได้เฉพาะการสอบรอบนี้ และจะเปลี่ยนใหม่เมื่อเปิดสอบครั้งถัดไป
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#E6F4F5] text-[#007A87] font-mono font-extrabold text-sm tracking-widest">
                    {activeRoomCode}
                  </span>
                  {sessionToken && (
                    <span className="px-3 py-1 rounded-full bg-orange-50 text-[#F26522] font-mono font-bold text-xs">
                      รอบ: {sessionToken}
                    </span>
                  )}
                </div>
              </div>

              {/* Network URL Selector for QR */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  QR Target URL (เลือก IP ให้ตรงกับ Wi-Fi ห้องเรียน)
                </p>
                <select
                  value={qrBaseUrl}
                  onChange={(e) => setQrBaseUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#007A87]"
                >
                  {lanUrls.map((url) => (
                    <option key={url} value={url}>
                      {url}/student?room={activeRoomCode}&amp;session={sessionToken} (Classroom Wi-Fi)
                    </option>
                  ))}
                  <option value={window.location.origin}>
                    {window.location.origin}/student?room={activeRoomCode}&amp;session={sessionToken} (Current Browser)
                  </option>
                </select>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Copy Join Link
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={examQrUrl}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-mono"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(examQrUrl);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#007A87] text-white text-xs font-bold cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
