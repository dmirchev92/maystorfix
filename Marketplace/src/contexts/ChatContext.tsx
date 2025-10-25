/**
 * ChatContext - Global Chat State Management
 * Handles conversations, messages, socket connections
 * Professional implementation with proper typing
 */

'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { ChatApi, Conversation, Message } from '@/lib/chatApi'
import { useAuth } from './AuthContext'

interface ChatContextType {
  // State
  conversations: Conversation[]
  activeConversationId: string | null
  messages: Record<string, Message[]> // conversationId -> messages
  loading: boolean
  connected: boolean

  // Actions
  setActiveConversation: (conversationId: string | null) => void
  loadConversations: () => Promise<void>
  loadMessages: (conversationId: string) => Promise<void>
  sendMessage: (conversationId: string, body: string, type?: Message['type']) => Promise<void>
  markAsRead: (conversationId: string) => Promise<void>
  
  // Socket
  socket: Socket | null
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

export function ChatProvider({ 
  children,
  initialConversationId 
}: { 
  children: React.ReactNode
  initialConversationId?: string
}) {
  const { user, isAuthenticated } = useAuth()
  
  // State
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(initialConversationId || null)
  const [messages, setMessages] = useState<Record<string, Message[]>>({})
  const [loading, setLoading] = useState(false)
  const [connected, setConnected] = useState(false)
  
  // Socket
  const socketRef = useRef<Socket | null>(null)

  // ==================== SOCKET CONNECTION ====================

  useEffect(() => {
    console.log('🔍 ChatContext - Socket connection useEffect triggered')
    console.log('🔍 ChatContext - Socket connection check:', {
      isAuthenticated,
      hasUser: !!user,
      userId: user?.id,
      currentSocket: !!socketRef.current
    })

    if (!isAuthenticated || !user) {
      console.log('⏸️ ChatContext - Waiting for authentication, skipping socket connection')
      return
    }
    
    console.log('✅ ChatContext - Auth verified, proceeding with socket connection...')

    // Get auth token (check both possible keys)
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token')
    console.log('🔍 ChatContext - Token check:', {
      hasAuthToken: !!localStorage.getItem('auth_token'),
      hasToken: !!localStorage.getItem('token'),
      foundToken: !!token,
      tokenPreview: token ? token.substring(0, 20) + '...' : 'none'
    })
    
    if (!token) {
      console.error('❌ No auth token found for socket connection')
      return
    }
    console.log('✅ Found auth token, initializing socket connection...')

    // Connect to /chat namespace (backend initializes chat socket at /chat)
    // Use base URL without /api/v1 for socket connection
    const baseUrl = 'https://maystorfix.com'
    const socket = io(`${baseUrl}/chat`, {
      auth: { token },
      transports: ['websocket', 'polling']
    })
    
    console.log('🔌 Connecting to Socket.IO /chat namespace:', {
      url: `${baseUrl}/chat`,
      hasToken: !!token
    })

    socket.on('connect', () => {
      console.log('✅ Chat socket connected:', socket.id)
      console.log('🔌 Socket details:', {
        connected: socket.connected,
        id: socket.id,
        transport: socket.io.engine.transport.name
      })
      setConnected(true)
    })

    socket.on('disconnect', () => {
      console.log('❌ Chat socket disconnected')
      setConnected(false)
    })

    socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error)
    })

    // Listen for new messages
    console.log('👂 Setting up listener for message:new event')
    socket.on('message:new', (data: { conversationId: string; message: Message }) => {
      console.log('📨 *** NEW MESSAGE RECEIVED via message:new ***')
      console.log('📨 Full data:', data)
      console.log('📨 Message details:', {
        conversationId: data.conversationId,
        messageId: data.message?.id,
        body: data.message?.body?.substring(0, 50),
        senderType: data.message?.senderType
      })
      
      setMessages(prev => ({
        ...prev,
        [data.conversationId]: [...(prev[data.conversationId] || []), data.message]
      }))

      // Update conversation last message
      setConversations(prev =>
        prev.map(conv =>
          conv.id === data.conversationId
            ? { ...conv, lastMessage: data.message, lastMessageAt: data.message.sentAt }
            : conv
        )
      )
    })

    // Listen for message updates
    socket.on('message:updated', (data: { message: Message }) => {
      console.log('✏️ Message updated:', data)
      
      setMessages(prev => ({
        ...prev,
        [data.message.conversationId]: (prev[data.message.conversationId] || []).map(msg =>
          msg.id === data.message.id ? data.message : msg
        )
      }))
    })

    // Listen for message deletions
    socket.on('message:deleted', (data: { messageId: string }) => {
      console.log('🗑️ Message deleted:', data)
      
      // Remove message from all conversations
      setMessages(prev => {
        const updated = { ...prev }
        Object.keys(updated).forEach(convId => {
          updated[convId] = updated[convId].filter(msg => msg.id !== data.messageId)
        })
        return updated
      })
    })

    // Listen for typing indicators
    socket.on('typing', (data: { conversationId: string; userId: string; userName: string; isTyping: boolean }) => {
      console.log('⌨️ Typing indicator:', data)
      // Handle typing indicator in UI (can be implemented in components)
    })

    // Listen for presence updates
    socket.on('presence', (data: { userId: string; status: 'online' | 'offline' | 'away' }) => {
      console.log('👤 Presence update:', data)
      // Handle presence in UI (can be implemented in components)
    })

    // Listen for conversation updates
    socket.on('conversation:updated', (data: { conversationId: string; lastMessageAt: string }) => {
      console.log('🔄 Conversation updated:', data)
      
      setConversations(prev =>
        prev.map(conv =>
          conv.id === data.conversationId
            ? { ...conv, lastMessageAt: data.lastMessageAt }
            : conv
        )
      )
    })

    socketRef.current = socket

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [isAuthenticated, user])

  // ==================== JOIN/LEAVE CONVERSATION ====================

  useEffect(() => {
    if (!socketRef.current || !activeConversationId) {
      console.log('🔍 Join conversation check:', {
        hasSocket: !!socketRef.current,
        activeConversationId,
        connected
      })
      return
    }

    // Join conversation room
    console.log(`🚪 Joining conversation room: ${activeConversationId}`)
    console.log(`🔌 Socket state:`, {
      connected: socketRef.current.connected,
      id: socketRef.current.id
    })
    
    socketRef.current.emit('conversation:join', { conversationId: activeConversationId })
    console.log(`✅ Emitted conversation:join for: ${activeConversationId}`)

    return () => {
      if (socketRef.current && activeConversationId) {
        console.log(`🚪 Leaving conversation: ${activeConversationId}`)
        socketRef.current.emit('conversation:leave', { conversationId: activeConversationId })
      }
    }
  }, [activeConversationId, connected])

  // ==================== API ACTIONS ====================

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true)
      const data = await ChatApi.getConversations()
      setConversations(data.conversations)
    } catch (error) {
      console.error('Error loading conversations:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      setLoading(true)
      const data = await ChatApi.getMessages(conversationId)
      setMessages(prev => ({
        ...prev,
        [conversationId]: data.messages
      }))
    } catch (error) {
      console.error('Error loading messages:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  const sendMessage = useCallback(async (
    conversationId: string,
    body: string,
    type: Message['type'] = 'text'
  ) => {
    try {
      console.log('📤 Sending message via Socket.IO:', {
        conversationId,
        bodyPreview: body.substring(0, 50),
        type,
        socketConnected: socketRef.current?.connected,
        socketId: socketRef.current?.id
      })

      if (!socketRef.current || !socketRef.current.connected) {
        console.error('❌ Socket not connected, cannot send message')
        throw new Error('Socket not connected')
      }

      // Optimistic update - add temp message
      const tempId = `temp-${Date.now()}`
      const tempMessage: Message = {
        id: tempId,
        conversationId,
        type,
        body,
        senderUserId: user?.id || '',
        senderType: user?.role === 'service_provider' ? 'provider' : 'customer',
        senderName: user?.firstName || 'You',
        sentAt: new Date().toISOString(),
        isRead: false
      }

      setMessages(prev => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] || []), tempMessage]
      }))

      // Send via Socket.IO
      console.log('📡 Emitting message:send event via socket...')
      socketRef.current.emit('message:send', {
        conversationId,
        type,
        body
      })
      console.log('✅ Message sent via socket')
      console.log('⏳ Waiting for message:new event to receive the real message...')
      
    } catch (error) {
      console.error('Error sending message:', error)
      // Remove temp message on error
      setMessages(prev => ({
        ...prev,
        [conversationId]: (prev[conversationId] || []).filter(msg => !msg.id.startsWith('temp-'))
      }))
    }
  }, [user])

  const markAsRead = useCallback(async (conversationId: string) => {
    try {
      await ChatApi.markAsRead(conversationId)
      
      // Update local state
      setMessages(prev => ({
        ...prev,
        [conversationId]: (prev[conversationId] || []).map(msg => ({
          ...msg,
          isRead: true
        }))
      }))

      setConversations(prev =>
        prev.map(conv =>
          conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
        )
      )
    } catch (error) {
      console.error('Error marking as read:', error)
    }
  }, [])

  // ==================== LOAD CONVERSATIONS ON MOUNT ====================

  useEffect(() => {
    if (isAuthenticated) {
      loadConversations()
    }
  }, [isAuthenticated, loadConversations])

  const value: ChatContextType = {
    conversations,
    activeConversationId,
    messages,
    loading,
    connected,
    setActiveConversation: setActiveConversationId,
    loadConversations,
    loadMessages,
    sendMessage,
    markAsRead,
    socket: socketRef.current
  }

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

export function useChat() {
  const context = useContext(ChatContext)
  if (!context) {
    throw new Error('useChat must be used within ChatProvider')
  }
  return context
}
