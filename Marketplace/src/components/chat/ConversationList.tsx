/**
 * ConversationList - List of Conversations
 * Shows unread counts, last message, timestamps
 */

'use client'

import React from 'react'
import { Conversation } from '@/lib/chatApi'

interface ConversationListProps {
  conversations: Conversation[]
  activeConversationId: string | null
  onSelectConversation: (conversationId: string) => void
  loading?: boolean
}

export default function ConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
  loading = false
}: ConversationListProps) {
  
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Сега'
    if (diffMins < 60) return `${diffMins} мин`
    if (diffHours < 24) return `${diffHours} ч`
    if (diffDays < 7) return `${diffDays} д`
    
    return date.toLocaleDateString('bg-BG', { day: 'numeric', month: 'short' })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="inline-flex items-center gap-2 text-gray-500">
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>Зареждане...</span>
        </div>
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-center p-8">
        <div className="text-gray-500">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          <p className="text-lg font-medium">Няма разговори</p>
          <p className="text-sm mt-1">Започнете нов разговор с доставчик</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-white">
      {conversations.map((conversation) => {
        const isActive = conversation.id === activeConversationId
        const hasUnread = (conversation.unreadCount || 0) > 0

        return (
          <button
            key={conversation.id}
            onClick={() => onSelectConversation(conversation.id)}
            className={`
              w-full p-4 border-b border-gray-200
              hover:bg-gray-50 transition-colors
              text-left
              ${isActive ? 'bg-purple-50 border-l-4 border-l-purple-600' : ''}
            `}
          >
            <div className="flex items-start gap-3">
              {/* Avatar */}
              <div className={`
                w-12 h-12 rounded-full flex items-center justify-center text-white font-bold
                ${isActive ? 'bg-purple-600' : 'bg-gray-400'}
              `}>
                {conversation.customerName.charAt(0).toUpperCase()}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                {/* Name and timestamp */}
                <div className="flex items-center justify-between mb-1">
                  <h3 className={`font-semibold truncate ${hasUnread ? 'text-gray-900' : 'text-gray-700'}`}>
                    {conversation.customerName}
                  </h3>
                  <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                    {formatTimestamp(conversation.lastMessageAt)}
                  </span>
                </div>

                {/* Last message */}
                <div className="flex items-center justify-between">
                  <p className={`text-sm truncate ${hasUnread ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                    {conversation.lastMessage?.body || 'Няма съобщения'}
                  </p>
                  
                  {/* Unread badge */}
                  {hasUnread && (
                    <span className="ml-2 px-2 py-1 bg-purple-600 text-white text-xs font-bold rounded-full flex-shrink-0">
                      {conversation.unreadCount}
                    </span>
                  )}
                </div>

                {/* Email (optional) */}
                <p className="text-xs text-gray-500 mt-1 truncate">
                  {conversation.customerEmail}
                </p>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
