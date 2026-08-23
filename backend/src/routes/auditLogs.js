const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');
const misc = require('../controllers/miscController');

router.get('/', requireRole('administrator'), misc.listAuditLogs);

module.exports = router;
