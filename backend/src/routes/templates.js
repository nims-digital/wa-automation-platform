const express = require('express');
const router = express.Router();
const misc = require('../controllers/miscController');

router.get('/', misc.listTemplates);

module.exports = router;
