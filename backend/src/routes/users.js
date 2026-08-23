const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/auth');
const users = require('../controllers/userController');

router.use(requireRole('administrator'));
router.get('/', users.list);
router.post('/', users.create);
router.patch('/:id', users.update);
router.delete('/:id', users.remove);

module.exports = router;
