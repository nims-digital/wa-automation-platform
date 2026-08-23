const mongoose = require('mongoose');
const { getDbStatus } = require('../config/db');

// GET /api/settings/database
async function status(req, res) {
  const dbStatus = getDbStatus();
  let stats = null;
  if (dbStatus.connected) {
    try {
      const admin = mongoose.connection.db.admin();
      const dbStats = await mongoose.connection.db.stats();
      stats = {
        collections: dbStats.collections,
        objects: dbStats.objects,
        dataSizeMB: +(dbStats.dataSize / (1024 * 1024)).toFixed(2),
        storageSizeMB: +(dbStats.storageSize / (1024 * 1024)).toFixed(2),
        indexes: dbStats.indexes,
      };
    } catch (err) {
      stats = { error: 'Could not retrieve collection stats (may require additional MongoDB privileges).' };
    }
  }
  res.json({ ...dbStatus, stats });
}

// POST /api/settings/database/test
async function testConnection(req, res) {
  const dbStatus = getDbStatus();
  if (dbStatus.connected) {
    try {
      await mongoose.connection.db.admin().ping();
      return res.json({ success: true, message: 'MongoDB connection is healthy.' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
  res.status(503).json({ success: false, message: dbStatus.lastError || 'Not connected to MongoDB.' });
}

module.exports = { status, testConnection };
