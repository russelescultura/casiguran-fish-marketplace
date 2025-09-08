'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { MessageSquare, Send, Search, User, Clock, Wifi, WifiOff, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { FishMartSidebar } from '@/components/fishmart-sidebar'
import { FishMartHeader } from '@/components/fishmart-header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import toast from 'react-hot-toast'
import { createConfirmationNotification } from '@/components/providers/notification-provider'
import { useSocket } from '@/components/providers/socket-provider'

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
}

interface Message {
  id: string
  fromUserId: string
  toUserId: string
  content: string
  createdAt: string
  read: boolean
}

interface TypingUser {
  userId: string
  userName: string
  isTyping: boolean
}

export default function SupplierMessagesPage() {
  const { data: session } = useSession()
  const searchParams = useSearchParams()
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
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [pendingBuyerId, setPendingBuyerId] = useState<string | null>(null)
  const [supplierAvatar, setSupplierAvatar] = useState<string | null>(null)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [orderInfo, setOrderInfo] = useState<any>(null)
  const [hasSentOrderInfo, setHasSentOrderInfo] = useState(false)
  const [buyerConfirmation, setBuyerConfirmation] = useState<'pending' | 'confirmed' | 'rejected' | null>(null)
  const [confirmationMessage, setConfirmationMessage] = useState<string>('')
  const [showConfirmationMessages, setShowConfirmationMessages] = useState(true)
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const hasSentOrderInfoRef = useRef(false)
  const processedBuyerIds = useRef<Set<string>>(new Set())
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const currentConversationRef = useRef<string | null>(null)

  // Load supplier real profile image
  useEffect(() => {
    const loadSupplier = async () => {
      try {
        if (!session?.user?.id) return
        // Try supplier profile (accepts supplier id or userId)
        try {
          const resProfile = await fetch(`/api/supplier/profile/${session.user.id}`)
          if (resProfile.ok) {
            const data = await resProfile.json()
            const img = data?.supplier?.profileImage || null
            if (img) {
              setSupplierAvatar(img)
              return
            }
          }
        } catch {}
        // Fallback to users endpoint
        const res = await fetch(`/api/users/${session.user.id}`)
        if (res.ok) {
          const data = await res.json()
          const img = data?.image || null
          if (img) setSupplierAvatar(img)
        }
      } catch {}
    }
    loadSupplier()
  }, [session?.user?.id])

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
          fromUserId: message.fromUserId,
          toUserId: message.toUserId,
          content: message.content,
          createdAt: message.createdAt,
          read: message.read
        }

        setMessages(prev => [...prev, newMsg].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()))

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
      
      // Update conversations list with new message (don't manually increment unread count)
      setConversations(prev => prev.map(conv => 
        conv.id === conversationId 
          ? {
              ...conv,
              lastMessage: message.content,
              lastMessageTime: message.createdAt,
              // Don't manually increment unreadCount - let the API handle it
              unreadCount: conv.id === currentConversationRef.current ? 0 : conv.unreadCount
            }
          : conv
      ))

      // Show toast notification if not in current conversation
      if (conversationId !== currentConversationRef.current) {
        toast.success(`New message from ${message.fromUser?.name || 'Buyer'}`)
      }

      // Refresh conversations to get accurate unread count from database
      fetchConversations()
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
      
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, read: true } : msg
      ))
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
    
    // Cleanup function to reset processed buyer IDs
    return () => {
      processedBuyerIds.current.clear()
    }
  }, [])

  // Consolidated effect for handling buyer parameters and auto-searching
  useEffect(() => {
    if (!isInitialized || !searchParams) return

    const buyerId = searchParams.get('buyer')
    const orderParam = searchParams.get('order')
    
    // Handle order parameter
    if (orderParam && orderParam !== orderId) {
      console.log('Order ID from URL:', orderParam)
      setOrderId(orderParam)
      fetchOrderInfo(orderParam)
    }
    
    // Handle buyer parameter - only process once per buyer ID
    if (buyerId && !processedBuyerIds.current.has(buyerId)) {
      console.log('Processing new buyer ID:', buyerId)
      processedBuyerIds.current.add(buyerId)
      setPendingBuyerId(buyerId)
      
      if (conversations.length > 0) {
        // Try to find existing conversation
        const existingConversation = conversations.find(c => c.id === buyerId)
        if (existingConversation) {
          console.log('Found existing conversation with buyer:', existingConversation.participant.name)
          setSelectedConversation(existingConversation)
          fetchMessages(buyerId)
          enrichBuyer(buyerId)
          toast.success(`Opened conversation with ${existingConversation.participant.name}`)
        } else {
          // Start new conversation after a short delay
          setTimeout(async () => {
            await startNewConversation(buyerId)
            enrichBuyer(buyerId)
          }, 500)
        }
      }
    } else if (conversations.length > 0 && !selectedConversation && !buyerId) {
      // Don't auto-select first conversation - let user choose
      // This keeps the conversation list visible by default
    }
  }, [searchParams, conversations, isInitialized, selectedConversation, orderId])


  const fetchConversations = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/supplier/messages')
      if (response.ok) {
        const data = await response.json()
        setConversations(data.conversations)
        setIsInitialized(true)
        // Reset processed buyer IDs when conversations are refreshed
        processedBuyerIds.current.clear()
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

  // Reset order info ref when order changes
  useEffect(() => {
    console.log('Resetting order info ref for new order:', orderId)
    hasSentOrderInfoRef.current = false
  }, [orderId])

  // Auto-hide confirmation messages after 5 seconds when buyer confirms
  useEffect(() => {
    if (buyerConfirmation === 'confirmed') {
      const timer = setTimeout(() => {
        setShowConfirmationMessages(false)
      }, 5000) // 5 seconds

      return () => clearTimeout(timer)
    }
  }, [buyerConfirmation])

  // Completely hide confirmation section after fade-out animation
  useEffect(() => {
    if (!showConfirmationMessages && buyerConfirmation === 'confirmed') {
      const hideTimer = setTimeout(() => {
        setHasSentOrderInfo(false)
        setBuyerConfirmation(null)
        setConfirmationMessage('')
        setShowConfirmationMessages(true)
      }, 500) // Wait for fade-out animation to complete

      return () => clearTimeout(hideTimer)
    }
  }, [showConfirmationMessages, buyerConfirmation])

  const fetchMessages = async (buyerId: string) => {
    try {
      const response = await fetch(`/api/supplier/messages/${buyerId}`)
      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages)
        
        // Check for buyer confirmation responses if order info was sent
        if (hasSentOrderInfo && buyerConfirmation === 'pending' && data.messages) {
          // Look for recent buyer messages that might contain confirmation
          const buyerMessages = data.messages.filter((msg: Message) => 
            msg.fromUserId === buyerId && 
            new Date(msg.createdAt) > new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          )
          
          buyerMessages.forEach((msg: Message) => {
            detectBuyerConfirmation(msg.content)
          })
        }
      } else {
        console.error('Failed to fetch messages')
        toast.error('Failed to load messages')
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
      toast.error('Failed to load messages')
    }
  }

  const fetchOrderInfo = async (orderId: string) => {
    try {
      console.log('Fetching order info for:', orderId)
      const response = await fetch(`/api/orders/${orderId}`)
      if (response.ok) {
        const data = await response.json()
        setOrderInfo(data.order)
        console.log('Order info fetched:', data.order)
      } else {
        console.error('Failed to fetch order info, status:', response.status)
        toast.error('Failed to load order information')
      }
    } catch (error) {
      console.error('Error fetching order info:', error)
      toast.error('Failed to load order information')
    }
  }

  const sendOrderInformation = async (buyerId: string) => {
    if (!orderInfo || !buyerId) {
      console.log('Cannot send order info - missing orderInfo or buyerId:', { orderInfo, buyerId })
      return
    }

    // Prevent multiple sends
    if (hasSentOrderInfoRef.current) {
      console.log('Order info already sent, preventing duplicate send')
      return
    }

    try {
      console.log('Sending order information to buyer:', buyerId, 'order:', orderInfo)
      hasSentOrderInfoRef.current = true // Set this immediately to prevent multiple sends
      
      // Format the order information message with modern, friendly design
      const orderMessage = `📋 **ORDER CONFIRMATION REQUEST**\n\n` +
        `**Order Information**\n\n` +
        `🆔 Order ID: ${orderInfo.id.slice(0, 12)}...\n` +
        `📅 Date: ${new Date(orderInfo.createdAt).toLocaleDateString('en-US', { 
          weekday: 'short', 
          month: 'short', 
          day: 'numeric',
          year: 'numeric'
        })}\n` +
        `🐟 Product: ${orderInfo.listing?.species || 'Fish Product'}\n` +
        `📦 Quantity: ${orderInfo.qtyKg} kg\n` +
        `💰 Total Amount: ₱${(orderInfo.totalAmount / 100).toLocaleString()}\n` +
        `📊 Status: ${orderInfo.status}\n\n` +
        `Please confirm if this order information is correct and let me know if you have any questions or need to make changes.\n\n` +
        `**Simple confirmation:**\n` +
        `✅ Reply **"YES"** to confirm\n` +
        `❌ Reply **"NO"** if changes needed\n\n` +
        `Thank you! 😊`

      const response = await fetch('/api/supplier/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          toUserId: buyerId,
          content: orderMessage
        })
      })

      if (response.ok) {
        const result = await response.json()
        console.log('Order info sent successfully:', result)
        setHasSentOrderInfo(true)
        setBuyerConfirmation('pending')
        
        // Add the message to the current conversation
        const newMsg: Message = {
          id: result.message.id,
          fromUserId: session?.user?.id || '',
          toUserId: buyerId,
          content: orderMessage,
          createdAt: result.message.createdAt,
          read: false
        }
        
        setMessages(prev => [...prev, newMsg])
        
        // Update conversation last message
        setConversations(prev => prev.map(conv => 
          conv.id === buyerId 
            ? { ...conv, lastMessage: orderMessage, lastMessageTime: new Date().toISOString() }
            : conv
        ))
        
        toast.success('Order information sent to buyer!')
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('Failed to send order info:', errorData)
        toast.error('Failed to send order information')
      }
    } catch (error) {
      console.error('Error sending order info:', error)
      toast.error('Failed to send order information')
    }
  }

  const detectBuyerConfirmation = (messageContent: string) => {
    const content = messageContent.toLowerCase().trim()
    
    // Check for explicit YES responses
    if (content === 'yes' || content === 'y' || 
        content.includes('yes,') || content.includes('yes ') ||
        content.includes('confirm') || content.includes('correct') || 
        content.includes('proceed') || content.includes('continue') || 
        content.includes('accept') || content.includes('approved') ||
        content.includes('everything looks good') || content.includes('all good') ||
        content.includes('that\'s correct') || content.includes('is correct')) {
      setBuyerConfirmation('confirmed')
      setConfirmationMessage('✅ **BUYER CONFIRMED!** Order information is correct and approved.')
      setShowConfirmationMessages(true) // Reset to show messages again
      toast.success('🎉 Buyer confirmed the order! Proceed with fulfillment.')
      return true
    }
    
    // Check for explicit NO responses
    if (content === 'no' || content === 'n' ||
        content.includes('no,') || content.includes('no ') ||
        content.includes('wrong') || content.includes('incorrect') ||
        content.includes('change') || content.includes('modify') || 
        content.includes('cancel') || content.includes('reject') ||
        content.includes('problem') || content.includes('issue') ||
        content.includes('concern') || content.includes('modification') ||
        content.includes('need to change') || content.includes('have concerns')) {
      setBuyerConfirmation('rejected')
      setConfirmationMessage('❌ **BUYER HAS CONCERNS** - Please review and address their issues.')
      toast.error('⚠️ Buyer has concerns about the order. Please review their message.')
      return true
    }
    
    // Check for neutral/uncertain responses
    if (content.includes('maybe') || content.includes('not sure') ||
        content.includes('need to think') || content.includes('will check') ||
        content.includes('let me verify') || content.includes('need to confirm')) {
      setBuyerConfirmation('pending')
      setConfirmationMessage('⏳ Buyer needs more time to confirm. Following up recommended.')
      toast.success('⏳ Buyer needs more time to confirm the order.')
      return true
    }
    
    return false
  }

  const checkForBuyerConfirmation = async () => {
    if (!selectedConversation || !hasSentOrderInfo) return
    
    try {
      // Refresh messages to check for new confirmations
      await fetchMessages(selectedConversation.id)
      toast.success('Checked for buyer confirmation')
    } catch (error) {
      console.error('Error checking for confirmation:', error)
      toast.error('Failed to check for confirmation')
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !session?.user?.id) return

    setIsLoading(true)

    try {
      const response = await fetch('/api/supplier/messages', {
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
        
        // Add new message to messages list
        const newMsg: Message = {
          id: result.message.id,
          fromUserId: result.message.fromUserId,
          toUserId: result.message.toUserId,
          content: newMessage,
          createdAt: result.message.createdAt,
          read: false
        }
        
        setMessages(prev => [...prev, newMsg])
        setNewMessage('')
        
        // Update conversation last message
        setConversations(prev => {
          const existingIndex = prev.findIndex(c => c.id === selectedConversation.id)
          if (existingIndex >= 0) {
            // Update existing conversation
            return prev.map(c => 
              c.id === selectedConversation.id 
                ? { ...c, lastMessage: newMessage, lastMessageTime: new Date().toISOString(), unreadCount: 0 }
                : c
            )
          } else {
            // Add new conversation to the list only if it doesn't already exist
            if (!prev.some(c => c.id === selectedConversation.id)) {
            const newConversation: Conversation = {
              id: selectedConversation.id,
              participant: selectedConversation.participant,
              lastMessage: newMessage,
              lastMessageTime: new Date().toISOString(),
              unreadCount: 0
            }
            return [newConversation, ...prev]
            }
            return prev
          }
        })

        toast.success('Message sent successfully')
      } else {
        toast.error('Failed to send message')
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

    if (diffMinutes < 1) return 'Just now'
    if (isSameDay) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    return date.toLocaleDateString()
  }

  const scrollToBottom = () => {
    try {
      const messagesContainer = document.querySelector('.messages-container')
      if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight
      }
    } catch {}
  }

  // Typing indicator handlers
  const handleTypingStart = useCallback(() => {
    if (!selectedConversation || !session?.user?.id || isTyping) return
    
    setIsTyping(true)
    sendTypingStart({
      conversationId: selectedConversation.id,
      userId: session.user.id,
      userName: session.user.name || 'Supplier'
    })
  }, [selectedConversation, session?.user?.id, session?.user?.name, isTyping, sendTypingStart])

  const handleTypingStop = useCallback(() => {
    if (!selectedConversation || !session?.user?.id || !isTyping) return
    
    setIsTyping(false)
    sendTypingStop({
      conversationId: selectedConversation.id,
      userId: session.user.id,
      userName: session.user.name || 'Supplier'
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
          userName: session.user.name || 'Supplier'
        })
      }
    }
  }, [isTyping, selectedConversation, session?.user?.id, session?.user?.name, sendTypingStop])

  const handleConversationSelect = (conversation: Conversation) => {
    // Leave previous conversation if any
    if (currentConversationRef.current) {
      leaveConversation(currentConversationRef.current)
    }
    
    setSelectedConversation(conversation)
    setPendingBuyerId(null)
    currentConversationRef.current = conversation.id
    
    // Join new conversation
    joinConversation(conversation.id)
    
    fetchMessages(conversation.id)
    enrichBuyer(conversation.id)
    
    // Clear typing indicators
    setTypingUsers([])
  }

  const startNewConversation = async (buyerId: string) => {
    try {
      console.log('Starting new conversation with buyer ID:', buyerId)
      
      // Check if conversation already exists to prevent duplicates
      if (conversations.some(c => c.id === buyerId)) {
        console.log('Conversation already exists for this buyer, selecting it instead')
        const existingConversation = conversations.find(c => c.id === buyerId)
        if (existingConversation) {
          setSelectedConversation(existingConversation)
          setPendingBuyerId(null)
            fetchMessages(buyerId)
            enrichBuyer(buyerId)
          toast.success(`Opened existing conversation with ${existingConversation.participant.name}`)
          return
        }
      }
      
      // Get buyer info first
      const response = await fetch(`/api/users/${buyerId}`)
      console.log('API response status:', response.status)
      
      if (response.ok) {
        const buyer = await response.json()
        console.log('Buyer data received:', buyer)
        console.log('Buyer name:', buyer.name)
        console.log('Buyer businessName:', buyer.businessName)
        console.log('Buyer relation:', buyer.buyer)
        console.log('Buyer relation businessName:', buyer.buyer?.businessName)
        console.log('Full buyer object:', JSON.stringify(buyer, null, 2))
        
        // Create a placeholder conversation
        const newConversation: Conversation = {
          id: buyerId,
          participant: {
            name: buyer.name || buyer.buyer?.businessName || 'Unknown Buyer',
            businessName: buyer.buyer?.businessName || buyer.businessName || 'Individual Buyer',
            role: 'BUYER',
            avatar: buyer.image
          },
          lastMessage: 'Start a new conversation',
          lastMessageTime: new Date().toISOString(),
          unreadCount: 0
        }
        
        // Add to conversations list to prevent duplicates
        setConversations(prev => {
          if (prev.some(c => c.id === buyerId)) {
            return prev // Don't add if already exists
          }
          return [newConversation, ...prev]
        })
        
        setSelectedConversation(newConversation)
        setPendingBuyerId(null)
        setMessages([])
        
        // Try to fetch any existing messages for this buyer
        try {
          await fetchMessages(buyerId)
        } catch (error) {
          console.log('No existing messages found for this buyer')
        }
        
        toast.success('New conversation started!')
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('API error response:', errorData)
        
        // Fallback: Create conversation with minimal buyer info
        console.log('Creating fallback conversation with buyer ID:', buyerId)
        const fallbackConversation: Conversation = {
          id: buyerId,
          participant: {
            name: 'Buyer',
            businessName: 'Individual Buyer',
            role: 'BUYER',
            avatar: undefined
          },
          lastMessage: 'Start a new conversation',
          lastMessageTime: new Date().toISOString(),
          unreadCount: 0
        }
        
        // Add to conversations list to prevent duplicates
        setConversations(prev => {
          if (prev.some(c => c.id === buyerId)) {
            return prev // Don't add if already exists
          }
          return [fallbackConversation, ...prev]
        })
        
        setSelectedConversation(fallbackConversation)
        setPendingBuyerId(null)
        setMessages([])
        
        // Try to fetch any existing messages for this buyer
        try {
          await fetchMessages(buyerId)
        } catch (error) {
          console.log('No existing messages found for this buyer')
        }
        
        toast.success('New conversation started (using fallback buyer info)')
      }
    } catch (error) {
      console.error('Error starting new conversation:', error)
      
      // Final fallback: Create conversation even if API fails
      console.log('Creating final fallback conversation with buyer ID:', buyerId)
      const finalFallbackConversation: Conversation = {
        id: buyerId,
        participant: {
          name: 'Buyer',
          businessName: 'Individual Buyer',
          role: 'BUYER',
          avatar: undefined
        },
        lastMessage: 'Start a new conversation',
        lastMessageTime: new Date().toISOString(),
        unreadCount: 0
      }
      
      // Add to conversations list to prevent duplicates
      setConversations(prev => {
        if (prev.some(c => c.id === buyerId)) {
          return prev // Don't add if already exists
        }
        return [finalFallbackConversation, ...prev]
      })
      
      setSelectedConversation(finalFallbackConversation)
      setPendingBuyerId(null)
      setMessages([])
      
      // Try to fetch any existing messages for this buyer
      try {
        await fetchMessages(buyerId)
      } catch (error) {
        console.log('No existing messages found for this buyer')
      }
      
      toast.success('New conversation started (API failed, using fallback)')
    }
  }


  const enrichBuyer = async (buyerId: string) => {
    try {
      const response = await fetch(`/api/users/${buyerId}`)
      if (response.ok) {
        const buyer = await response.json()
        setConversations(prev =>
          prev.map(c =>
            c.id === buyerId
              ? { ...c, participant: { ...c.participant, avatar: buyer.image } }
              : c
          )
        )
      }
    } catch (error) {
      console.error('Error enriching buyer:', error)
    }
  }

  if (isLoading && !isInitialized) {
    return (
      <SidebarProvider>
        <FishMartSidebar variant="inset" />
        <SidebarInset>
          <FishMartHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="px-4 lg:px-6">
                <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                  {/* Header Skeleton */}
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-96" />
                  </div>
                  
                  {/* Messages Grid Skeleton */}
                  <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
                    {/* Conversations List Skeleton */}
                    <div className="lg:col-span-1">
                      <Card>
                        <CardHeader>
                          <Skeleton className="h-6 w-32" />
                          <Skeleton className="h-10 w-full" />
                        </CardHeader>
                        <CardContent className="p-0">
                          <div className="space-y-1">
                            {Array.from({ length: 3 }).map((_, i) => (
                              <div key={i} className="p-4">
                                <div className="flex items-center space-x-3">
                                  <Skeleton className="h-10 w-10 rounded-full" />
                                  <div className="space-y-2 flex-1">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-3 w-32" />
                                    <Skeleton className="h-3 w-40" />
                                  </div>
                                  <Skeleton className="h-4 w-12" />
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                    
                    {/* Chat Area Skeleton */}
                    <div className="lg:col-span-2">
                      <Card className="h-[600px]">
                        <CardHeader>
                          <div className="flex items-center space-x-3">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="space-y-2">
                              <Skeleton className="h-6 w-32" />
                              <Skeleton className="h-4 w-24" />
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                              <div className="flex items-end gap-2">
                                <Skeleton className="h-8 w-8 rounded-full" />
                                <Skeleton className="h-12 w-48 rounded-lg" />
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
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
            <div className="px-4 lg:px-6">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                {/* Header - Mobile First */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Messages</h1>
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
                      <p className="text-gray-600 text-sm sm:text-base">
                        Communicate with buyers and manage inquiries
                      </p>
                    </div>
                    
                    {/* Debug Buttons - Hidden on mobile, shown on desktop */}
                    <div className="hidden lg:flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            const response = await fetch('/api/supplier/messages/demo', { method: 'POST' })
                            if (response.ok) {
                              toast.success('Demo messages created! Refreshing conversations...')
                              await fetchConversations()
                            } else {
                              toast.error('Failed to create demo messages')
                            }
                          } catch (error) {
                            toast.error('Error creating demo messages')
                          }
                        }}
                      >
                        Create Demo Messages
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          window.open('/api/supplier/messages/test', '_blank')
                        }}
                      >
                        Test API
                      </Button>
                    </div>
                  </div>
                  
                  {/* Status Messages - Mobile First */}
                  {pendingBuyerId && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800 font-medium">
                        Buyer ID from URL: {pendingBuyerId}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">
                        Automatically opening conversation with this buyer...
                      </p>
                    </div>
                  )}
                  
                </div>

                {/* Messages Interface - Full Width */}
                <div className="w-full">
                    <Card className="h-[400px] sm:h-[500px] lg:h-[600px] flex flex-col overflow-hidden">
                      {selectedConversation ? (
                        <>
                          {/* Chat Header with Back Button */}
                          <CardHeader className="border-b pb-3">
                            <div className="flex items-center space-x-3">
                              {/* Back button to return to conversation list */}
                              <Button
                                 variant="ghost"
                                     size="sm"
                                onClick={() => setSelectedConversation(null)}
                                className="p-2 hover:bg-gray-100"
                              >
                                <ArrowLeft className="h-4 w-4" />
                                   </Button>
                              
                              {selectedConversation.participant.avatar ? (
                                <img 
                                  src={selectedConversation.participant.avatar} 
                                  alt={selectedConversation.participant.name}
                                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover flex-shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                  <User className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <CardTitle className="text-base sm:text-lg truncate">{selectedConversation.participant.name}</CardTitle>
                                <CardDescription className="text-xs sm:text-sm truncate">{selectedConversation.participant.businessName}</CardDescription>
                                {orderId && orderInfo && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                      📋 Order: {orderInfo.id.slice(0, 8)}... • {orderInfo.status}
                                    </Badge>
                                    {buyerConfirmation && (
                                      <>
                                        {buyerConfirmation === 'pending' && (
                                          <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                                            ⏳ Awaiting Confirmation
                                          </Badge>
                                        )}
                                        {buyerConfirmation === 'confirmed' && (
                                          <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                                            ✅ Order Confirmed
                                          </Badge>
                                        )}
                                        {buyerConfirmation === 'rejected' && (
                                          <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                                            ❌ Concerns Raised
                                          </Badge>
                                        )}
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardHeader>

                          {/* Messages - Mobile First */}
                          <CardContent className="flex-1 p-0 overflow-y-auto overflow-x-hidden chat-messages messages-container">
                            <div className="p-3 sm:p-4 space-y-3 sm:space-y-4 min-w-0">
                              {messages.length > 0 ? (
                                messages.map((message) => (
                                  <div
                                    key={message.id}
                                    className={`flex w-full ${message.fromUserId === selectedConversation.id ? 'justify-start' : 'justify-end'}`}
                                  >
                                    <div className={`flex items-end gap-2 min-w-0 max-w-[85%] sm:max-w-md ${message.fromUserId === selectedConversation.id ? 'flex-row' : 'flex-row-reverse'}`}>
                                      {/* Avatar beside message */}
                                      {message.fromUserId === selectedConversation.id ? (
                                        selectedConversation.participant.avatar ? (
                                          <img
                                            src={selectedConversation.participant.avatar}
                                            alt={selectedConversation.participant.name}
                                            className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover flex-shrink-0"
                                          />
                                        ) : (
                                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                                            <User className="h-3 w-3 sm:h-4 sm:w-4 text-gray-500" />
                                          </div>
                                        )
                                      ) : (
                                        supplierAvatar ? (
                                          <img
                                            src={supplierAvatar}
                                            alt={session?.user?.name || 'You'}
                                            className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover flex-shrink-0"
                                          />
                                        ) : (
                                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                            <User className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
                                          </div>
                                        )
                                      )}

                                      <div
                                        className={`max-w-full px-3 sm:px-4 py-2 rounded-lg break-words min-w-0 message-container ${
                                          message.fromUserId === selectedConversation.id
                                            ? 'bg-gray-100 text-gray-900'
                                            : 'bg-blue-500 text-white'
                                        }`}
                                      >
                                        <div className="text-xs sm:text-sm whitespace-pre-wrap overflow-hidden break-words max-w-full message-content">
                                          {message.content}
                                        </div>
                                        <div className={`flex items-center mt-1 text-xs ${
                                          message.fromUserId === selectedConversation.id ? 'text-gray-500' : 'text-blue-100'
                                        }`}>
                                          <Clock className="h-3 w-3 mr-1" />
                                          {formatTime(message.createdAt)}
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
                      
                    </div>
                  </CardContent>

                          {/* Message Input - Mobile First */}
                          <div className="p-3 sm:p-4 border-t">
                            {/* Order Information Status */}
                            {orderId && orderInfo && (
                              <div className="mb-3">
                                {hasSentOrderInfo ? (
                                  <div className={`p-3 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg transition-opacity duration-500 ${
                                    buyerConfirmation === 'confirmed' && !showConfirmationMessages ? 'opacity-0' : 'opacity-100'
                                  }`}>
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                          <span className="text-lg">✅</span>
                                          <p className="text-sm font-medium text-green-800">
                                            Order Information Sent Successfully!
                                          </p>
                                        </div>
                                        
                                        <div className="space-y-1">
                                          {buyerConfirmation === 'pending' && (
                                            <p className="text-xs text-yellow-700 bg-yellow-100 px-2 py-1 rounded">
                                              ⏳ <strong>Status:</strong> Waiting for buyer confirmation
                                            </p>
                                          )}
                                          {buyerConfirmation === 'confirmed' && showConfirmationMessages && (
                                            <p className="text-xs text-green-700 bg-green-100 px-2 py-1 rounded">
                                              ✅ <strong>Status:</strong> Buyer has confirmed the order!
                                            </p>
                                          )}
                                          {buyerConfirmation === 'rejected' && (
                                            <p className="text-xs text-red-700 bg-red-100 px-2 py-1 rounded">
                                              ❌ <strong>Status:</strong> Buyer has indicated concerns
                                            </p>
                                          )}
                                        </div>
                                        
                                        {confirmationMessage && showConfirmationMessages && (
                                          <p className="text-xs text-gray-700 mt-2 p-2 bg-white rounded border">
                                            {confirmationMessage}
                                          </p>
                                        )}
                                      </div>
                                      
                                      <div className="flex gap-2">
                                        {buyerConfirmation === 'pending' && (
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={checkForBuyerConfirmation}
                                            className="text-xs px-2 py-1 bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 flex-1 sm:flex-none"
                                          >
                                            🔄 Check
                                          </Button>
                                        )}
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            hasSentOrderInfoRef.current = false
                                            setHasSentOrderInfo(false)
                                            setBuyerConfirmation(null)
                                            setConfirmationMessage('')
                                            setShowConfirmationMessages(true)
                                          }}
                                          className="text-xs px-2 py-1 text-orange-600 border-orange-200 hover:bg-orange-50 flex-1 sm:flex-none"
                                        >
                                          🔄 Reset
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => sendOrderInformation(selectedConversation.id)}
                                    className="w-full text-blue-600 border-blue-200 hover:bg-blue-50"
                                  >
                                    📋 Send Order Information to Buyer
                                  </Button>
                                )}
                              </div>
                            )}
                            
                            <div className="flex gap-2">
                              <Input
                                placeholder="Type your message..."
                                value={newMessage}
                                onChange={handleInputChange}
                                onKeyPress={handleKeyPress}
                                className="flex-1 text-sm"
                                disabled={isLoading}
                              />
                              <Button
                                onClick={handleSendMessage}
                                disabled={!newMessage.trim() || isLoading}
                                variant="default"
                                size="sm"
                              >
                                <Send className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </>
                      ) : pendingBuyerId ? (
                        <div className="flex-1 flex items-center justify-center p-4">
                          <div className="text-center text-gray-500">
                            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                            <p className="text-lg font-medium">New Conversation</p>
                            <p className="text-sm mb-4">Start a new conversation with this buyer</p>
                            <Button
                              onClick={() => startNewConversation(pendingBuyerId)}
                              variant="default"
                              className="flex items-center gap-2 w-full sm:w-auto"
                            >
                              <MessageSquare className="h-4 w-4" />
                              Start New Conversation
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col p-4">
                          {/* Contact Selection Header */}
                          <div className="mb-4">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Choose a Contact</h3>
                            <p className="text-sm text-gray-600">Select a buyer to start messaging</p>
                          </div>
                          
                          {/* Search Bar */}
                          <div className="mb-4">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                              <Input
                                placeholder="Search buyers..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                              />
                            </div>
                          </div>
                          
                          {/* Contact List */}
                          <div className="flex-1 overflow-y-auto">
                            {filteredConversations.length > 0 ? (
                              <div className="space-y-2">
                                {filteredConversations.map((conversation) => (
                                  <div
                                    key={conversation.id}
                                    className="p-3 cursor-pointer hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors"
                                    onClick={() => handleConversationSelect(conversation)}
                                  >
                                    <div className="flex items-center space-x-3">
                                      {conversation.participant.avatar ? (
                                        <img 
                                          src={conversation.participant.avatar} 
                                          alt={conversation.participant.name}
                                          className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                                        />
                                      ) : (
                                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                          <User className="h-5 w-5 text-blue-600" />
                                        </div>
                                      )}
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900 truncate">
                                          {conversation.participant.name}
                                        </p>
                                        <p className="text-xs text-gray-500 truncate">
                                          {conversation.participant.businessName}
                                        </p>
                                        <p className="text-xs text-gray-600 mt-1 line-clamp-1">
                                          {conversation.lastMessage}
                                        </p>
                                      </div>
                                      <div className="text-right flex-shrink-0">
                                        <p className="text-xs text-gray-500">
                                          {formatTime(conversation.lastMessageTime)}
                                        </p>
                                        {conversation.unreadCount > 0 && (
                                          <Badge variant="default" className="mt-1 text-xs">
                                            {conversation.unreadCount}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-center text-gray-500 py-8">
                            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                <p className="text-sm">No conversations found</p>
                                <p className="text-xs text-gray-400 mt-1">
                                  {searchTerm ? 'Try a different search term' : 'No conversations available'}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
