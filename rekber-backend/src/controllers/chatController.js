const db = require('../config/database');

// Get chat messages for a room
const getChatMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { room_type, limit = 50 } = req.query;

    let query = 'SELECT cm.*, u.username, u.role FROM chat_messages cm JOIN users u ON cm.sender_id = u.id WHERE cm.room_id = ?';
    const params = [roomId];

    if (room_type) {
      query += ' AND cm.room_type = ?';
      params.push(room_type);
    }

    query += ' ORDER BY cm.created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const [messages] = await db.execute(query, params);

    // Reverse to show oldest first
    messages.reverse();

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Get chat messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chat messages'
    });
  }
};

// Upload chat image/file
const uploadChatFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const fileUrl = '/uploads/chats/' + req.file.filename;

    res.json({
      success: true,
      data: {
        url: fileUrl,
        filename: req.file.filename,
        mimetype: req.file.mimetype,
        size: req.file.size
      }
    });
  } catch (error) {
    console.error('Upload chat file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload file'
    });
  }
};

// Socket.io chat handlers
const setupSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Join room (transaction or arbitrase)
    socket.on('joinRoom', async (data) => {
      const { roomId, roomType, userId } = data;
      
      socket.join(`${roomType}_${roomId}`);
      console.log(`User ${userId} joined room: ${roomType}_${roomId}`);

      socket.emit('joinedRoom', {
        success: true,
        roomId,
        roomType
      });
    });

    // Send message
    socket.on('sendMessage', async (data) => {
      try {
        const { roomId, roomType, senderId, message, messageType, attachmentUrl } = data;

        // Save message to database
        const [result] = await db.execute(
          'INSERT INTO chat_messages (room_id, room_type, sender_id, message, message_type, attachment_url) VALUES (?, ?, ?, ?, ?, ?)',
          [roomId, roomType, senderId, message, messageType || 'text', attachmentUrl || null]
        );

        // Get sender info
        const [users] = await db.execute(
          'SELECT username, role FROM users WHERE id = ?',
          [senderId]
        );

        const newMessage = {
          id: result.insertId,
          room_id: roomId,
          room_type: roomType,
          sender_id: senderId,
          message,
          message_type: messageType || 'text',
          attachment_url: attachmentUrl || null,
          created_at: new Date(),
          username: users[0]?.username,
          role: users[0]?.role
        };

        // Broadcast to room
        io.to(`${roomType}_${roomId}`).emit('newMessage', newMessage);
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      const { roomId, roomType, userId, username } = data;
      socket.to(`${roomType}_${roomId}`).emit('userTyping', { userId, username });
    });

    // Stop typing
    socket.on('stopTyping', (data) => {
      const { roomId, roomType, userId } = data;
      socket.to(`${roomType}_${roomId}`).emit('userStoppedTyping', { userId });
    });

    // Leave room
    socket.on('leaveRoom', (data) => {
      const { roomId, roomType } = data;
      socket.leave(`${roomType}_${roomId}`);
      console.log(`User left room: ${roomType}_${roomId}`);
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });
};

module.exports = {
  getChatMessages,
  uploadChatFile,
  setupSocketHandlers
};
