
'use client'

import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { io, Socket } from 'socket.io-client'

interface SocketContextType {
  socket: Socket | null
  isConnected: boolean
  joinConversation: (conversationId: string) => void
  leaveConversation: (conversationId: string) => void
  sendMessage: (data: {
    conversationId: string
    message: any
    fromUserId: string
    toUserId: string
  }) => void
  sendTypingStart: (data: {
    conversationId: string
    userId: string
    userName: string
  }) => void
  sendTypingStop: (data: {
    conversationId: string
    userId: string
    userName: string
  }) => void
  markMessageAsRead: (data: {
    conversationId: string
    messageId: string
    userId: string
  }) => void
  onMessageReceived: (callback: (data: any) => void) => void
  onMessageNotification: (callback: (data: any) => void) => void
  onUserTyping: (callback: (data: any) => void) => void
  onMessageRead: (callback: (data: any) => void) => void
  onNotificationReceived: (callback: (data: any) => void) => void
  offMessageReceived: (callback: (data: any) => void) => void
  offMessageNotification: (callback: (data: any) => void) => void
  offUserTyping: (callback: (data: any) => void) => void
  offMessageRead: (callback: (data: any) => void) => void
  offNotificationReceived: (callback: (data: any) => void) => void
}

const SocketContext = createContext<SocketContextType | undefined>(undefined)

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}

interface SocketProviderProps {
  children: React.ReactNode
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const { data: session } = useSession()
  const [socket, setSocket] = useState<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!session?.user?.id || !session?.user?.role) return

    let isMounted = true

    const init = async () => {
      try {
        // Ensure the Socket.IO server is initialized before connecting
        await fetch('/api/socketio').catch(() => {})

        const newSocket = io(
          process.env.NODE_ENV === 'production'
            ? process.env.NEXTAUTH_URL || undefined
            : 'http://localhost:3000',
          {
            path: '/api/socketio',
            transports: ['websocket', 'polling'],
            autoConnect: false,
          }
        )

        if (!isMounted) return

        socketRef.current = newSocket

        // Connection event handlers
        newSocket.on('connect', () => {
          console.log('Socket connected:', newSocket.id)
          setIsConnected(true)

          // Join user to their personal room and role room
          newSocket.emit('join', {
            userId: session.user.id,
            role: session.user.role,
          })
        })

        newSocket.on('disconnect', () => {
          console.log('Socket disconnected')
          setIsConnected(false)
        })

        newSocket.on('connected', (data) => {
          console.log('User connected to socket:', data)
        })

        newSocket.on('connect_error', (error) => {
          console.error('Socket connection error:', error)
          setIsConnected(false)
        })

        setSocket(newSocket)
        newSocket.connect()
      } catch (err) {
        console.error('Failed to initialize socket:', err)
        setIsConnected(false)
      }
    }

    init()

    // Cleanup on unmount
    return () => {
      isMounted = false
      if (socketRef.current) {
        socketRef.current.close()
      }
      socketRef.current = null
    }
  }, [session?.user?.id, session?.user?.role])

  const joinConversation = (conversationId: string) => {
    if (socket && session?.user?.id) {
      socket.emit('join_conversation', {
        conversationId,
        userId: session.user.id
      })
    }
  }

  const leaveConversation = (conversationId: string) => {
    if (socket && session?.user?.id) {
      socket.emit('leave_conversation', {
        conversationId,
        userId: session.user.id
      })
    }
  }

  const sendMessage = (data: {
    conversationId: string
    message: any
    fromUserId: string
    toUserId: string
  }) => {
    if (socket) {
      socket.emit('new_message', data)
    }
  }

  const sendTypingStart = (data: {
    conversationId: string
    userId: string
    userName: string
  }) => {
    if (socket) {
      socket.emit('typing_start', data)
    }
  }

  const sendTypingStop = (data: {
    conversationId: string
    userId: string
    userName: string
  }) => {
    if (socket) {
      socket.emit('typing_stop', data)
    }
  }

  const markMessageAsRead = (data: {
    conversationId: string
    messageId: string
    userId: string
  }) => {
    if (socket) {
      socket.emit('mark_message_read', data)
    }
  }

  const onMessageReceived = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('message_received', callback)
    }
  }

  const onMessageNotification = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('message_notification', callback)
    }
  }

  const onUserTyping = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('user_typing', callback)
    }
  }

  const onMessageRead = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('message_read', callback)
    }
  }

  const offMessageReceived = (callback: (data: any) => void) => {
    if (socket) {
      socket.off('message_received', callback)
    }
  }

  const offMessageNotification = (callback: (data: any) => void) => {
    if (socket) {
      socket.off('message_notification', callback)
    }
  }

  const offUserTyping = (callback: (data: any) => void) => {
    if (socket) {
      socket.off('user_typing', callback)
    }
  }

  const offMessageRead = (callback: (data: any) => void) => {
    if (socket) {
      socket.off('message_read', callback)
    }
  }

  const onNotificationReceived = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('notification_received', callback)
    }
  }

  const offNotificationReceived = (callback: (data: any) => void) => {
    if (socket) {
      socket.off('notification_received', callback)
    }
  }

  const value: SocketContextType = {
    socket,
    isConnected,
    joinConversation,
    leaveConversation,
    sendMessage,
    sendTypingStart,
    sendTypingStop,
    markMessageAsRead,
    onMessageReceived,
    onMessageNotification,
    onUserTyping,
    onMessageRead,
    offMessageReceived,
    offMessageNotification,
    offUserTyping,
    offMessageRead,
    onNotificationReceived,
    offNotificationReceived,
  }

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}
