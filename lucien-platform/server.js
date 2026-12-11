import express from 'express';
import session from 'express-session';
import passport from 'passport';
import cors from 'cors';
import { Server } from 'socket.io';
import http from 'http';
import { configurePassport } from './auth/passport.js';
import { initDB } from './database/init.js';

const app = express();
const server = http.createServer(app);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'lucien-secret-key-change-in-production-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: false, maxAge: 86400000 }
}));

configurePassport();
app.use(passport.initialize());
app.use(passport.session());

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'LUCIEN BOT PLATFORM', version: '1.0.0' }));

const io = new Server(server, { cors: { origin: true, credentials: true } });

io.on('connection', (socket) => {
  console.log('[Socket] Client connected:', socket.id);
  socket.on('join-room', (room) => { socket.join(room); });
  socket.on('disconnect', () => { console.log('[Socket] Client disconnected:', socket.id); });
});

const PORT = process.env.PORT || 3000;

async function start() {
  await initDB();
  server.listen(PORT, () => {
    console.log(`[LUCIEN] Platform server running on http://localhost:${PORT}`);
  });
}

start();
export { app, server, io };
