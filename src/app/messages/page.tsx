'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { MessageSquare, Send, Search, User, Clock, Trash2, MoreVertical, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { useNotifications } from '@/components/providers/notification-provider'
import { useSocket } from '@/components/providers/socket-provider'
import toast from 'react-hot-toast'

interface Conversation {
  id: string
  participant: {
    name: string
    businessName: string
    role: string
    avatar?: string
  }
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
  messages: Message[]
}

interface Message {
  id: string
  senderId: 'buyer' | 'supplier'
  text: string
  timestamp: string
  isRead: boolean
}

interface TypingUser {
  userId: string
  userName: string
  isTyping: boolean
}

export default function MessagesPage() {
  const { data: session } = useSession()
  const { refreshNotifications } = useNotifications()
  const { 
    socket, 
    isConnected, 
    joinConversation, 
    leaveConversation, 
    sendMessage: sendSocketMessage, 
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
    offMessageRead
  } = useSocket()
  
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [newMessage, setNewMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [buyerAvatar, setBuyerAvatar] = useState<string | null>(null)
  const [deletingConversation, setDeletingConversation] = useState<string | null>(null)
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const [isMobileView, setIsMobileView] = useState(false)
  const hasCreatedConversation = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const currentConversationRef = useRef<string | null>(null)

  const searchParams = useSearchParams()
  const supplierId = searchParams?.get('supplier')
  const listingId = searchParams?.get('listing')

  // Load buyer real profile image
  useEffect(() => {
    const loadBuyer = async () => {
      try {
        if (!session?.user?.id) return
        const res = await fetch(`/api/users/${session.user.id}`)
        if (!res.ok) return
        const data = await res.json()
        const img = data?.image || data?.user?.image || null
        if (img) setBuyerAvatar(img)
      } catch {}
    }
    loadBuyer()
  }, [session?.user?.id])

  // Detect mobile screen size
  useEffect(() => {
    const checkMobileView = () => {
      setIsMobileView(window.innerWidth < 1024) // lg breakpoint
    }
    
    checkMobileView()
    window.addEventListener('resize', checkMobileView)
    
    return () => window.removeEventListener('resize', checkMobileView)
  }, [])

  // Real-time message handling
  useEffect(() => {
    if (!socket || !session?.user?.id) return

    const handleMessageReceived = (data: any) => {
      console.log('Real-time message received:', data)
      const { message, conversationId, fromUserId, toUserId } = data
      
      // Only process messages for the current conversation
      if (conversationId === currentConversationRef.current) {
        const newMsg: Message = {
          id: message.id,
          senderId: fromUserId === session.user.id ? 'buyer' : 'supplier',
          text: message.content,
          timestamp: message.createdAt,
          isRead: message.read
        }

        setSelectedConversation(prev => prev ? {
          ...prev,
          messages: [...prev.messages, newMsg].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
          lastMessage: message.content,
          lastMessageTime: message.createdAt,
          unreadCount: 0
        } : null)

        // Update conversations list
        setConversations(prev => prev.map(conv => 
          conv.id === conversationId 
            ? {
                ...conv,
                lastMessage: message.content,
                lastMessageTime: message.createdAt,
                unreadCount: 0
              }
            : conv
        ))

        setTimeout(scrollToBottom, 100)
      }
    }

    const handleMessageNotification = (data: any) => {
      console.log('Message notification received:', data)
      const { message, conversationId, fromUserId } = data
      
      // Update conversations list with new message
      setConversations(prev => prev.map(conv => 
        conv.id === conversationId 
          ? {
              ...conv,
              lastMessage: message.content,
              lastMessageTime: message.createdAt,
              unreadCount: conv.id === currentConversationRef.current ? 0 : conv.unreadCount + 1
            }
          : conv
      ))

      // Show toast notification if not in current conversation
      if (conversationId !== currentConversationRef.current) {
        toast.success(`New message from ${message.fromUser?.name || 'Supplier'}`)
      }
    }

    const handleUserTyping = (data: any) => {
      const { userId, userName, isTyping } = data
      
      setTypingUsers(prev => {
        if (isTyping) {
          return prev.some(u => u.userId === userId) 
            ? prev 
            : [...prev, { userId, userName, isTyping: true }]
        } else {
          return prev.filter(u => u.userId !== userId)
        }
      })
    }

    const handleMessageRead = (data: any) => {
      const { messageId, userId } = data
      
      setSelectedConversation(prev => prev ? {
        ...prev,
        messages: prev.messages.map(msg => 
          msg.id === messageId ? { ...msg, isRead: true } : msg
        )
      } : null)
    }

    // Set up event listeners
    onMessageReceived(handleMessageReceived)
    onMessageNotification(handleMessageNotification)
    onUserTyping(handleUserTyping)
    onMessageRead(handleMessageRead)

    // Cleanup
    return () => {
      offMessageReceived(handleMessageReceived)
      offMessageNotification(handleMessageNotification)
      offUserTyping(handleUserTyping)
      offMessageRead(handleMessageRead)
    }
  }, [socket, session?.user?.id, onMessageReceived, onMessageNotification, onUserTyping, onMessageRead, offMessageReceived, offMessageNotification, offUserTyping, offMessageRead])

  // Fetch conversations on component mount
  useEffect(() => {
    fetchConversations()
  }, [])

  // Auto-select conversation when URL parameters are present
  useEffect(() => {
    console.log('URL params effect triggered:', { supplierId, listingId, isInitialized, conversationsLength: conversations.length, hasCreated: hasCreatedConversation.current })
    
    if (isInitialized && supplierId && !hasCreatedConversation.current) {
      console.log('Processing URL parameters for supplier:', supplierId)
      
      // Check if supplier ID is invalid and redirect to valid one
      const validSupplierIds = [
        'cmepiprjy000713csybdg9lc4', // Juan Reyes
        'cmepipq4m000113csis07jisd', // Miguel Santose
        'cmepipqx4000413csvnthmykw'  // Maria dela Cruz
      ]
      
      // If supplier ID is invalid, redirect to Juan Reyes (first valid supplier)
      const actualSupplierId = validSupplierIds.includes(supplierId) ? supplierId : 'cmepiprjy000713csybdg9lc4'
      
      if (actualSupplierId !== supplierId) {
        console.log('Redirecting invalid supplier ID to valid one:', supplierId, '->', actualSupplierId)
        // Update the URL without page reload
        const newUrl = new URL(window.location.href)
        newUrl.searchParams.set('supplier', actualSupplierId)
        window.history.replaceState({}, '', newUrl.toString())
        toast.success('Redirected to valid supplier: Juan Reyes')
      }
      
      // First try to find conversation by supplier ID
      let targetConversation = conversations.find(conv => conv.id === actualSupplierId)
      
      if (targetConversation) {
        console.log('Found existing conversation:', targetConversation)
        setSelectedConversation(targetConversation)
        fetchMessages(targetConversation.id)
        enrichConversationProfile(targetConversation.id)
        hasCreatedConversation.current = true
      } else {
        console.log('No existing conversation found, creating new one for supplier:', actualSupplierId)
        hasCreatedConversation.current = true
        createNewConversation(actualSupplierId, listingId)
      }
    }
  }, [isInitialized, supplierId, conversations, listingId])

  // Reset the ref when supplier changes
  useEffect(() => {
    hasCreatedConversation.current = false
  }, [supplierId])

  const createNewConversation = async (supplierId: string, listingId?: string | null) => {
    try {
      console.log('Creating new conversation for supplier:', supplierId, 'listing:', listingId)
      
      // Check if conversation already exists to avoid duplicates
      const existingConversation = conversations.find(conv => conv.id === supplierId)
      
      if (existingConversation) {
        console.log('Found existing conversation, using it instead:', existingConversation)
        setSelectedConversation(existingConversation)
        fetchMessages(existingConversation.id)
        return
      }
      
      // First verify the supplier exists before creating conversation
      const supplierResponse = await fetch(`/api/supplier/profile/${supplierId}`)
      
      if (!supplierResponse.ok) {
        console.error('Supplier not found:', supplierResponse.status)
        toast.error('Invalid supplier ID. Please use a valid supplier.')
        
        // Show available suppliers
        const availableSuppliers = [
          { id: 'cmepiprjy000713csybdg9lc4', name: 'Juan Reyes' },
          { id: 'cmepipq4m000113csis07jisd', name: 'Miguel Santose' },
          { id: 'cmepipqx4000413csvnthmykw', name: 'Maria dela Cruz' }
        ]
        
        console.log('Available suppliers:', availableSuppliers)
        toast.error(`Available suppliers: ${availableSuppliers.map(s => s.name).join(', ')}`)
        return
      }
      
        const supplierData = await supplierResponse.json()
        console.log('Supplier data received:', supplierData)
        
        // Create a new conversation object
        const newConversation: Conversation = {
          id: supplierId,
          participant: {
            name: supplierData.supplier.businessName || 'Supplier',
            businessName: supplierData.supplier.businessName || 'Supplier',
            role: 'SUPPLIER',
            avatar: supplierData.supplier.profileImage || undefined
          },
          lastMessage: listingId ? `Inquiry about listing ${listingId}` : 'New conversation started',
          lastMessageTime: new Date().toISOString(),
          unreadCount: 0,
          messages: []
        }
        
        // Add the new conversation to the conversations list first
        setConversations(prev => [newConversation, ...prev])
        
        // Then set it as selected
        setSelectedConversation(newConversation)
        
        // If there's a listing, add it to the conversation context
        if (listingId) {
          try {
            const listingResponse = await fetch(`/api/listings/${listingId}`)
            if (listingResponse.ok) {
              const listingData = await listingResponse.json()
              const priceInPesos = (listingData.listing.pricePerKg / 100).toFixed(0)
              const contextMessage = `Hi! I'm interested in your ${listingData.listing.species?.name || 'product'} (${listingData.listing.grade || 'Standard'} Grade) at ₱${priceInPesos}/kg. Is this still available?`
              setNewMessage(contextMessage)
            }
          } catch (error) {
            console.error('Error fetching listing details:', error)
            setNewMessage('Hi! I\'m interested in your product. Is this still available?')
          }
        }
        
        console.log('New conversation created and selected successfully')
    } catch (error) {
      console.error('Error creating new conversation:', error)
      toast.error('Failed to create conversation. Please check the supplier ID.')
    }
  }

  const fetchConversations = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/buyer/messages')
      if (response.ok) {
        const data = await response.json()
        const baseConversations: Conversation[] = data.conversations || []
        setConversations(baseConversations)
        setIsInitialized(true)
        
        // Refresh notifications to sync unread counts
        refreshNotifications()

        // Enrich with supplier profile (avatar, businessName) to ensure images show up
        try {
          const enriched = await Promise.all(baseConversations.map(async (conv) => {
            try {
              const profileRes = await fetch(`/api/supplier/profile/${conv.id}`)
              if (!profileRes.ok) return conv
              const profileData = await profileRes.json()
              const supplier = profileData.supplier
              return {
                ...conv,
                participant: {
                  ...conv.participant,
                  name: supplier?.businessName || conv.participant.name,
                  businessName: supplier?.businessName || conv.participant.businessName,
                  avatar: supplier?.profileImage || conv.participant.avatar
                }
              }
            } catch {
              return conv
            }
          }))
          setConversations(enriched)

          // If a conversation is already selected, refresh it with the enriched version
          setSelectedConversation(prev => {
            if (!prev) return prev
            const updated = enriched.find(c => c.id === prev.id)
            return updated || prev
          })
        } catch {
          // ignore enrichment errors silently
        }
      } else {
        console.error('Failed to fetch conversations')
        toast.error('Failed to load conversations')
      }
    } catch (error) {
      console.error('Error fetching conversations:', error)
      toast.error('Failed to load conversations')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchMessages = async (supplierId: string) => {
    try {
      console.log('Fetching messages for supplier:', supplierId)
      const response = await fetch(`/api/buyer/messages/${supplierId}`)
      console.log('Messages response status:', response.status)
      
      if (response.ok) {
        const data = await response.json()
        console.log('Messages data received:', data)
        
        // Sort ascending by timestamp
        const sorted = (data.messages || []).slice().sort((a: Message, b: Message) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        console.log('Sorted messages:', sorted)
        
        setSelectedConversation(prev => prev ? {
          ...prev,
          messages: sorted
        } : null)
        
        // Refresh notifications to sync unread counts
        refreshNotifications()
        
        setTimeout(scrollToBottom, 0)
      } else {
        console.error('Failed to fetch messages, status:', response.status)
        const errorText = await response.text()
        console.error('Error response:', errorText)
        
        // If it's a 404, it means no messages exist yet, which is fine for new conversations
        if (response.status === 404) {
          console.log('No messages found for this conversation yet (this is normal for new conversations)')
          setSelectedConversation(prev => prev ? {
            ...prev,
            messages: []
          } : null)
        } else {
          toast.error('Failed to load messages')
        }
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
      toast.error('Failed to load messages')
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !session?.user?.id) return

    // Double-check that we have a valid supplier ID
    const validSupplierIds = [
      'cmepiprjy000713csybdg9lc4', // Juan Reyes
      'cmepipq4m000113csis07jisd', // Miguel Santose
      'cmepipqx4000413csvnthmykw'  // Maria dela Cruz
    ]

    if (!validSupplierIds.includes(selectedConversation.id)) {
      toast.error('Invalid supplier. Redirecting to valid supplier...')
      // Redirect to Juan Reyes
      const newUrl = new URL(window.location.href)
      newUrl.searchParams.set('supplier', 'cmepiprjy000713csybdg9lc4')
      window.location.href = newUrl.toString()
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/buyer/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          toUserId: selectedConversation.id,
          content: newMessage
        })
      })

      if (response.ok) {
        const result = await response.json()
        
        // Send real-time message via socket
        sendSocketMessage({
          conversationId: selectedConversation.id,
          message: result.message,
          fromUserId: session.user.id,
          toUserId: selectedConversation.id
        })
        
        // Add new message to the conversation
        const newMsg: Message = {
          id: result.message.id,
          senderId: 'buyer',
          text: newMessage,
          timestamp: result.message.createdAt,
          isRead: true
        }
        
        // Update the selected conversation with the new message
        setSelectedConversation(prev => prev ? {
          ...prev,
          messages: [...prev.messages, newMsg].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
          lastMessage: newMessage,
          lastMessageTime: new Date().toISOString(),
          unreadCount: 0
        } : null)
        setTimeout(scrollToBottom, 0)

        // Update the conversations list
        setConversations(prev => prev.map(conv => 
          conv.id === selectedConversation.id 
            ? {
                ...conv,
                lastMessage: newMessage,
                lastMessageTime: new Date().toISOString(),
                unreadCount: 0
              }
            : conv
        ))

        setNewMessage('')
        toast.success('Message sent successfully!')
      } else {
        const errorText = await response.text()
        console.error('Failed to send message:', response.status, errorText)
        
        if (response.status === 400 && errorText.includes('Invalid recipient')) {
          toast.error('Invalid supplier ID. Redirecting to valid supplier...')
          const newUrl = new URL(window.location.href)
          newUrl.searchParams.set('supplier', 'cmepiprjy000713csybdg9lc4')
          window.location.href = newUrl.toString()
        } else {
        toast.error('Failed to send message')
        }
      }
    } catch (error) {
      console.error('Error sending message:', error)
      toast.error('Failed to send message')
    } finally {
      setIsLoading(false)
    }
  }

  const filteredConversations = conversations.filter(conversation =>
    conversation.participant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conversation.participant.businessName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMinutes = diffMs / (1000 * 60)
    const isSameDay = date.toDateString() === now.toDateString()

    if (diffMinutes < 1) {
      return 'Just now'
    }
    if (isSameDay) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    return date.toLocaleDateString()
  }

  const handleConversationSelect = (conversation: Conversation) => {
    // Leave previous conversation if any
    if (currentConversationRef.current) {
      leaveConversation(currentConversationRef.current)
    }
    
    setSelectedConversation(conversation)
    currentConversationRef.current = conversation.id
    
    // Join new conversation
    joinConversation(conversation.id)
    
    fetchMessages(conversation.id)
    enrichConversationProfile(conversation.id)
    
    // Clear typing indicators
    setTypingUsers([])
    
    // On mobile, automatically switch to conversation view
    if (isMobileView) {
      // Mobile view will be handled by the UI state
    }
  }

  const handleBackToList = () => {
    setSelectedConversation(null)
    if (currentConversationRef.current) {
      leaveConversation(currentConversationRef.current)
      currentConversationRef.current = null
    }
    setTypingUsers([])
  }

  const enrichConversationProfile = async (supplierId: string) => {
    try {
      const res = await fetch(`/api/supplier/profile/${supplierId}`)
      if (!res.ok) return
      const { supplier } = await res.json()
      setSelectedConversation(prev => prev && prev.id === supplierId ? {
        ...prev,
        participant: {
          ...prev.participant,
          name: supplier?.businessName || prev.participant.name,
          businessName: supplier?.businessName || prev.participant.businessName,
          avatar: supplier?.profileImage || prev.participant.avatar
        }
      } : prev)

      setConversations(prev => prev.map(conv => conv.id === supplierId ? {
        ...conv,
        participant: {
          ...conv.participant,
          name: supplier?.businessName || conv.participant.name,
          businessName: supplier?.businessName || conv.participant.businessName,
          avatar: supplier?.profileImage || conv.participant.avatar
        }
      } : conv))
    } catch {}
  }

  const scrollToBottom = () => {
    try {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    } catch {}
  }

  // Typing indicator handlers
  const handleTypingStart = useCallback(() => {
    if (!selectedConversation || !session?.user?.id || isTyping) return
    
    setIsTyping(true)
    sendTypingStart({
      conversationId: selectedConversation.id,
      userId: session.user.id,
      userName: session.user.name || 'Buyer'
    })
  }, [selectedConversation, session?.user?.id, session?.user?.name, isTyping, sendTypingStart])

  const handleTypingStop = useCallback(() => {
    if (!selectedConversation || !session?.user?.id || !isTyping) return
    
    setIsTyping(false)
    sendTypingStop({
      conversationId: selectedConversation.id,
      userId: session.user.id,
      userName: session.user.name || 'Buyer'
    })
  }, [selectedConversation, session?.user?.id, session?.user?.name, isTyping, sendTypingStop])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value)
    
    // Handle typing indicators
    if (e.target.value.length > 0) {
      handleTypingStart()
      
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
      
      // Set new timeout to stop typing
      typingTimeoutRef.current = setTimeout(() => {
        handleTypingStop()
      }, 1000)
    } else {
      handleTypingStop()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleTypingStop()
      handleSendMessage()
    }
  }

  const handleDeleteConversation = async (conversationId: string, conversationName: string) => {
    if (!window.confirm(`Are you sure you want to delete the conversation with ${conversationName}? This action cannot be undone.`)) {
      return
    }

    setDeletingConversation(conversationId)

    try {
      const response = await fetch('/api/buyer/messages/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          supplierId: conversationId
        })
      })

      if (response.ok) {
        const result = await response.json()
        
        // Remove the conversation from the list
        setConversations(prev => prev.filter(conv => conv.id !== conversationId))
        
        // If the deleted conversation was selected, clear the selection
        if (selectedConversation?.id === conversationId) {
          setSelectedConversation(null)
        }
        
        toast.success(`Deleted conversation with ${conversationName}`)
      } else {
        const errorText = await response.text()
        console.error('Failed to delete conversation:', response.status, errorText)
        toast.error('Failed to delete conversation')
      }
    } catch (error) {
      console.error('Error deleting conversation:', error)
      toast.error('Failed to delete conversation')
    } finally {
      setDeletingConversation(null)
    }
  }

  const orderedMessages = useMemo(() => {
    if (!selectedConversation?.messages) return []
    return [...selectedConversation.messages].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
  }, [selectedConversation?.messages])

  useEffect(() => {
    scrollToBottom()
  }, [orderedMessages.length])

  // Cleanup typing indicators on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
      if (isTyping && selectedConversation && session?.user?.id) {
        sendTypingStop({
          conversationId: selectedConversation.id,
          userId: session.user.id,
          userName: session.user.name || 'Buyer'
        })
      }
    }
  }, [isTyping, selectedConversation, session?.user?.id, session?.user?.name, sendTypingStop])

  if (isLoading && !isInitialized) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="px-3 sm:px-4 lg:px-6">
                <div className="max-w-7xl mx-auto w-full">
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-gray-600">Loading messages...</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  return (
    <SidebarProvider>
      <FishMartSidebar variant="inset" />
      <SidebarInset>
        <FishMartHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="px-3 sm:px-4 lg:px-6">
              <div className="max-w-7xl mx-auto w-full">
                <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-3xl font-bold text-gray-900">Messages</h1>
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
                  <p className="text-gray-600 mt-2">
                    Communicate with suppliers and manage inquiries
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      const response = await fetch('/api/buyer/messages/demo', { method: 'POST' })
                      if (response.ok) {
                        toast.success('Demo conversations created! Refreshing...')
                        await fetchConversations()
                      } else {
                        toast.error('Failed to create demo conversations')
                      }
                    } catch (error) {
                      toast.error('Error creating demo conversations')
                    }
                  }}
                >
                  Create Demo Conversations
                </Button>
              </div>

              {/* Mobile-First Layout */}
              <div className="flex flex-col lg:grid lg:grid-cols-3 gap-4 sm:gap-6">
                {/* Conversations List */}
                <div className={`lg:col-span-1 ${isMobileView && selectedConversation ? 'hidden' : 'block'}`}>
                  <Card>
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-lg sm:text-xl">Supplier Conversations</CardTitle>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Search suppliers..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10 text-sm sm:text-base"
                        />
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      {filteredConversations.length > 0 ? (
                        <div className="space-y-1">
                          {filteredConversations.map((conversation) => (
                            <div
                              key={conversation.id}
                              className={`p-3 sm:p-4 hover:bg-gray-50 transition-colors group ${
                                selectedConversation?.id === conversation.id ? 'bg-ocean-50 border-r-2 border-ocean-500' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <div 
                                  className="flex-1 min-w-0 cursor-pointer"
                                  onClick={() => handleConversationSelect(conversation)}
                                >
                                  <div className="flex items-center space-x-2 sm:space-x-3">
                                    {conversation.participant.avatar ? (
                                      <img
                                        src={conversation.participant.avatar}
                                        alt={conversation.participant.businessName || conversation.participant.name}
                                        className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-ocean-100 rounded-full flex items-center justify-center">
                                        <User className="h-4 w-4 sm:h-5 sm:w-5 text-ocean-600" />
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-gray-900 truncate">
                                        {conversation.participant.name}
                                      </p>
                                      <p className="text-xs text-gray-500 truncate">
                                        {conversation.participant.businessName}
                                      </p>
                                    </div>
                                  </div>
                                  <p className="text-xs text-gray-600 mt-1 sm:mt-2 line-clamp-2">
                                    {conversation.lastMessage}
                                  </p>
                                </div>
                                <div className="flex items-center space-x-1 sm:space-x-2 ml-2">
                                  <div className="text-right">
                                    <p className="text-xs text-gray-500">
                                      {formatTime(conversation.lastMessageTime)}
                                    </p>
                                    {conversation.unreadCount > 0 && (
                                      <Badge variant="default" className="mt-1 text-xs">
                                        {conversation.unreadCount}
                                      </Badge>
                                    )}
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDeleteConversation(conversation.id, conversation.participant.name)
                                    }}
                                    disabled={deletingConversation === conversation.id}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded-full text-red-500 hover:text-red-700 disabled:opacity-50"
                                    title="Delete conversation"
                                  >
                                    {deletingConversation === conversation.id ? (
                                      <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                                    ) : (
                                      <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 text-center text-gray-500">
                          <p className="text-sm">No conversations found</p>
                          <p className="text-xs text-gray-400 mt-1">Start messaging suppliers to see conversations here</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Chat Area */}
                <div className={`lg:col-span-2 ${isMobileView && !selectedConversation ? 'hidden' : 'block'}`}>
                  <Card className="h-[600px] flex flex-col overflow-hidden">
                    {selectedConversation ? (
                      <>
                        {/* Chat Header */}
                        <CardHeader className="border-b p-4 sm:p-6">
                          <div className="flex items-center space-x-3">
                            {/* Mobile Back Button */}
                            {isMobileView && (
                              <button
                                onClick={handleBackToList}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors lg:hidden"
                                title="Back to conversations"
                              >
                                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                              </button>
                            )}
                            
                            {selectedConversation.participant.avatar ? (
                              <img
                                src={selectedConversation.participant.avatar}
                                alt={selectedConversation.participant.businessName || selectedConversation.participant.name}
                                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-ocean-100 rounded-full flex items-center justify-center">
                                <User className="h-4 w-4 sm:h-5 sm:w-5 text-ocean-600" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <CardTitle className="text-base sm:text-lg truncate">{selectedConversation.participant.name}</CardTitle>
                              <CardDescription className="text-xs sm:text-sm truncate">{selectedConversation.participant.businessName}</CardDescription>
                              {listingId && (
                                <div className="mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    About Listing: {listingId.slice(0, 8)}...
                                  </Badge>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardHeader>

                        {/* Messages */}
                        <CardContent className="flex-1 p-0 overflow-y-auto overflow-x-hidden chat-messages">
                          <div className="p-4 space-y-4 min-w-0">
                            {orderedMessages.length > 0 ? (
                              orderedMessages.map((message) => (
                                <div
                                  key={message.id}
                                  className={`flex w-full ${message.senderId === 'buyer' ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div className={`flex items-end gap-2 min-w-0 max-w-full ${message.senderId === 'buyer' ? 'flex-row-reverse' : 'flex-row'}`}>
                                    {/* Avatar beside message */}
                                    {message.senderId === 'supplier' ? (
                                      selectedConversation.participant.avatar ? (
                                        <img
                                          src={selectedConversation.participant.avatar}
                                          alt={selectedConversation.participant.businessName || selectedConversation.participant.name}
                                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                                        />
                                      ) : (
                                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                                          <User className="h-4 w-4 text-gray-500" />
                                        </div>
                                      )
                                    ) : (
                                      buyerAvatar ? (
                                        <img
                                          src={buyerAvatar}
                                          alt={session?.user?.name || 'You'}
                                          className="w-8 h-8 rounded-full object-cover"
                                        />
                                      ) : session?.user?.image ? (
                                        <img
                                          src={session.user.image}
                                          alt={session.user.name || 'You'}
                                          className="w-8 h-8 rounded-full object-cover"
                                        />
                                      ) : (
                                        <div className="w-8 h-8 bg-ocean-100 rounded-full flex items-center justify-center">
                                          <User className="h-4 w-4 text-ocean-600" />
                                        </div>
                                      )
                                    )}

                                    <div
                                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg break-words min-w-0 message-container w-fit ${
                                        message.senderId === 'buyer'
                                          ? 'bg-ocean-500 text-white'
                                          : 'bg-gray-100 text-gray-900'
                                      }`}
                                    >
                                      <div className="text-sm whitespace-pre-wrap overflow-hidden break-words max-w-full message-content">
                                        {message.text}
                                      </div>
                                      <div className={`flex items-center mt-1 text-xs ${
                                        message.senderId === 'buyer' ? 'text-ocean-100' : 'text-gray-500'
                                      }`}>
                                        <Clock className="h-3 w-3 mr-1" />
                                        {formatTime(message.timestamp)}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="text-center text-gray-500 py-8">
                                <MessageSquare className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                                <p className="text-sm">No messages yet</p>
                                <p className="text-xs">Start the conversation by sending a message</p>
                              </div>
                            )}
                            
                            {/* Typing indicators */}
                            {typingUsers.length > 0 && (
                              <div className="flex items-center gap-2 text-gray-500 text-sm italic">
                                <div className="flex space-x-1">
                                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                </div>
                                <span>
                                  {typingUsers.map(u => u.userName).join(', ')} 
                                  {typingUsers.length === 1 ? ' is' : ' are'} typing...
                                </span>
                              </div>
                            )}
                            
                            <div ref={messagesEndRef} />
                          </div>
                        </CardContent>

                        {/* Message Input */}
                        <div className="p-3 sm:p-4 border-t">
                          <div className="flex space-x-2">
                            <Input
                              placeholder="Type your message..."
                              value={newMessage}
                              onChange={handleInputChange}
                              onKeyPress={handleKeyPress}
                              className="flex-1 text-sm sm:text-base"
                              disabled={isLoading}
                            />
                            <Button
                              onClick={handleSendMessage}
                              disabled={!newMessage.trim() || isLoading}
                              variant="default"
                              size="sm"
                              className="px-3 sm:px-4"
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex-1 flex items-center justify-center p-4">
                        <div className="text-center text-gray-500">
                          <MessageSquare className="h-8 w-8 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-gray-300" />
                          <p className="text-base sm:text-lg font-medium">Select a conversation</p>
                          <p className="text-xs sm:text-sm">Choose a supplier conversation from the list to start messaging</p>
                        </div>
                      </div>
                    )}
                  </Card>
                </div>
              </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
