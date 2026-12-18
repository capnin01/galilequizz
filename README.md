# GalileQuizz

Interactive space-themed classroom quiz, Space Race, Exit Ticket, and real-time assessment platform (inspired by Socrative).

## Features
- **Teacher Mission Control**: Launch Quizzes (Instant Feedback, Open Navigation, Teacher Paced), Space Race, Exit Tickets, and Quick Questions (MC, T/F, Short Answer + Class Vote).
- **Per-Session Exam QR Code**: Generates a unique session token per exam launch so old QR codes expire automatically.
- **Anti-Cheat System**: Detects tab switches / window blur, blocks question copying, and alerts the teacher in real time.
- **Excel (.xlsx) & CSV Export**: Export student results and question-by-question summaries with full Thai language support.
- **Supabase Ready**: Includes Postgres schema migration in `supabase/migrations/0001_init_galilequizz_schema.sql`.

## Setup
```bash
npm install
npm run build
npm start
```
