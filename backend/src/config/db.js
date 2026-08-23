const mongoose = require('mongoose');

let isConnected = false;
let lastError = null;
let listenersRegistered = false;
let retryTimer = null;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('[DB] MongoDB disconnected.');
  });

  mongoose.connection.on('reconnected', () => {
    isConnected = true;
    console.log('[DB] MongoDB reconnected.');
  });

  mongoose.connection.on('error', (err) => {
    // Avoid letting driver-level errors surface as unhandled rejections.
    lastError = err.message;
  });
}

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('[DB] MONGODB_URI is not set. Add it to your .env file.');
    return;
  }

  registerConnectionListeners();
  clearTimeout(retryTimer);

  try {
    mongoose.set('strictQuery', true);
    mongoose.set('bufferTimeoutMS', 5000); // fail fast instead of hanging requests indefinitely
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    lastError = null;
    console.log('[DB] MongoDB connected:', mongoose.connection.name);
  } catch (err) {
    isConnected = false;
    lastError = err.message;
    console.error('[DB] MongoDB connection error:', err.message);
    // Retry after a delay instead of crashing the process. A single timer only.
    retryTimer = setTimeout(connectDB, 8000);
  }
}

function getDbStatus() {
  const conn = mongoose.connection;
  return {
    connected: isConnected,
    readyState: conn.readyState, // 0 disconnected,1 connected,2 connecting,3 disconnecting
    name: conn.name || null,
    host: conn.host ? conn.host.replace(/:.*/, '') : null, // safe host, no credentials
    lastError,
  };
}

module.exports = { connectDB, getDbStatus };
