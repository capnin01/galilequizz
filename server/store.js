const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const LIVE_STATE_PATH = path.join(DATA_DIR, 'live_state.json');
const SECRET_PATH = path.join(DATA_DIR, '.secret');

function createSeedData() {
  const teacherId = 'teacher-demo-1';
  const now = new Date().toISOString();

  const quizzes = [
    {
      id: 'quiz-world-geography',
      socCode: 'SOC-104821',
      title: 'World Capitals & Geography',
      subject: 'Geography',
      teacherId,
      createdAt: now,
      updatedAt: now,
      questions: [
        {
          id: 'q-geo-1',
          type: 'MC',
          question: 'What is the capital city of Australia?',
          choices: [
            { id: 'c1', text: 'Sydney', isCorrect: false },
            { id: 'c2', text: 'Melbourne', isCorrect: false },
            { id: 'c3', text: 'Canberra', isCorrect: true },
            { id: 'c4', text: 'Brisbane', isCorrect: false },
          ],
          explanation: 'Canberra was selected as Australia\'s capital in 1908 as a compromise between rivals Sydney and Melbourne.',
        },
        {
          id: 'q-geo-2',
          type: 'TF',
          question: 'The Nile River is the longest river in South America.',
          choices: [
            { id: 'true', text: 'True', isCorrect: false },
            { id: 'false', text: 'False', isCorrect: true },
          ],
          explanation: 'The Nile River is in Africa. The Amazon River is the longest river in South America.',
        },
        {
          id: 'q-geo-3',
          type: 'MC',
          question: 'Which country has the most natural lakes in the world?',
          choices: [
            { id: 'c1', text: 'Finland', isCorrect: false },
            { id: 'c2', text: 'Canada', isCorrect: true },
            { id: 'c3', text: 'United States', isCorrect: false },
            { id: 'c4', text: 'Russia', isCorrect: false },
          ],
          explanation: 'Canada is home to more than 60% of all the natural lakes in the world.',
        },
        {
          id: 'q-geo-4',
          type: 'MC',
          question: 'Mount Kilimanjaro is located in which African country?',
          choices: [
            { id: 'c1', text: 'Kenya', isCorrect: false },
            { id: 'c2', text: 'Tanzania', isCorrect: true },
            { id: 'c3', text: 'Ethiopia', isCorrect: false },
            { id: 'c4', text: 'Uganda', isCorrect: false },
          ],
          explanation: 'Mount Kilimanjaro is a dormant volcano in northeastern Tanzania, near the Kenyan border.',
        },
        {
          id: 'q-geo-5',
          type: 'SA',
          question: 'Name the smallest country in the world by land area.',
          correctAnswers: ['Vatican City', 'Vatican', 'The Vatican'],
          explanation: 'Vatican City covers just 0.49 square kilometers (0.19 sq mi).',
        },
      ],
    },
    {
      id: 'quiz-general-science',
      socCode: 'SOC-209314',
      title: 'General Science & Physics',
      subject: 'Science',
      teacherId,
      createdAt: now,
      updatedAt: now,
      questions: [
        {
          id: 'q-sci-1',
          type: 'MC',
          question: 'What is the chemical symbol for Gold on the periodic table?',
          choices: [
            { id: 'c1', text: 'Gd', isCorrect: false },
            { id: 'c2', text: 'Ag', isCorrect: false },
            { id: 'c3', text: 'Au', isCorrect: true },
            { id: 'c4', text: 'Go', isCorrect: false },
          ],
          explanation: 'Au comes from the Latin word for gold, "aurum".',
        },
        {
          id: 'q-sci-2',
          type: 'TF',
          question: 'Sound travels faster in water than it does in air.',
          choices: [
            { id: 'true', text: 'True', isCorrect: true },
            { id: 'false', text: 'False', isCorrect: false },
          ],
          explanation: 'Water molecules are packed much closer together than air molecules, allowing sound waves to travel over 4 times faster.',
        },
        {
          id: 'q-sci-3',
          type: 'MC',
          question: 'Which planet in our solar system has the most moons?',
          choices: [
            { id: 'c1', text: 'Jupiter', isCorrect: false },
            { id: 'c2', text: 'Saturn', isCorrect: true },
            { id: 'c3', text: 'Uranus', isCorrect: false },
            { id: 'c4', text: 'Neptune', isCorrect: false },
          ],
          explanation: 'Saturn currently leads the solar system with over 140 confirmed moons.',
        },
        {
          id: 'q-sci-4',
          type: 'MC',
          question: 'What is the powerhouse organelle of a eukaryotic cell?',
          choices: [
            { id: 'c1', text: 'Ribosome', isCorrect: false },
            { id: 'c2', text: 'Golgi apparatus', isCorrect: false },
            { id: 'c3', text: 'Mitochondria', isCorrect: true },
            { id: 'c4', text: 'Nucleus', isCorrect: false },
          ],
          explanation: 'Mitochondria generate most of the cell\'s supply of adenosine triphosphate (ATP).',
        },
        {
          id: 'q-sci-5',
          type: 'SA',
          question: 'At what temperature in Celsius does pure water boil at standard sea-level pressure?',
          correctAnswers: ['100', '100C', '100 C', '100°C'],
          explanation: 'Pure water boils at 100°C (212°F) at 1 atmosphere of pressure.',
        },
      ],
    },
    {
      id: 'quiz-web-dev',
      socCode: 'SOC-315902',
      title: 'JavaScript & Web Fundamentals',
      subject: 'Computer Science',
      teacherId,
      createdAt: now,
      updatedAt: now,
      questions: [
        {
          id: 'q-js-1',
          type: 'MC',
          question: 'Which HTTP status code indicates that a resource was not found?',
          choices: [
            { id: 'c1', text: '200', isCorrect: false },
            { id: 'c2', text: '301', isCorrect: false },
            { id: 'c3', text: '404', isCorrect: true },
            { id: 'c4', text: '500', isCorrect: false },
          ],
          explanation: '404 Not Found means the server cannot find the requested resource.',
        },
        {
          id: 'q-js-2',
          type: 'TF',
          question: 'In JavaScript, `const` prevents properties inside an object from being mutated.',
          choices: [
            { id: 'true', text: 'True', isCorrect: false },
            { id: 'false', text: 'False', isCorrect: true },
          ],
          explanation: '`const` prevents reassignment of the variable binding, not mutation of object properties.',
        },
        {
          id: 'q-js-3',
          type: 'MC',
          question: 'Which array method creates a new array with all elements that pass a test?',
          choices: [
            { id: 'c1', text: 'forEach()', isCorrect: false },
            { id: 'c2', text: 'filter()', isCorrect: true },
            { id: 'c3', text: 'reduce()', isCorrect: false },
            { id: 'c4', text: 'find()', isCorrect: false },
          ],
          explanation: 'Array.prototype.filter() returns a shallow copy of a portion of a given array.',
        },
        {
          id: 'q-js-4',
          type: 'SA',
          question: 'What does DOM stand for in web development?',
          correctAnswers: ['Document Object Model'],
          explanation: 'DOM stands for Document Object Model, the programming interface for web documents.',
        },
      ],
    },
  ];

  const sampleReport = {
    id: 'report-sample-1',
    activityType: 'QUIZ',
    title: 'World Capitals & Geography',
    roomCode: 'SOCRATIVE1',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    finishedAt: new Date(Date.now() - 86000000).toISOString(),
    questions: quizzes[0].questions,
    students: [
      {
        id: 'stu-1',
        name: 'Emma Watson',
        score: 5,
        total: 5,
        percentage: 100,
        answers: {
          'q-geo-1': { value: 'c3', label: 'C', text: 'Canberra', isCorrect: true },
          'q-geo-2': { value: 'false', label: 'False', text: 'False', isCorrect: true },
          'q-geo-3': { value: 'c2', label: 'B', text: 'Canada', isCorrect: true },
          'q-geo-4': { value: 'c2', label: 'B', text: 'Tanzania', isCorrect: true },
          'q-geo-5': { value: 'Vatican City', label: 'Vatican City', text: 'Vatican City', isCorrect: true },
        },
      },
      {
        id: 'stu-2',
        name: 'Liam Chen',
        score: 4,
        total: 5,
        percentage: 80,
        answers: {
          'q-geo-1': { value: 'c1', label: 'A', text: 'Sydney', isCorrect: false },
          'q-geo-2': { value: 'false', label: 'False', text: 'False', isCorrect: true },
          'q-geo-3': { value: 'c2', label: 'B', text: 'Canada', isCorrect: true },
          'q-geo-4': { value: 'c2', label: 'B', text: 'Tanzania', isCorrect: true },
          'q-geo-5': { value: 'Vatican City', label: 'Vatican City', text: 'Vatican City', isCorrect: true },
        },
      },
      {
        id: 'stu-3',
        name: 'Sofia Patel',
        score: 3,
        total: 5,
        percentage: 60,
        answers: {
          'q-geo-1': { value: 'c3', label: 'C', text: 'Canberra', isCorrect: true },
          'q-geo-2': { value: 'true', label: 'True', text: 'True', isCorrect: false },
          'q-geo-3': { value: 'c1', label: 'A', text: 'Finland', isCorrect: false },
          'q-geo-4': { value: 'c2', label: 'B', text: 'Tanzania', isCorrect: true },
          'q-geo-5': { value: 'Vatican', label: 'Vatican', text: 'Vatican', isCorrect: true },
        },
      },
    ],
  };

  return {
    teachers: [
      {
        id: teacherId,
        name: 'Alex Morgan',
        email: 'demo@socrative.com',
        password: 'demo',
      },
    ],
    rooms: [
      {
        id: 'room-default-1',
        code: 'SOCRATIVE1',
        name: 'Default Room',
        teacherId,
        locked: false,
        createdAt: now,
      },
    ],
    quizzes,
    reports: [sampleReport],
  };
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
  }
}

function writeJsonAtomic(filePath, data) {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function readDb() {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw);
}

function writeDb(data) {
  ensureDb();
  writeJsonAtomic(DB_PATH, data);
}

function generateSocCode() {
  return 'SOC-' + Math.floor(100000 + Math.random() * 900000);
}

function getSecret() {
  ensureDb();
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (!fs.existsSync(SECRET_PATH)) {
    fs.writeFileSync(SECRET_PATH, crypto.randomBytes(32).toString('hex'), 'utf8');
  }
  return fs.readFileSync(SECRET_PATH, 'utf8').trim();
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  if (!stored.includes(':')) {
    // Legacy plaintext seed password ('demo')
    return String(password) === stored;
  }
  const [salt, hash] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const hashBuf = Buffer.from(hash, 'hex');
  return hashBuf.length === derived.length && crypto.timingSafeEqual(hashBuf, derived);
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function readLiveState() {
  ensureDb();
  if (!fs.existsSync(LIVE_STATE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(LIVE_STATE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function writeLiveState(activeRoomsMap) {
  ensureDb();
  const obj = {};
  for (const [code, room] of activeRoomsMap.entries()) {
    const cleanStudents = {};
    for (const [sId, s] of Object.entries(room.students || {})) {
      cleanStudents[sId] = { ...s, socketId: null, connected: s.id.startsWith('sim-') };
    }
    obj[code] = {
      roomCode: room.roomCode,
      activity: room.activity,
      students: cleanStudents,
    };
  }
  writeJsonAtomic(LIVE_STATE_PATH, obj);
}

module.exports = {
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
};
