const express = require('express');
const router = express.Router();
const conv = require('../controllers/conversationController');
const msg = require('../controllers/messageController');
const upload = require('../middleware/upload');

router.get('/', conv.list);
router.post('/start', upload.single('headerImage'), conv.startChat);
router.get('/:id', conv.detail);
router.get('/:id/messages', conv.messages);
router.patch('/:id', conv.update);
router.post('/:id/read', conv.markRead);

router.post('/:id/messages', msg.sendText);
router.post('/:id/messages/media', upload.single('file'), msg.sendMedia);
router.post('/:id/messages/interactive/buttons', upload.single('headerImage'), msg.sendInteractiveButtons);
router.post('/:id/messages/template', msg.sendTemplate);
router.post('/:id/ai-suggestion', msg.aiSuggestion);

module.exports = router;
