'use client'

import { useState, useEffect } from 'react'
import { useSocket } from '@/components/providers/socket-provider'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Wifi, WifiOff } from 'lucide-react'

export default function TestRealtimePage() {
  const { data: session } = useSession()
  const { 
    socket, 
    isConnected, 
    joinConversation, 
    leaveConversation, 
    sendMessage, 
    sendTypingStart, 
    sendTypingStop,
    onMessageReceived,
    onMessageNotification,
    onUserTyping,
    onNotificationReceived,
    offMessageReceived,
    offMessageNotification,
    offUserTyping,
    offNotificationReceived
  } = useSocket()
  
  const [messages, setMessages] = useState<any[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [conversationId, setConversationId] = useState('test-conversation')
  const [typingUsers, setTypingUsers] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [testNotification, setTestNotification] = useState({
    type: 'general',
    title: 'Test Notification',
    message: 'This is a test notification'
  })

  useEffect(() => {
    if (!socket || !session?.user?.id) return

    const handleMessageReceived = (data: any) => {
      console.log('Message received:', data)
      setMessages(prev => [...prev, data])
    }

    const handleMessageNotification = (data: any) => {
      console.log('Message notification:', data)
      setMessages(prev => [...prev, data])
    }

    const handleUserTyping = (data: any) => {
      console.log('User typing:', data)
      setTypingUsers(prev => {
        if (data.isTyping) {
          return prev.some(u => u.userId === data.userId) 
            ? prev 
            : [...prev, data]
        } else {
          return prev.filter(u => u.userId !== data.userId)
        }
      })
    }

    const handleNotificationReceived = (data: any) => {
      console.log('Notification received:', data)
      setNotifications(prev => [data, ...prev])
    }

    onMessageReceived(handleMessageReceived)
    onMessageNotification(handleMessageNotification)
    onUserTyping(handleUserTyping)
    onNotificationReceived(handleNotificationReceived)

    return () => {
      offMessageReceived(handleMessageReceived)
      offMessageNotification(handleMessageNotification)
      offUserTyping(handleUserTyping)
      offNotificationReceived(handleNotificationReceived)
    }
  }, [socket, session?.user?.id, onMessageReceived, onMessageNotification, onUserTyping, onNotificationReceived, offMessageReceived, offMessageNotification, offUserTyping, offNotificationReceived])

  const handleJoinConversation = () => {
    joinConversation(conversationId)
  }

  const handleLeaveConversation = () => {
    leaveConversation(conversationId)
  }

  const handleSendMessage = () => {
    if (!newMessage.trim() || !session?.user?.id) return

    const message = {
      id: Date.now().toString(),
      content: newMessage,
      fromUserId: session.user.id,
      toUserId: 'test-recipient',
      createdAt: new Date().toISOString()
    }

    sendMessage({
      conversationId,
      message,
      fromUserId: session.user.id,
      toUserId: 'test-recipient'
    })

    setNewMessage('')
  }

  const handleTypingStart = () => {
    sendTypingStart({
      conversationId,
      userId: session?.user?.id || 'test-user',
      userName: session?.user?.name || 'Test User'
    })
  }

  const handleTypingStop = () => {
    sendTypingStop({
      conversationId,
      userId: session?.user?.id || 'test-user',
      userName: session?.user?.name || 'Test User'
    })
  }

  const handleSendTestNotification = async () => {
    try {
      const response = await fetch('/api/test-realtime-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testNotification)
      })

      if (response.ok) {
        console.log('Test notification sent successfully')
      } else {
        console.error('Failed to send test notification')
      }
    } catch (error) {
      console.error('Error sending test notification:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Real-time Messaging Test</CardTitle>
              <div className="flex items-center gap-2">
                {isConnected ? (
                  <div className="flex items-center gap-1 text-green-600">
                    <Wifi className="h-4 w-4" />
                    <span className="text-sm font-medium">Connected</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-red-600">
                    <WifiOff className="h-4 w-4" />
                    <span className="text-sm font-medium">Disconnected</span>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Conversation ID"
                value={conversationId}
                onChange={(e) => setConversationId(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleJoinConversation}>Join</Button>
              <Button onClick={handleLeaveConversation} variant="outline">Leave</Button>
            </div>

            <div className="h-64 border rounded-lg p-4 overflow-y-auto bg-gray-50">
              {messages.length === 0 ? (
                <p className="text-gray-500 text-center">No messages yet</p>
              ) : (
                messages.map((msg, index) => (
                  <div key={index} className="mb-2 p-2 bg-white rounded border">
                    <p className="text-sm font-medium">{msg.fromUserId}</p>
                    <p className="text-sm">{msg.message?.content || msg.content}</p>
                    <p className="text-xs text-gray-500">{new Date(msg.message?.createdAt || msg.createdAt).toLocaleTimeString()}</p>
                  </div>
                ))
              )}
              
              {typingUsers.length > 0 && (
                <div className="text-sm text-gray-500 italic">
                  {typingUsers.map(u => u.userName).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Input
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onFocus={handleTypingStart}
                onBlur={handleTypingStop}
                className="flex-1"
              />
              <Button onClick={handleSendMessage}>Send</Button>
            </div>

            <div className="space-y-4">
              <div className="border-t pt-4">
                <h3 className="font-medium mb-2">Test Notifications</h3>
                <div className="space-y-2">
                  <Input
                    placeholder="Notification Title"
                    value={testNotification.title}
                    onChange={(e) => setTestNotification(prev => ({ ...prev, title: e.target.value }))}
                  />
                  <Input
                    placeholder="Notification Message"
                    value={testNotification.message}
                    onChange={(e) => setTestNotification(prev => ({ ...prev, message: e.target.value }))}
                  />
                  <select
                    value={testNotification.type}
                    onChange={(e) => setTestNotification(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full p-2 border rounded"
                  >
                    <option value="general">General</option>
                    <option value="message">Message</option>
                    <option value="order">Order</option>
                    <option value="system">System</option>
                  </select>
                  <Button onClick={handleSendTestNotification} className="w-full">
                    Send Test Notification
                  </Button>
                </div>
              </div>

              {notifications.length > 0 && (
                <div className="border-t pt-4">
                  <h3 className="font-medium mb-2">Real-time Notifications</h3>
                  <div className="h-32 border rounded-lg p-2 overflow-y-auto bg-gray-50">
                    {notifications.map((notif, index) => (
                      <div key={index} className="mb-2 p-2 bg-white rounded border text-sm">
                        <p className="font-medium">{notif.title}</p>
                        <p className="text-gray-600">{notif.message}</p>
                        <p className="text-xs text-gray-500">{notif.type} • {new Date(notif.timestamp).toLocaleTimeString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-xs text-gray-500">
                <p>Socket ID: {socket?.id || 'Not connected'}</p>
                <p>User ID: {session?.user?.id || 'Not logged in'}</p>
                <p>Conversation: {conversationId}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
