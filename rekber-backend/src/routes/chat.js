const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Apply authentication middleware
router.use(verifyToken);

// Get chat messages
router.get('/:roomId/messages', chatController.getChatMessages);

// Upload chat file/image
router.post('/upload', upload.single('chat_image'), chatController.uploadChatFile);

module.exports = router;
