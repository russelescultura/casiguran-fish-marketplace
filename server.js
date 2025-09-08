const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = process.env.PORT || 3000

// Create Next.js app
const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  // Create HTTP server
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true)
      await handle(req, res, parsedUrl)
    } catch (err) {
      console.error('Error occurred handling', req.url, err)
      res.statusCode = 500
      res.end('internal server error')
    }
  })

  // Initialize Socket.IO
  const io = new Server(server, {
    path: '/api/socketio',
    cors: {
      origin: dev ? 'http://localhost:3000' : process.env.NEXTAUTH_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  })

  // Store connected users
  const connectedUsers = new Map() // userId -> socketId

  // Socket.IO connection handling
  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id)

    // Handle user authentication and room joining
    socket.on('join', (data) => {
      const { userId, role } = data
      console.log(`User ${userId} (${role}) joined with socket ${socket.id}`)
      
      // Store user connection
      connectedUsers.set(userId, socket.id)
      
      // Join user to their personal room
      socket.join(`user_${userId}`)
      
      // Join user to role-based room
      socket.join(`${role.toLowerCase()}_room`)
      
      // Notify about connection status
      socket.emit('connected', { userId, role })
    })

    // Handle joining a conversation room
    socket.on('join_conversation', (data) => {
      const { conversationId, userId } = data
      console.log(`User ${userId} joined conversation ${conversationId}`)
      socket.join(`conversation_${conversationId}`)
    })

    // Handle leaving a conversation room
    socket.on('leave_conversation', (data) => {
      const { conversationId, userId } = data
      console.log(`User ${userId} left conversation ${conversationId}`)
      socket.leave(`conversation_${conversationId}`)
    })

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      const { conversationId, userId, userName } = data
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        userId,
        userName,
        isTyping: true
      })
    })

    socket.on('typing_stop', (data) => {
      const { conversationId, userId, userName } = data
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        userId,
        userName,
        isTyping: false
      })
    })

    // Handle new message
    socket.on('new_message', (data) => {
      const { conversationId, message, fromUserId, toUserId } = data
      console.log(`New message in conversation ${conversationId} from ${fromUserId} to ${toUserId}`)
      
      // Broadcast to conversation room
      socket.to(`conversation_${conversationId}`).emit('message_received', {
        message,
        conversationId,
        fromUserId,
        toUserId
      })

      // Send direct notification to recipient if they're online
      const recipientSocketId = connectedUsers.get(toUserId)
      if (recipientSocketId) {
        io.to(recipientSocketId).emit('message_notification', {
          message,
          conversationId,
          fromUserId,
          toUserId
        })
      }
    })

    // Handle message read status
    socket.on('mark_message_read', (data) => {
      const { conversationId, messageId, userId } = data
      console.log(`Message ${messageId} marked as read by ${userId} in conversation ${conversationId}`)
      
      // Broadcast read status to conversation
      socket.to(`conversation_${conversationId}`).emit('message_read', {
        messageId,
        userId,
        conversationId
      })
    })

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id)
      
      // Remove user from connected users map
      for (const [userId, socketId] of connectedUsers.entries()) {
        if (socketId === socket.id) {
          connectedUsers.delete(userId)
          break
        }
      }
    })
  })

  // Start server
  server.listen(port, (err) => {
    if (err) throw err
    console.log(`> Ready on http://${hostname}:${port}`)
    console.log(`> Socket.IO server running on /api/socketio`)
  })
})
