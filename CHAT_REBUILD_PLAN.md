# Professional Chat System Rebuild - Implementation Plan

## Database Architecture (Confirmed)

### Existing Tables (Keep & Enhance)
```sql
marketplace_conversations
├── id (text, PK)
├── provider_id (text, FK → service_provider_profiles)
├── customer_id (text, nullable)
├── customer_name (text)
├── customer_email (text)
├── customer_phone (text)
├── status (text, default 'active')
├── last_message_at (timestamp)
└── created_at (timestamp)

marketplace_chat_messages
├── id (text, PK)
├── conversation_id (text, FK → marketplace_conversations)
├── sender_type (text, 'customer' | 'provider')
├── sender_name (text)
├── message (text)
├── message_type (text, default 'text')
├── is_read (boolean, default false)
└── sent_at (timestamp)

chat_sessions (App-specific, keep as-is)
├── session_id (text, PK)
├── conversation_id (text)
├── user_id (text, FK → users)
├── sp_identifier (text)
├── created_at (timestamp)
└── last_accessed_at (timestamp)

chat_tokens (App-specific, keep as-is)
├── id (text, PK)
├── token (text, unique)
├── user_id (text, FK → users)
├── sp_identifier (text)
├── is_used (boolean)
├── used_at (timestamp)
├── created_at (timestamp)
├── expires_at (timestamp)
└── conversation_id (text)
```

### New Tables (To Add)
```sql
CREATE TABLE marketplace_chat_participants (
  conversation_id TEXT NOT NULL REFERENCES marketplace_conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'provider', 'admin')),
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_read_message_id TEXT,
  settings JSONB DEFAULT '{}',
  PRIMARY KEY (conversation_id, user_id)
);
CREATE INDEX idx_participants_user ON marketplace_chat_participants(user_id);
CREATE INDEX idx_participants_conversation ON marketplace_chat_participants(conversation_id);

CREATE TABLE marketplace_chat_receipts (
  message_id TEXT NOT NULL REFERENCES marketplace_chat_messages(id) ON DELETE CASCADE,
  recipient_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('delivered', 'read')),
  at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id, recipient_user_id)
);
CREATE INDEX idx_receipts_message ON marketplace_chat_receipts(message_id);
CREATE INDEX idx_receipts_recipient ON marketplace_chat_receipts(recipient_user_id);

CREATE TABLE marketplace_chat_attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES marketplace_chat_messages(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  mime_type TEXT,
  size INTEGER,
  width INTEGER,
  height INTEGER,
  thumb_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_attachments_message ON marketplace_chat_attachments(message_id);
```

### Migration for Existing Tables
```sql
-- Add new columns to marketplace_chat_messages
ALTER TABLE marketplace_chat_messages 
  ADD COLUMN sender_user_id TEXT REFERENCES users(id),
  ADD COLUMN edited_at TIMESTAMP,
  ADD COLUMN deleted_at TIMESTAMP;

-- Backfill sender_user_id from sender_type + conversation participants
-- (Will write migration script)

-- Add index
CREATE INDEX idx_messages_sender_user ON marketplace_chat_messages(sender_user_id);
CREATE INDEX idx_messages_conversation_sent ON marketplace_chat_messages(conversation_id, sent_at DESC);
```

## File Structure

### Backend (Node.js/TypeScript)
```
backend/src/
├── models/
│   ├── ChatRepository.ts          [NEW] - All SQL queries with camelCase mapping
│   └── PostgreSQLDatabase.ts      [KEEP] - Non-chat queries stay here
├── services/
│   └── ChatService.ts              [NEW] - Business logic layer
├── controllers/
│   └── chatController.ts           [NEW] - REST API endpoints
├── socket/
│   ├── chatSocket.ts               [NEW] - Socket.IO chat events
│   └── index.ts                    [UPDATE] - Wire new chat socket
├── types/
│   └── chat.types.ts               [NEW] - TypeScript interfaces
├── validators/
│   └── chatSchemas.ts              [NEW] - Request validation (Zod)
└── middleware/
    └── chatAuth.ts                 [NEW] - Authorization helpers
```

### Web Frontend (Next.js/React)
```
Marketplace/src/
├── lib/
│   └── chatApi.ts                  [NEW] - API client (camelCase only)
├── contexts/
│   └── ChatContext.tsx             [NEW] - Global chat state
├── hooks/
│   ├── useChat.ts                  [NEW] - Main chat hook
│   ├── useConversations.ts         [NEW] - Conversation list
│   ├── useMessages.ts              [NEW] - Message pagination
│   └── useTyping.ts                [NEW] - Typing indicators
├── components/chat/
│   ├── ChatContainer.tsx           [NEW] - Main wrapper
│   ├── ConversationList.tsx        [NEW] - List of conversations
│   ├── ChatWindow.tsx              [NEW] - Active conversation
│   ├── MessageList.tsx             [NEW] - Virtualized message list
│   ├── MessageBubble.tsx           [NEW] - Single message component
│   ├── MessageInput.tsx            [NEW] - Input with attachments
│   ├── TypingIndicator.tsx         [NEW] - "User is typing..."
│   └── AttachmentPreview.tsx       [NEW] - Image/file preview
└── types/
    └── chat.types.ts               [NEW] - TypeScript interfaces
```

### Android App
```
android/app/src/main/java/com/servicetextpro/
├── data/
│   ├── api/
│   │   ├── ChatApiService.kt       [NEW] - Retrofit interface
│   │   └── ChatSocketService.kt    [NEW] - Socket.IO client
│   ├── db/
│   │   ├── ChatDatabase.kt         [NEW] - Room database
│   │   ├── dao/
│   │   │   ├── ConversationDao.kt  [NEW]
│   │   │   ├── MessageDao.kt       [NEW]
│   │   │   └── ReceiptDao.kt       [NEW]
│   │   └── entities/
│   │       ├── Conversation.kt     [NEW]
│   │       ├── Message.kt          [NEW]
│   │       └── Receipt.kt          [NEW]
│   └── repository/
│       └── ChatRepository.kt       [NEW] - Single source of truth
├── ui/
│   └── chat/
│       ├── ChatActivity.kt         [UPDATE]
│       ├── ConversationListFragment.kt [UPDATE]
│       └── ChatFragment.kt         [UPDATE]
└── viewmodel/
    └── ChatViewModel.kt            [UPDATE]
```

## Implementation Order

### Phase 1: Backend Foundation (Day 1)
1. Create `types/chat.types.ts` with all interfaces
2. Create `models/ChatRepository.ts` with camelCase SQL mapping
3. Create `services/ChatService.ts` with business logic
4. Create `validators/chatSchemas.ts` for request validation
5. Write migration SQL scripts

### Phase 2: Backend API & Sockets (Day 1-2)
6. Create `controllers/chatController.ts` with REST endpoints
7. Create `socket/chatSocket.ts` with Socket.IO events
8. Wire everything in `server.ts`
9. Test with Postman/curl

### Phase 3: Web Frontend Core (Day 2-3)
10. Create `lib/chatApi.ts` API client
11. Create `contexts/ChatContext.tsx` state management
12. Create `hooks/useChat.ts` and related hooks
13. Create TypeScript types

### Phase 4: Web Frontend UI (Day 3)
14. Build `ChatContainer.tsx`
15. Build `ConversationList.tsx`
16. Build `ChatWindow.tsx` + `MessageList.tsx`
17. Build `MessageBubble.tsx` (proper alignment logic)
18. Build `MessageInput.tsx`

### Phase 5: Android Integration (Day 4)
19. Update `ChatApiService.kt` to new endpoints
20. Create Room database entities and DAOs
21. Create `ChatRepository.kt` with offline support
22. Update ViewModels and UI
23. Integrate Socket.IO client

### Phase 6: Cleanup & Deploy (Day 5)
24. Remove old chat files (listed below)
25. Run database migrations
26. Deploy backend
27. Deploy web frontend
28. Release Android app update

## Files to Remove

### Backend
- Remove chat methods from `models/PostgreSQLDatabase.ts` (move to ChatRepository)
- Remove old socket handlers from `socket/index.ts`

### Web Frontend
- ❌ DELETE `components/ChatModal.tsx`
- ❌ DELETE `components/ChatWidget.tsx`
- ❌ DELETE `contexts/ChatWidgetContext.tsx`
- ❌ DELETE any other old chat components

### Android
- Check and remove legacy chat service classes if they exist

## API Endpoints (REST)

```
Base: /api/v1/chat

GET    /conversations                    # List conversations (paginated)
POST   /conversations                    # Create conversation
GET    /conversations/:id                # Get conversation details
PATCH  /conversations/:id                # Update conversation settings
DELETE /conversations/:id                # Delete/archive conversation

GET    /conversations/:id/messages       # Get messages (paginated, backward)
POST   /conversations/:id/messages       # Send message
PATCH  /messages/:id                     # Edit message
DELETE /messages/:id                     # Delete message (soft)

POST   /messages/:id/receipts            # Mark as delivered/read
GET    /messages/:id/receipts            # Get receipt status

POST   /uploads                          # Upload attachment (returns URL)
```

## Socket.IO Events

```
Namespace: /chat

Client → Server:
- typing:start { conversationId }
- typing:stop { conversationId }
- message:send { conversationId, type, body, attachments }
- receipt:update { messageId, status }
- presence:update { status }

Server → Client:
- conversation:updated { conversation }
- message:new { conversationId, message }
- message:updated { message }
- message:deleted { messageId }
- receipt:updated { messageId, recipientUserId, status, at }
- typing { conversationId, userId, isTyping }
- presence { userId, status }
```

## Data Format (camelCase everywhere)

```typescript
interface Conversation {
  id: string
  providerId: string
  customerId?: string
  customerName: string
  customerEmail: string
  customerPhone?: string
  status: 'active' | 'archived'
  lastMessageAt: string  // ISO timestamp
  createdAt: string
  unreadCount?: number
  lastMessage?: Message
  participants?: Participant[]
}

interface Message {
  id: string
  conversationId: string
  senderUserId: string
  senderType: 'customer' | 'provider'
  senderName: string
  type: 'text' | 'image' | 'file' | 'system'
  body: string
  messageType?: string  // Legacy field
  sentAt: string
  editedAt?: string
  deletedAt?: string
  isRead: boolean
  attachments?: Attachment[]
  receipts?: Receipt[]
}

interface Participant {
  conversationId: string
  userId: string
  role: 'customer' | 'provider' | 'admin'
  joinedAt: string
  lastReadMessageId?: string
  settings: Record<string, any>
}

interface Receipt {
  messageId: string
  recipientUserId: string
  status: 'delivered' | 'read'
  at: string
}

interface Attachment {
  id: string
  messageId: string
  url: string
  mimeType: string
  size: number
  width?: number
  height?: number
  thumbUrl?: string
}
```

## Message Alignment Logic (Industry Standard)

```typescript
// In MessageBubble component:
const isMyMessage = message.senderUserId === currentUser.id

// Styling:
// My messages: right-aligned, brand color (purple/blue)
// Their messages: left-aligned, neutral color (gray)

<div className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
  <div className={`
    max-w-xs px-4 py-2 rounded-lg
    ${isMyMessage 
      ? 'bg-purple-600 text-white rounded-br-none' 
      : 'bg-gray-200 text-gray-900 rounded-bl-none'
    }
  `}>
    {message.body}
  </div>
</div>
```

## Security Considerations

1. **Authorization**: Every API call checks if user is participant
2. **Rate Limiting**: Max 10 messages/minute per user
3. **Input Validation**: Zod schemas for all requests
4. **XSS Prevention**: Sanitize message content
5. **File Upload**: Validate MIME types, size limits
6. **Socket Auth**: Verify JWT on connection
7. **SQL Injection**: Use parameterized queries only

## Testing Strategy

1. **Unit Tests**: Repositories, services, validators
2. **Integration Tests**: API endpoints with test DB
3. **E2E Tests**: Cypress for web, Espresso for Android
4. **Load Tests**: Socket.IO stress testing
5. **Manual QA**: Cross-platform messaging flow

## Rollout Plan

1. **Week 1**: Backend + Web development
2. **Week 2**: Android development + Testing
3. **Week 3**: Staged rollout (10% → 50% → 100%)
4. **Week 4**: Monitor, fix issues, remove old code

---

## Status: READY TO IMPLEMENT
Next: Start with Phase 1 - Backend Foundation
