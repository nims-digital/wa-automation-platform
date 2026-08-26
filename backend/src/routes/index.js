const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');

router.use('/auth', require('./auth'));

// Everything below requires a logged-in session.
router.use('/conversations', requireAuth, require('./conversations'));
router.use('/contacts', requireAuth, require('./contacts'));
router.use('/analytics', requireAuth, require('./analytics'));
router.use('/settings', requireAuth, require('./settings'));
router.use('/users', requireAuth, require('./users'));
router.use('/templates', requireAuth, require('./templates'));
router.use('/audit-logs', requireAuth, require('./auditLogs'));
router.use('/system', requireAuth, require('./system'));

const misc = require('../controllers/miscController');
router.get('/link-preview', requireAuth, misc.linkPreview);

module.exports = router;
