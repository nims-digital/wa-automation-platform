const express = require('express');
const router = express.Router();
const analytics = require('../controllers/analyticsController');

router.get('/dashboard', analytics.dashboard);
router.get('/charts', analytics.charts);

module.exports = router;
