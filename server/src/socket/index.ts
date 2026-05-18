import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { createClient } from 'redis'
import DocModel from '../models/Documents'
import { createAdapter } from '@socket.io/redis-adapter';

// Track active users per room
// roomId → Set of { userId, userName }
const activeUsers = new Map<string, Set<{ userId: string; userName: string }>>()

export const initSocket = async (httpServer: HttpServer) => {
  //create socket.io server
  const io = new SocketServer(httpServer, {
    cors: {
      origin: ['http://localhost:5173', 'http://localhost:5174'],
      credentials: true,
    }
  })

  // ── Connect Redis adapter ──────────────────────────────
  // This allows socket.io to work across multiple server instances
  // All servers share the same pub/sub channel via Redis

  const pubClient = createClient({ url: process.env.REDIS_URL })
  const subClient = pubClient.duplicate()   // Redis needs separate pub/sub clients

  await Promise.all([pubClient.connect(), subClient.connect()])

  io.adapter(createAdapter(pubClient, subClient))
  console.log('✅ Redis adapter connected')

  // ── Socket Events ──────────────────────────────────────
  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.id}`)

    // ── Join Document Room ───────────────────────────────
    // Each document has its own "room" — only users in the same room
    // receive each other's changes
    socket.on('join-room', async ({ roomId, userId, userName }) => {
      socket.join(roomId)

      // Track this user in the room
      if (!activeUsers.has(roomId)) {
        activeUsers.set(roomId, new Set())
      }
      activeUsers.get(roomId)!.add({ userId, userName })

      // Tell everyone in the room who is currently active
      io.to(roomId).emit('active-users', Array.from(activeUsers.get(roomId)!))


      console.log(`👤 ${userName} joined room: ${roomId}`)
    })

    // ── Text Changes ─────────────────────────────────────
    // When a user types, broadcast the change to everyone ELSE in the room
    // socket.to() = everyone in room EXCEPT the sender
    socket.on('text-change', ({ roomId, content, userId }) => {
      socket.to(roomId).emit('text-update', { content, userId })
    })

    // ── Cursor Position ──────────────────────────────────
    // Share cursor position so other users can see where you are
    socket.on('cursor-move', ({ roomId, position, userName }) => {
      socket.to(roomId).emit('cursor-update', { position, userName })
    })

    // ── Save to DB ───────────────────────────────────────
    // Periodically save the latest content to MongoDB
    socket.on('save-document', async ({ roomId, content }) => {
      try {
        await DocModel.findOneAndUpdate({ roomId }, { content })
        io.to(roomId).emit('document-saved')  // notify all users doc was saved
      } catch (err) {
        socket.emit('save-error', 'Failed to save document')
      }
    })

     // ── Disconnect ───────────────────────────────────────
    socket.on('disconnecting', () => {
      // Remove user from all rooms they were in
      socket.rooms.forEach((roomId) => {
        const users = activeUsers.get(roomId)
        if (users) {
          // Remove this socket's user
          users.forEach((user) => {
            if (socket.id.includes(user.userId)) users.delete(user)
          })
          // Notify remaining users
          io.to(roomId).emit('active-users', Array.from(users))
        }
      })
      console.log(`❌ User disconnected: ${socket.id}`)
    })
  })
  return io
}