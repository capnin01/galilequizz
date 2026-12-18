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
  QrCode,
  X,
  Maximize2,
  Minimize2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import SocrativeLogo from '../components/SocrativeLogo';
import { socket } from '../lib/socket';
import { apiRequest } from '../lib/api';
import { useToast } from '../components/ToastProvider';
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
  const showToast = useToast();
  const [activeTab, setActiveTab] = useState('LAUNCH');
  const [rooms, setRooms] = useState([]);
  const [activeRoomCode, setActiveRoomCode] = useState('SOCRATIVE1');
  const [quizzes, setQuizzes] = useState([]);
  const [reports, setReports] = useState([]);
  const [roomState, setRoomState] = useState(null);
  const [copied, setCopied] = useState(false);
  const [shareModal, setShareModal] = useState(false);
  const [qrFullscreen, setQrFullscreen] = useState(false);
  const [lanUrls, setLanUrls] = useState([]);
  const [qrBaseUrl, setQrBaseUrl] = useState(window.location.origin);
  const [wsConnected, setWsConnected] = useState(socket.connected);

  useEffect(() => {
    if (!localStorage.getItem('soc_token')) {
      navigate('/');
    }
  }, [navigate]);

  const loadData = useCallback(async () => {
    try {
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
    } catch {
      // handled by apiRequest redirect if 401
    }
  }, [activeRoomCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onConnect = () => setWsConnected(true);
    const onDisconnect = () => setWsConnected(false);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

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
      showToast('จบการสอบและบันทึกรายงานแล้ว');
    };

    socket.on('connect', joinTeacher);
    socket.on('room:teacher-update', handleUpdate);
    socket.on('room:activity-finished', handleFinished);

    return () => {
      socket.off('connect', joinTeacher);
      socket.off('room:teacher-update', handleUpdate);
      socket.off('room:activity-finished', handleFinished);
    };
  }, [activeRoomCode, loadData, showToast]);

  const handleLaunch = (activityConfig) => {
    socket.emit('teacher:launch-activity', {
      roomCode: activeRoomCode,
      activityConfig,
    });
    setActiveTab('RESULTS');
    showToast('เปิดห้องสอบเรียบร้อยแล้ว! กด QR เข้าสอบเพื่อแสดงให้นักเรียนสแกน');
  };

  const handleFinishActivity = () => {
    socket.emit('teacher:finish-activity', { roomCode: activeRoomCode });
  };

  const handleSimulate = () => {
    socket.emit('teacher:simulate-students', { roomCode: activeRoomCode, count: 6 });
    showToast('กำลังจำลองนักเรียน 6 คน...', 'info');
  };

  const handleSetQuestionIndex = (index) => {
    socket.emit('teacher:set-question-index', { roomCode: activeRoomCode, index });
  };

  const handleStartVote = () => {
    socket.emit('teacher:start-vote', { roomCode: activeRoomCode });
    showToast('เปิดโหวตคำตอบแล้ว');
  };

  const handleClearRoom = () => {
    if (!confirm('Remove all students from this room?')) return;
    socket.emit('teacher:clear-room', { roomCode: activeRoomCode });
    showToast('เคลียร์นักเรียนทั้งหมดออกจากห้องแล้ว', 'info');
  };

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(activeRoomCode);
    setCopied(true);
    showToast(`คัดลอกรหัสห้อง ${activeRoomCode} แล้ว`);
    setTimeout(() => setCopied(false), 1500);
  };

  const openShareModal = async () => {
    setShareModal(true);
    setQrFullscreen(false);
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
      setQrFullscreen(false);
    }
  }, [hasActiveActivity, shareModal]);

  return (
    <div className="min-h-screen space-bg flex flex-col text-slate-100">
      {/* GalileQuizz Space Navbar */}
      <header className="bg-[#0A0F24]/90 backdrop-blur-xl text-white border-b border-indigo-500/25 shadow-xl sticky top-0 z-30">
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
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/30 hover:bg-indigo-500/25 transition text-sm font-mono font-bold tracking-wider text-cyan-200 cursor-pointer"
              >
                <span>{activeRoomCode}</span>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5 opacity-80" />
                )}
              </button>
            </div>

            {/* Right: Connection + Student Count + Student Tab + Sign Out */}
            <div className="flex items-center gap-2.5">
              <div
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  wsConnected
                    ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-400/30 text-amber-300 animate-pulse'
                }`}
                title={wsConnected ? 'Real-time connected' : 'Reconnecting...'}
              >
                {wsConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                <span>{wsConnected ? 'Live' : 'Syncing'}</span>
              </div>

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
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition"
              >
                Student View <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                onClick={() => {
                  localStorage.removeItem('soc_token');
                  localStorage.removeItem('soc_teacher');
                  navigate('/');
                }}
                className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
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
                      ? 'border-cyan-400 text-cyan-300 bg-indigo-500/15 rounded-t-xl'
                      : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {showPulse && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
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
              showToast(`สลับไปยังห้อง ${code} แล้ว`, 'info');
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
            onRemoveDisconnected={() =>
              socket.emit('teacher:remove-disconnected', { roomCode: activeRoomCode })
            }
          />
        )}
      </main>

      {/* Share Classroom & QR Modal (Active Exam Only + Projector Fullscreen Mode) */}
      {shareModal && hasActiveActivity && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div
            className={`bg-[#0F1630] border border-indigo-400/35 rounded-2xl shadow-2xl overflow-hidden animate-fade-up transition-all ${
              qrFullscreen ? 'max-w-2xl w-full' : 'max-w-md w-full'
            }`}
          >
            <div className="px-6 py-4 border-b border-indigo-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-cyan-300" />
                <h3 className="text-lg font-bold text-white font-display">
                  QR Code ห้องสอบที่เปิดอยู่
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setQrFullscreen(!qrFullscreen)}
                  title={qrFullscreen ? 'ย่อขนาด' : 'ขยายเต็มจอสำหรับโปรเจกเตอร์'}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-cyan-300 cursor-pointer"
                >
                  {qrFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  onClick={() => setShareModal(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              {/* Crisp White QR Canvas for instant mobile camera focus */}
              <div className="bg-white rounded-2xl p-6 flex flex-col items-center text-center shadow-lg">
                <p className="text-sm font-bold text-indigo-900 mb-3">
                  {roomState?.activity?.title}
                </p>
                <QRCodeSVG
                  value={examQrUrl}
                  size={qrFullscreen ? 320 : 210}
                  level="M"
                  includeMargin={true}
                />
                <p className="text-xs text-slate-500 mt-2">
                  QR นี้ใช้ได้เฉพาะการสอบรอบนี้ และจะเปลี่ยนใหม่เมื่อเปิดสอบครั้งถัดไป
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="px-4 py-1.5 rounded-full bg-indigo-950 text-cyan-300 font-mono font-extrabold text-lg tracking-widest">
                    {activeRoomCode}
                  </span>
                  {sessionToken && (
                    <span className="px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-800 font-mono font-bold text-sm">
                      รอบ: {sessionToken}
                    </span>
                  )}
                </div>
              </div>

              {!qrFullscreen && (
                <>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      QR Target URL
                    </p>
                    <select
                      value={qrBaseUrl}
                      onChange={(e) => setQrBaseUrl(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl cosmic-input text-xs font-mono truncate"
                    >
                      {lanUrls.map((url) => (
                        <option key={url} value={url} className="bg-[#0F1630]">
                          Wi-Fi — {url}
                        </option>
                      ))}
                      <option value={window.location.origin} className="bg-[#0F1630]">
                        Current — {window.location.origin}
                      </option>
                    </select>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Copy Join Link
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={examQrUrl}
                        className="flex-1 px-3 py-2 rounded-xl cosmic-input text-xs font-mono"
                      />
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(examQrUrl);
                          showToast('คัดลอกลิงก์เข้าสอบแล้ว');
                        }}
                        className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
