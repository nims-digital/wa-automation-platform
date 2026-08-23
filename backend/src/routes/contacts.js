const express = require('express');
const router = express.Router();
const contacts = require('../controllers/contactController');

router.get('/', contacts.list);
router.get('/:id', contacts.detail);
router.patch('/:id', contacts.update);
router.post('/:id/notes', contacts.addNote);

module.exports = router;
