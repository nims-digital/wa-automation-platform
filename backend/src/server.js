require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');

const createApp = require('./app');
const { connectDB } = require('./config/db');
const { setIO } = require('./services/realtime');

async function start() {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim());

  const io = new Server(server, {
    cors: { origin: allowedOrigins, credentials: true },
  });

  io.on('connection', (socket) => {
    console.log('[Realtime] client connected:', socket.id);
    socket.on('disconnect', () => console.log('[Realtime] client disconnected:', socket.id));
  });

  setIO(io);

  const port = process.env.PORT || 5000;
  server.listen(port, () => {
    console.log(`[Server] ${process.env.APP_NAME || 'NSK'} backend listening on port ${port}`);
    console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  process.on('unhandledRejection', (err) => {
    console.error('[Fatal] Unhandled promise rejection:', err);
  });
  process.on('uncaughtException', (err) => {
    console.error('[Fatal] Uncaught exception:', err);
  });
}

start();
