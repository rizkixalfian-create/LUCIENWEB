import express from 'express';
import session from 'express-session';
import passport from 'passport';
import cors from 'cors';
import { Server } from 'socket.io';
import http from 'http';
import { configurePassport } from './auth/passport.js';
import { initDB } from './database/init.js';
import authRoutes from './routes/auth.js';

const app = express();
const server = http.createServer(app);

app.set('trust proxy', 1);

const allowedOrigin = process.env.FRONTEND_URL || process.env.BASE_URL || true;
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET wajib diisi saat NODE_ENV=production.');
}

app.use(session({
  name: 'lucien.sid',
  secret: process.env.SESSION_SECRET || 'development-only-change-this-session-secret',
  resave: false,
  saveUninitialized: false,
  proxy: isProduction,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));

configurePassport();
app.use(passport.initialize());
app.use(passport.session());

app.use('/auth', authRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'LUCIEN BOT PLATFORM', version: '1.0.0' });
});

app.get('/api/status', (req, res) => {
  res.json({ status: 'online', google_oauth: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) });
});

const io = new Server(server, {
  cors: { origin: allowedOrigin, credentials: true },
});

io.on('connection', (socket) => {
  console.log('[Socket] Client connected:', socket.id);
  socket.on('join-room', (room) => {
    if (typeof room === 'string' && room.length <= 100) socket.join(room);
  });
  socket.on('disconnect', () => console.log('[Socket] Client disconnected:', socket.id));
});

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

async function start() {
  try {
    await initDB();
    server.listen(PORT, HOST, () => {
      console.log(`[LUCIEN] Platform server running on http://${HOST}:${PORT}`);
    });
  } catch (error) {
    console.error('[LUCIEN] Platform startup failed:', error);
    process.exitCode = 1;
  }
}

start();
export { app, server, io };
