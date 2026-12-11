import { io } from '../server.js';

export function setupChatWebSocket() {
  io.on('connection', (socket) => {
    console.log('[WebSocket] Client connected:', socket.id);
    socket.on('join-chat', (conversationId) => {
      socket.join(`chat-${conversationId}`);
      console.log(`[WebSocket] Joined chat room chat-${conversationId}`);
    });
    socket.on('leave-chat', (conversationId) => {
      socket.leave(`chat-${conversationId}`);
    });
    socket.on('send-message', (data) => {
      io.to(`chat-${data.conversation_id}`).emit('new-message', data);
    });
    socket.on('admin-reply', (data) => {
      io.to(`chat-${data.conversation_id}`).emit('new-message', data);
    });
    socket.on('disconnect', () => {
      console.log('[WebSocket] Client disconnected:', socket.id);
    });
  });
}
