const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');

const wa = require('../controllers/settingsWhatsAppController');
const ai = require('../controllers/settingsAIController');
const db = require('../controllers/settingsDatabaseController');

router.use(requireRole('administrator'));

router.get('/whatsapp', wa.get);
router.put('/whatsapp', wa.update);
router.post('/whatsapp/test', wa.testConnection);

router.get('/ai', ai.get);
router.put('/ai', ai.update);

router.get('/database', db.status);
router.post('/database/test', db.testConnection);

module.exports = router;
