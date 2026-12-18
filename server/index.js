const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const os = require('os');
const {
  readDb,
  writeDb,
  generateSocCode,
  uuidv4,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  readLiveState,
  writeLiveState,
} = require('./store');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Lightweight in-memory sliding-window rate limiter
const rateBuckets = new Map();
function createRateLimit(maxHits, windowMs) {
  return (req, res, next) => {
    const key = `${req.path}:${req.ip}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (hits.length >= maxHits) {
      return res.status(429).json({ error: 'Too many requests. Please try again in a moment.' });
    }
    hits.push(now);
    rateBuckets.set(key, hits);
    next();
  };
}
const authRateLimit = createRateLimit(30, 60 * 1000);
const joinRateLimit = createRateLimit(60, 60 * 1000);

const TEAM_COLORS = [
  { id: 'team-1', name: 'Blue', color: '#3498DB', bg: '#EBF5FB' },
  { id: 'team-2', name: 'Magenta', color: '#E91E63', bg: '#FCE4EC' },
  { id: 'team-3', name: 'Lime', color: '#2ECC71', bg: '#EAFAF1' },
  { id: 'team-4', name: 'Peach', color: '#FF9800', bg: '#FFF3E0' },
  { id: 'team-5', name: 'Violet', color: '#9B59B6', bg: '#F5EEF8' },
  { id: 'team-6', name: 'Teal', color: '#007A87', bg: '#E6F4F5' },
  { id: 'team-7', name: 'Crimson', color: '#E74C3C', bg: '#FDEDEC' },
  { id: 'team-8', name: 'Indigo', color: '#3F51B5', bg: '#E8EAF6' },
  { id: 'team-9', name: 'Amber', color: '#FFC107', bg: '#FFF8E1' },
  { id: 'team-10', name: 'Cyan', color: '#00BCD4', bg: '#E0F7FA' },
];

// In-memory live room state (hydrated from disk on startup)
const activeRooms = new Map();
const persistedLive = readLiveState();
for (const [code, state] of Object.entries(persistedLive)) {
  activeRooms.set(code, state);
}

function getOrCreateLiveRoom(roomCode) {
  const code = roomCode.toUpperCase();
  if (!activeRooms.has(code)) {
    activeRooms.set(code, {
      roomCode: code,
      students: {},
      activity: null,
    });
  }
  return activeRooms.get(code);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function gradeAnswer(question, answerValue, answerText) {
  if (!question) return null;
  if (question.type === 'MC' || question.type === 'TF') {
    const choice = (question.choices || []).find((c) => c.id === answerValue);
    if (!choice) return false;
    return Boolean(choice.isCorrect);
  }
  if (question.type === 'SA') {
    const correctList = question.correctAnswers || [];
    if (correctList.length === 0) return null; // ungraded / open-ended
    const normalized = String(answerText || answerValue || '').trim().toLowerCase();
    return correctList.some((ans) => String(ans).trim().toLowerCase() === normalized);
  }
  return null;
}

function computeRoomSnapshotForTeacher(liveRoom) {
  const studentsList = Object.values(liveRoom.students).map((s) => {
    const activity = liveRoom.activity;
    let score = 0;
    let gradableTotal = 0;
    let answeredCount = 0;

    if (activity && activity.questions) {
      for (const q of activity.questions) {
        const hasCorrectKey =
          q.type === 'MC' ||
          q.type === 'TF' ||
          (q.type === 'SA' && q.correctAnswers && q.correctAnswers.length > 0);
        if (hasCorrectKey) gradableTotal++;
        const ans = s.answers[q.id];
        if (ans) {
          answeredCount++;
          if (ans.isCorrect === true) score++;
        }
      }
    }

    const totalQuestions = activity?.questions?.length || 0;
    const progress = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
    const percentage = gradableTotal > 0 ? Math.round((score / gradableTotal) * 100) : 0;

    return {
      id: s.id,
      name: s.name,
      teamId: s.teamId,
      connected: s.connected,
      joinedAt: s.joinedAt,
      answers: s.answers,
      finished: s.finished,
      score,
      gradableTotal,
      answeredCount,
      progress,
      percentage,
      cheatCount: s.cheatCount || 0,
      cheatEvents: s.cheatEvents || [],
    };
  });

  // Compute Space Race team progress if active
  let spaceRaceTeams = [];
  if (liveRoom.activity?.type === 'SPACE_RACE' && liveRoom.activity.spaceRace) {
    const sr = liveRoom.activity.spaceRace;
    const totalQuestions = liveRoom.activity.questions.length || 1;
    spaceRaceTeams = sr.teams.map((team) => {
      const members = studentsList.filter((s) => s.teamId === team.id);
      const totalCorrect = members.reduce((sum, m) => sum + m.score, 0);
      const maxPossible = Math.max(members.length, 1) * totalQuestions;
      const progress = Math.min(100, Math.round((totalCorrect / maxPossible) * 100));
      return {
        ...team,
        memberCount: members.length,
        totalCorrect,
        progress,
      };
    });
  }

  return {
    roomCode: liveRoom.roomCode,
    studentCount: studentsList.filter((s) => s.connected).length,
    totalStudents: studentsList.length,
    students: studentsList,
    activity: liveRoom.activity
      ? {
          ...liveRoom.activity,
          spaceRace: liveRoom.activity.spaceRace
            ? { ...liveRoom.activity.spaceRace, teams: spaceRaceTeams }
            : null,
        }
      : null,
  };
}

function sanitizeActivityForStudent(activity, student) {
  if (!activity) return null;
  const settings = activity.settings || {};

  // Build questions without leaking isCorrect unless already answered in instant feedback
  const questions = (activity.questions || []).map((q) => {
    const studentAns = student?.answers?.[q.id];
    const showFeedback = settings.deliveryMethod === 'INSTANT_FEEDBACK' && settings.showQuestionFeedback !== false && Boolean(studentAns);

    let choices = q.choices || [];
    if (settings.shuffleAnswers && q.type === 'MC' && !student?._shuffledChoices?.[q.id]) {
      // Keep consistent order if already stored, otherwise return as-is (server can shuffle once per activity or client)
    }

    return {
      id: q.id,
      type: q.type,
      question: String(q.question || '').replace(/^\d+\.\s*/, ''),
      image: q.image || null,
      choices: choices.map((c) => ({
        id: c.id,
        text: c.text,
        ...(showFeedback ? { isCorrect: c.isCorrect } : {}),
      })),
      ...(showFeedback ? { explanation: q.explanation || '', correctAnswers: q.correctAnswers || [] } : {}),
    };
  });

  return {
    id: activity.id,
    type: activity.type,
    title: activity.title,
    startedAt: activity.startedAt,
    endsAt: activity.endsAt || null,
    settings: activity.settings,
    currentTeacherQuestionIndex: activity.currentTeacherQuestionIndex || 0,
    questions,
    spaceRace: activity.spaceRace
      ? {
          icon: activity.spaceRace.icon,
          autoAssign: activity.spaceRace.autoAssign,
          teams: activity.spaceRace.teams,
        }
      : null,
    shortAnswerVote: activity.shortAnswerVote || null,
  };
}

function broadcastRoomState(roomCode) {
  const code = roomCode.toUpperCase();
  const liveRoom = getOrCreateLiveRoom(code);
  const teacherSnapshot = computeRoomSnapshotForTeacher(liveRoom);

  io.to(`teacher:${code}`).emit('room:teacher-update', teacherSnapshot);

  // Send personalized sanitized state to each connected student
  Object.values(liveRoom.students).forEach((stu) => {
    if (stu.socketId) {
      io.to(stu.socketId).emit('room:student-update', {
        roomCode: code,
        student: {
          id: stu.id,
          name: stu.name,
          teamId: stu.teamId,
          answers: stu.answers,
          finished: stu.finished,
        },
        activity: sanitizeActivityForStudent(liveRoom.activity, stu),
      });
    }
  });
  // Persist live room state to disk
  try {
    writeLiveState(activeRooms);
  } catch (err) {
    console.error('Failed to persist live state:', err.message);
  }
}

// ==================== AUTH MIDDLEWARE ====================

function requireTeacher(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload || !payload.teacherId) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.teacherId = payload.teacherId;
  next();
}

function getLanUrls(port) {
  const urls = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    for (const iface of list || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        urls.push(`http://${iface.address}:${port}`);
      }
    }
  }
  return urls;
}

// ==================== REST API ====================

app.get('/api/health', (req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

app.get('/api/network-info', (req, res) => {
  const port = process.env.PORT || 3001;
  res.json({ lanUrls: getLanUrls(port) });
});

app.post('/api/auth/login', authRateLimit, (req, res) => {
  const { email, password } = req.body || {};
  const db = readDb();
  const teacher = db.teachers.find(
    (t) => t.email.toLowerCase() === String(email || '').trim().toLowerCase()
  );

  if (!teacher || !verifyPassword(password, teacher.password)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const rooms = db.rooms.filter((r) => r.teacherId === teacher.id);
  const token = signToken({ teacherId: teacher.id, email: teacher.email });
  res.json({
    token,
    teacher: { id: teacher.id, name: teacher.name, email: teacher.email },
    rooms,
  });
});

app.post('/api/auth/register', authRateLimit, (req, res) => {
  const { name, email, password, roomCode } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();
  if (!cleanName || !cleanEmail || !password || String(password).length < 4) {
    return res.status(400).json({ error: 'Name, email, and password (min 4 chars) are required.' });
  }

  const db = readDb();
  if (db.teachers.some((t) => t.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const teacherId = 'teacher-' + uuidv4().slice(0, 8);
  const teacher = {
    id: teacherId,
    name: cleanName,
    email: cleanEmail,
    password: hashPassword(password),
  };
  db.teachers.push(teacher);

  const desiredCode = String(roomCode || cleanName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6) + Math.floor(100 + Math.random() * 900))
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  const finalCode = db.rooms.some((r) => r.code === desiredCode)
    ? `${desiredCode}${Math.floor(10 + Math.random() * 89)}`
    : desiredCode;

  const newRoom = {
    id: uuidv4(),
    code: finalCode,
    name: `${cleanName}'s Room`,
    teacherId,
    locked: false,
    createdAt: new Date().toISOString(),
  };
  db.rooms.push(newRoom);
  writeDb(db);

  const token = signToken({ teacherId, email: cleanEmail });
  res.json({
    token,
    teacher: { id: teacherId, name: cleanName, email: cleanEmail },
    rooms: [newRoom],
  });
});

app.get('/api/rooms/:code/status', joinRateLimit, (req, res) => {
  const code = req.params.code.toUpperCase().trim();
  const db = readDb();
  const room = db.rooms.find((r) => r.code.toUpperCase() === code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found. Please check the Room Name.' });
  }
  if (room.locked) {
    return res.status(403).json({ error: 'This room is currently locked by the teacher.' });
  }
  res.json({ exists: true, room: { id: room.id, code: room.code, name: room.name } });
});

app.get('/api/rooms', requireTeacher, (req, res) => {
  const db = readDb();
  const roomsWithCounts = db.rooms.map((r) => {
    const live = activeRooms.get(r.code.toUpperCase());
    const studentCount = live
      ? Object.values(live.students).filter((s) => s.connected).length
      : 0;
    return { ...r, studentCount };
  });
  res.json(roomsWithCounts);
});

app.post('/api/rooms', requireTeacher, (req, res) => {
  const { code, name } = req.body || {};
  const cleanCode = String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  if (!cleanCode) {
    return res.status(400).json({ error: 'Room code is required (letters and numbers).' });
  }
  const db = readDb();
  if (db.rooms.some((r) => r.code.toUpperCase() === cleanCode)) {
    return res.status(409).json({ error: 'Room code already exists.' });
  }
  const newRoom = {
    id: uuidv4(),
    code: cleanCode,
    name: name || cleanCode,
    teacherId: db.teachers[0]?.id || 'teacher-demo-1',
    locked: false,
    createdAt: new Date().toISOString(),
  };
  db.rooms.push(newRoom);
  writeDb(db);
  res.json(newRoom);
});

app.put('/api/rooms/:id', requireTeacher, (req, res) => {
  const db = readDb();
  const idx = db.rooms.findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Room not found' });

  const oldCode = db.rooms[idx].code;
  const { code, name, locked } = req.body || {};
  if (code !== undefined) {
    const cleanCode = String(code).toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
    if (!cleanCode) return res.status(400).json({ error: 'Invalid room code' });
    if (db.rooms.some((r, i) => i !== idx && r.code.toUpperCase() === cleanCode)) {
      return res.status(409).json({ error: 'Room code already in use' });
    }
    db.rooms[idx].code = cleanCode;
    if (activeRooms.has(oldCode) && oldCode !== cleanCode) {
      const live = activeRooms.get(oldCode);
      live.roomCode = cleanCode;
      activeRooms.set(cleanCode, live);
      activeRooms.delete(oldCode);
    }
  }
  if (name !== undefined) db.rooms[idx].name = name;
  if (locked !== undefined) db.rooms[idx].locked = Boolean(locked);

  writeDb(db);
  res.json(db.rooms[idx]);
});

app.delete('/api/rooms/:id', requireTeacher, (req, res) => {
  const db = readDb();
  if (db.rooms.length <= 1) {
    return res.status(400).json({ error: 'You must keep at least one room.' });
  }
  db.rooms = db.rooms.filter((r) => r.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// Quizzes API
app.get('/api/quizzes', requireTeacher, (req, res) => {
  const db = readDb();
  res.json(db.quizzes);
});

app.post('/api/quizzes', requireTeacher, (req, res) => {
  const db = readDb();
  const now = new Date().toISOString();
  const quiz = {
    id: uuidv4(),
    socCode: generateSocCode(),
    title: req.body.title || 'Untitled Quiz',
    subject: req.body.subject || 'General',
    teacherId: db.teachers[0]?.id || 'teacher-demo-1',
    createdAt: now,
    updatedAt: now,
    questions: (req.body.questions || []).map((q) => ({
      ...q,
      id: q.id || uuidv4(),
    })),
  };
  db.quizzes.unshift(quiz);
  writeDb(db);
  res.json(quiz);
});

app.put('/api/quizzes/:id', requireTeacher, (req, res) => {
  const db = readDb();
  const idx = db.quizzes.findIndex((q) => q.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Quiz not found' });

  db.quizzes[idx] = {
    ...db.quizzes[idx],
    title: req.body.title ?? db.quizzes[idx].title,
    subject: req.body.subject ?? db.quizzes[idx].subject,
    questions: (req.body.questions ?? db.quizzes[idx].questions).map((q) => ({
      ...q,
      id: q.id || uuidv4(),
    })),
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  res.json(db.quizzes[idx]);
});

app.delete('/api/quizzes/:id', requireTeacher, (req, res) => {
  const db = readDb();
  db.quizzes = db.quizzes.filter((q) => q.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

app.post('/api/quizzes/:id/copy', requireTeacher, (req, res) => {
  const db = readDb();
  const orig = db.quizzes.find((q) => q.id === req.params.id);
  if (!orig) return res.status(404).json({ error: 'Quiz not found' });
  const now = new Date().toISOString();
  const copy = {
    ...JSON.parse(JSON.stringify(orig)),
    id: uuidv4(),
    socCode: generateSocCode(),
    title: `Copy of ${orig.title}`,
    createdAt: now,
    updatedAt: now,
  };
  db.quizzes.unshift(copy);
  writeDb(db);
  res.json(copy);
});

app.post('/api/quizzes/import', requireTeacher, (req, res) => {
  const { socCode, quizData } = req.body || {};
  const db = readDb();
  const now = new Date().toISOString();

  if (socCode) {
    const found = db.quizzes.find(
      (q) => q.socCode.toUpperCase() === String(socCode).trim().toUpperCase()
    );
    if (!found) {
      return res.status(404).json({ error: `No quiz found with SOC code "${socCode}"` });
    }
    const imported = {
      ...JSON.parse(JSON.stringify(found)),
      id: uuidv4(),
      socCode: generateSocCode(),
      title: `${found.title} (Imported)`,
      createdAt: now,
      updatedAt: now,
    };
    db.quizzes.unshift(imported);
    writeDb(db);
    return res.json(imported);
  }

  if (quizData && quizData.title && Array.isArray(quizData.questions)) {
    const imported = {
      id: uuidv4(),
      socCode: generateSocCode(),
      title: quizData.title,
      subject: quizData.subject || 'General',
      teacherId: db.teachers[0]?.id || 'teacher-demo-1',
      createdAt: now,
      updatedAt: now,
      questions: quizData.questions.map((q) => ({ ...q, id: uuidv4() })),
    };
    db.quizzes.unshift(imported);
    writeDb(db);
    return res.json(imported);
  }

  res.status(400).json({ error: 'Provide a valid SOC code or quiz JSON.' });
});

// Reports API
app.get('/api/reports', requireTeacher, (req, res) => {
  const db = readDb();
  res.json(db.reports);
});

app.delete('/api/reports/:id', requireTeacher, (req, res) => {
  const db = readDb();
  db.reports = db.reports.filter((r) => r.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// ==================== SOCKET.IO ====================

io.on('connection', (socket) => {
  socket.on('teacher:join-room', ({ roomCode }) => {
    if (!roomCode) return;
    const code = roomCode.toUpperCase();
    socket.join(`teacher:${code}`);
    const liveRoom = getOrCreateLiveRoom(code);
    socket.emit('room:teacher-update', computeRoomSnapshotForTeacher(liveRoom));
  });

  socket.on('teacher:launch-activity', ({ roomCode, activityConfig }) => {
    if (!roomCode || !activityConfig) return;
    const code = roomCode.toUpperCase();
    const liveRoom = getOrCreateLiveRoom(code);
    const db = readDb();

    // Auto-archive any previous active activity with responses so data is never lost
    if (liveRoom.activity) {
      const prevSnapshot = computeRoomSnapshotForTeacher(liveRoom);
      const hasResponses = prevSnapshot.students.some((s) => s.answeredCount > 0);
      if (hasResponses) {
        db.reports.unshift({
          id: uuidv4(),
          activityType: liveRoom.activity.type,
          title: `${liveRoom.activity.title} (Auto-Saved)`,
          roomCode: code,
          createdAt: liveRoom.activity.startedAt,
          finishedAt: new Date().toISOString(),
          questions: liveRoom.activity.questions,
          students: prevSnapshot.students,
        });
        writeDb(db);
      }
    }

    let questions = [];
    let title = activityConfig.title || 'Activity';

    if (
      activityConfig.type === 'QUIZ' ||
      activityConfig.type === 'SPACE_RACE'
    ) {
      const quiz = db.quizzes.find((q) => q.id === activityConfig.quizId);
      if (!quiz) return;
      title = quiz.title;
      questions = JSON.parse(JSON.stringify(quiz.questions));
      if (activityConfig.settings?.shuffleQuestions) {
        questions = shuffleArray(questions);
      }
      if (activityConfig.settings?.shuffleAnswers) {
        questions = questions.map((q) =>
          q.type === 'MC' ? { ...q, choices: shuffleArray(q.choices) } : q
        );
      }
    } else if (activityConfig.type === 'EXIT_TICKET') {
      title = 'Exit Ticket';
      questions = [
        {
          id: 'exit-1',
          type: 'MC',
          question: 'How well did you understand today\'s material?',
          choices: [
            { id: 'ex1-a', text: 'Totally got it!', isCorrect: null },
            { id: 'ex1-b', text: 'Pretty well', isCorrect: null },
            { id: 'ex1-c', text: 'Not very well', isCorrect: null },
            { id: 'ex1-d', text: 'Not at all', isCorrect: null },
          ],
        },
        {
          id: 'exit-2',
          type: 'SA',
          question: 'What did you learn in today\'s class?',
          correctAnswers: [],
        },
        {
          id: 'exit-3',
          type: 'SA',
          question: 'Please answer the teacher\'s question on the board.',
          correctAnswers: [],
        },
      ];
    } else if (activityConfig.type === 'QUICK_MC') {
      title = 'Quick Question: Multiple Choice';
      questions = [
        {
          id: 'qq-mc-1',
          type: 'MC',
          question: activityConfig.prompt || 'Select the best answer:',
          choices: [
            { id: 'A', text: 'A', isCorrect: null },
            { id: 'B', text: 'B', isCorrect: null },
            { id: 'C', text: 'C', isCorrect: null },
            { id: 'D', text: 'D', isCorrect: null },
            { id: 'E', text: 'E', isCorrect: null },
          ],
        },
      ];
    } else if (activityConfig.type === 'QUICK_TF') {
      title = 'Quick Question: True / False';
      questions = [
        {
          id: 'qq-tf-1',
          type: 'TF',
          question: activityConfig.prompt || 'True or False?',
          choices: [
            { id: 'true', text: 'True', isCorrect: null },
            { id: 'false', text: 'False', isCorrect: null },
          ],
        },
      ];
    } else if (activityConfig.type === 'QUICK_SA') {
      title = 'Quick Question: Short Answer';
      questions = [
        {
          id: 'qq-sa-1',
          type: 'SA',
          question: activityConfig.prompt || 'Enter your response below:',
          correctAnswers: [],
        },
      ];
    }

    // Reset all students' answers for the new activity
    const studentList = Object.values(liveRoom.students);
    let spaceRace = null;
    if (activityConfig.type === 'SPACE_RACE') {
      const numTeams = Math.min(Math.max(Number(activityConfig.numTeams) || 4, 2), 10);
      const teams = TEAM_COLORS.slice(0, numTeams);
      const autoAssign = activityConfig.autoAssign !== false;
      spaceRace = {
        numTeams,
        autoAssign,
        icon: activityConfig.icon || 'rocket',
        teams,
      };
      studentList.forEach((stu, idx) => {
        stu.teamId = autoAssign ? teams[idx % teams.length].id : null;
      });
    } else {
      studentList.forEach((stu) => {
        stu.teamId = null;
      });
    }

    studentList.forEach((stu) => {
      stu.answers = {};
      stu.finished = false;
      stu.cheatCount = 0;
      stu.cheatEvents = [];
    });

    const timeLimitMin = Number(activityConfig.settings?.timeLimitMinutes) || 0;
    const nowMs = Date.now();
    const endsAt = timeLimitMin > 0 ? new Date(nowMs + timeLimitMin * 60 * 1000).toISOString() : null;

    liveRoom.activity = {
      id: uuidv4(),
      sessionToken: uuidv4().slice(0, 8).toUpperCase(),
      type: activityConfig.type,
      title,
      quizId: activityConfig.quizId || null,
      startedAt: new Date(nowMs).toISOString(),
      endsAt,
      settings: activityConfig.settings || {
        deliveryMethod: 'INSTANT_FEEDBACK',
        requireNames: true,
        shuffleQuestions: false,
        shuffleAnswers: false,
        showQuestionFeedback: true,
        showFinalScore: true,
      },
      currentTeacherQuestionIndex: 0,
      questions,
      spaceRace,
      shortAnswerVote: { active: false, options: [], votes: {} },
    };

    broadcastRoomState(code);
  });

  socket.on('teacher:set-question-index', ({ roomCode, index }) => {
    const code = roomCode?.toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.activity) return;
    const maxIdx = liveRoom.activity.questions.length - 1;
    liveRoom.activity.currentTeacherQuestionIndex = Math.max(0, Math.min(index, maxIdx));
    broadcastRoomState(code);
  });

  socket.on('teacher:start-vote', ({ roomCode }) => {
    const code = roomCode?.toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.activity || liveRoom.activity.type !== 'QUICK_SA') return;

    const qId = liveRoom.activity.questions[0].id;
    const uniqueResponses = [];
    const seen = new Set();
    Object.values(liveRoom.students).forEach((s) => {
      const text = s.answers[qId]?.text?.trim();
      if (text && !seen.has(text.toLowerCase())) {
        seen.add(text.toLowerCase());
        uniqueResponses.push(text);
      }
    });

    liveRoom.activity.shortAnswerVote = {
      active: true,
      options: uniqueResponses,
      votes: {},
    };
    broadcastRoomState(code);
  });

  socket.on('teacher:finish-activity', ({ roomCode }) => {
    const code = roomCode?.toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.activity) return;

    const snapshot = computeRoomSnapshotForTeacher(liveRoom);
    const report = {
      id: uuidv4(),
      activityType: liveRoom.activity.type,
      title: liveRoom.activity.title,
      roomCode: code,
      createdAt: liveRoom.activity.startedAt,
      finishedAt: new Date().toISOString(),
      questions: liveRoom.activity.questions,
      students: snapshot.students,
    };

    const db = readDb();
    db.reports.unshift(report);
    writeDb(db);

    liveRoom.activity = null;
    Object.values(liveRoom.students).forEach((s) => {
      s.answers = {};
      s.finished = false;
      s.teamId = null;
      s.cheatCount = 0;
      s.cheatEvents = [];
    });

    broadcastRoomState(code);
    io.to(`teacher:${code}`).emit('room:activity-finished', { reportId: report.id });
  });

  socket.on('teacher:clear-room', ({ roomCode }) => {
    const code = roomCode?.toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom) return;
    Object.values(liveRoom.students).forEach((s) => {
      if (s.socketId) {
        io.to(s.socketId).emit('student:kicked');
      }
    });
    liveRoom.students = {};
    broadcastRoomState(code);
  });

  socket.on('teacher:remove-student', ({ roomCode, studentId }) => {
    const code = roomCode?.toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom || !liveRoom.students[studentId]) return;
    const target = liveRoom.students[studentId];
    if (target.socketId) {
      io.to(target.socketId).emit('student:kicked');
    }
    delete liveRoom.students[studentId];
    broadcastRoomState(code);
  });

  socket.on('teacher:remove-disconnected', ({ roomCode }) => {
    const code = roomCode?.toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom) return;
    let removed = 0;
    for (const [id, stu] of Object.entries(liveRoom.students)) {
      if (!stu.connected) {
        delete liveRoom.students[id];
        removed++;
      }
    }
    if (removed > 0) broadcastRoomState(code);
  });

  socket.on('teacher:simulate-students', ({ roomCode, count = 6 }) => {
    const code = roomCode?.toUpperCase();
    const liveRoom = getOrCreateLiveRoom(code);
    const sampleNames = [
      'Olivia Kim',
      'Noah Martinez',
      'Ava Johnson',
      'Ethan Brooks',
      'Mia Nguyen',
      'Lucas Silva',
      'Sophia Garcia',
      'Mason Lee',
    ];

    const teams = liveRoom.activity?.spaceRace?.teams || [];
    const createdIds = [];

    for (let i = 0; i < Math.min(count, sampleNames.length); i++) {
      const id = 'sim-' + uuidv4().slice(0, 8);
      const name = sampleNames[i];
      liveRoom.students[id] = {
        id,
        socketId: null,
        name,
        teamId: teams.length > 0 ? teams[i % teams.length].id : null,
        connected: true,
        joinedAt: new Date().toISOString(),
        answers: {},
        finished: false,
      };
      createdIds.push(id);
    }

    broadcastRoomState(code);

    // If an activity is running, simulate staggered answers
    if (liveRoom.activity) {
      const questions = liveRoom.activity.questions || [];
      createdIds.forEach((stuId, sIdx) => {
        questions.forEach((q, qIdx) => {
          const delay = 600 + sIdx * 350 + qIdx * 900 + Math.random() * 500;
          setTimeout(() => {
            const room = activeRooms.get(code);
            if (!room?.activity || !room.students[stuId]) return;
            const stu = room.students[stuId];
            let val = '';
            let label = '';
            let text = '';

            if (q.type === 'MC' || q.type === 'TF') {
              const choices = q.choices || [];
              // 70% chance to pick correct if one exists
              const correctChoice = choices.find((c) => c.isCorrect);
              const picked =
                correctChoice && Math.random() < 0.7
                  ? correctChoice
                  : choices[Math.floor(Math.random() * choices.length)];
              if (picked) {
                val = picked.id;
                const cIdx = choices.indexOf(picked);
                label = q.type === 'MC' ? String.fromCharCode(65 + cIdx) : picked.text;
                text = picked.text;
              }
            } else if (q.type === 'SA') {
              const sampleShort = q.correctAnswers?.[0]
                ? Math.random() < 0.7
                  ? q.correctAnswers[0]
                  : 'Not sure'
                : ['Great lesson!', 'Needs more examples', 'Crystal clear', 'Very interesting topic'][
                    sIdx % 4
                  ];
              val = sampleShort;
              label = sampleShort;
              text = sampleShort;
            }

            stu.answers[q.id] = {
              value: val,
              label,
              text,
              isCorrect: gradeAnswer(q, val, text),
              submittedAt: new Date().toISOString(),
            };
            if (qIdx === questions.length - 1) {
              stu.finished = true;
            }
            broadcastRoomState(code);
          }, delay);
        });
      });
    }
  });

  // Student Events
  socket.on('student:join-room', ({ roomCode, studentId, name, sessionToken }) => {
    const code = String(roomCode || '').toUpperCase().trim();
    const db = readDb();
    const roomRecord = db.rooms.find((r) => r.code.toUpperCase() === code);
    if (!roomRecord) {
      socket.emit('student:error', { message: 'Room not found.' });
      return;
    }
    if (roomRecord.locked) {
      socket.emit('student:error', { message: 'Room is locked by the teacher.' });
      return;
    }

    const liveRoom = getOrCreateLiveRoom(code);
    if (sessionToken) {
      if (!liveRoom.activity || liveRoom.activity.sessionToken !== String(sessionToken).toUpperCase()) {
        socket.emit('student:error', {
          message: 'QR Code นี้หมดอายุแล้ว หรือการสอบรอบนี้จบลงแล้ว (กรุณาสแกน QR Code ใหม่จากครู)',
        });
        return;
      }
    }
    const id = studentId || uuidv4();
    const existing = liveRoom.students[id];

    let teamId = existing?.teamId || null;
    if (!teamId && liveRoom.activity?.type === 'SPACE_RACE' && liveRoom.activity.spaceRace?.autoAssign) {
      const teams = liveRoom.activity.spaceRace.teams;
      const count = Object.keys(liveRoom.students).length;
      teamId = teams[count % teams.length].id;
    }

    liveRoom.students[id] = {
      id,
      socketId: socket.id,
      name: name || existing?.name || 'Student',
      teamId,
      connected: true,
      joinedAt: existing?.joinedAt || new Date().toISOString(),
      answers: existing?.answers || {},
      finished: existing?.finished || false,
    };

    socket.data.roomCode = code;
    socket.data.studentId = id;
    socket.join(`student:${code}`);

    broadcastRoomState(code);
  });

  socket.on('student:select-team', ({ roomCode, studentId, teamId }) => {
    const code = String(roomCode || '').toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.students[studentId]) return;
    liveRoom.students[studentId].teamId = teamId;
    broadcastRoomState(code);
  });

  socket.on('student:submit-answer', ({ roomCode, studentId, questionId, answerValue, answerLabel, answerText }) => {
    const code = String(roomCode || '').toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.activity || !liveRoom.students[studentId]) return;

    const question = liveRoom.activity.questions.find((q) => q.id === questionId);
    if (!question) return;

    const isCorrect = gradeAnswer(question, answerValue, answerText);
    liveRoom.students[studentId].answers[questionId] = {
      value: answerValue,
      label: answerLabel || answerText || answerValue,
      text: answerText || answerLabel || answerValue,
      isCorrect,
      submittedAt: new Date().toISOString(),
    };

    broadcastRoomState(code);
  });

  socket.on('student:submit-vote', ({ roomCode, studentId, optionIndex }) => {
    const code = String(roomCode || '').toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.activity?.shortAnswerVote?.active) return;
    liveRoom.activity.shortAnswerVote.votes[studentId] = optionIndex;
    broadcastRoomState(code);
  });

  socket.on('student:finish-quiz', ({ roomCode, studentId }) => {
    const code = String(roomCode || '').toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.students[studentId]) return;
    liveRoom.students[studentId].finished = true;
    broadcastRoomState(code);
  });

  socket.on('student:cheat-event', ({ roomCode, studentId, type, detail }) => {
    const code = String(roomCode || '').toUpperCase();
    const liveRoom = activeRooms.get(code);
    if (!liveRoom?.activity || !liveRoom.students[studentId]) return;
    const stu = liveRoom.students[studentId];
    if (stu.finished) return;
    stu.cheatCount = (stu.cheatCount || 0) + 1;
    stu.cheatEvents = stu.cheatEvents || [];
    stu.cheatEvents.push({
      type: type || 'TAB_SWITCH',
      detail: detail || 'สลับหน้าต่างหรือออกจากหน้าจอสอบ',
      timestamp: new Date().toISOString(),
    });
    broadcastRoomState(code);
  });

  socket.on('disconnect', () => {
    const { roomCode, studentId } = socket.data || {};
    if (roomCode && studentId) {
      const liveRoom = activeRooms.get(roomCode);
      if (liveRoom?.students[studentId]) {
        liveRoom.students[studentId].connected = false;
        liveRoom.students[studentId].socketId = null;
        broadcastRoomState(roomCode);
      }
    }
  });
});

// Serve static frontend in production if built
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`GalileQuizz server running on http://localhost:${PORT}`);
  const lans = getLanUrls(PORT);
  if (lans.length > 0) {
    console.log(`Classroom LAN URLs: ${lans.join(', ')}`);
  }
});

function gracefulShutdown() {
  try {
    writeLiveState(activeRooms);
  } catch {}
  process.exit(0);
}
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
