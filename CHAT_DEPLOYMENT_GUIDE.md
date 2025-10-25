# Chat System Deployment Guide

## 📦 Step 1: Install Dependencies

### Backend
```bash
cd d:\newtry1\ServiceTextPro\backend
npm install zod nanoid
```

### Frontend (Web)
```bash
cd d:\newtry1\Marketplace
npm install socket.io-client
```

---

## 🗄️ Step 2: Run Database Migrations

```bash
# Copy migration file to server
scp d:\newtry1\ServiceTextPro\backend\migrations\001_add_chat_enhancements.sql root@46.224.11.139:/tmp/

# Run migration
ssh root@46.224.11.139 sudo -u postgres psql -d servicetext_pro -f /tmp/001_add_chat_enhancements.sql
```

**Expected output:**
```
ALTER TABLE
CREATE INDEX
CREATE INDEX
CREATE INDEX
CREATE TABLE
CREATE INDEX
CREATE INDEX
CREATE TABLE
CREATE INDEX
CREATE INDEX
CREATE INDEX
CREATE TABLE
CREATE INDEX
UPDATE 15  (messages backfilled)
UPDATE 10  (messages backfilled)
INSERT 0 1 (participants added)
INSERT 0 1 (participants added)
NOTICE:  Migration completed successfully:
NOTICE:    Total messages: 15
NOTICE:    Backfilled messages: 15
NOTICE:    Total conversations: 1
NOTICE:    Total participants: 2
```

---

## 🔌 Step 3: Wire Backend Routes & Sockets

### 3.1: Update server.ts to include ChatController

Create or update `backend/src/server.ts`:

```typescript
import { ChatController, chatErrorHandler } from './controllers/chatControllerV2'
import { ChatService } from './services/ChatService'
import { ChatRepository } from './models/ChatRepository'
import { ChatSocketHandler } from './socket/chatSocket'
import { DatabaseFactory } from './models/DatabaseFactory'

// Initialize chat system
const db = DatabaseFactory.getDatabase()
const chatRepo = new ChatRepository(db.pool)
const chatService = new ChatService(chatRepo)
const chatController = new ChatController(chatService)

// Chat routes
app.get('/api/v1/chat/conversations', chatController.getConversations)
app.post('/api/v1/chat/conversations', chatController.createConversation)
app.get('/api/v1/chat/conversations/:id', chatController.getConversation)
app.get('/api/v1/chat/conversations/:id/messages', chatController.getMessages)
app.post('/api/v1/chat/conversations/:id/messages', chatController.sendMessage)
app.post('/api/v1/chat/conversations/:id/read', chatController.markAsRead)
app.patch('/api/v1/chat/messages/:id', chatController.editMessage)
app.delete('/api/v1/chat/messages/:id', chatController.deleteMessage)
app.post('/api/v1/chat/messages/:id/receipts', chatController.updateReceipt)
app.get('/api/v1/chat/messages/:id/receipts', chatController.getReceipts)

// Chat error handler
app.use('/api/v1/chat', chatErrorHandler)

// Initialize chat sockets
const chatSocketHandler = new ChatSocketHandler(io, chatService)
chatSocketHandler.initialize()
```

---

## 🚀 Step 4: Deploy Backend

```bash
# Upload new files
scp -r d:\newtry1\ServiceTextPro\backend\src\types root@46.224.11.139:/var/www/servicetextpro/backend/src/
scp -r d:\newtry1\ServiceTextPro\backend\src\models\ChatRepository.ts root@46.224.11.139:/var/www/servicetextpro/backend/src/models/
scp -r d:\newtry1\ServiceTextPro\backend\src\services\ChatService.ts root@46.224.11.139:/var/www/servicetextpro/backend/src/services/
scp -r d:\newtry1\ServiceTextPro\backend\src\controllers\chatControllerV2.ts root@46.224.11.139:/var/www/servicetextpro/backend/src/controllers/
scp -r d:\newtry1\ServiceTextPro\backend\src\validators root@46.224.11.139:/var/www/servicetextpro/backend/src/
scp -r d:\newtry1\ServiceTextPro\backend\src\socket\chatSocket.ts root@46.224.11.139:/var/www/servicetextpro/backend/src/socket/

# Install dependencies on server
ssh root@46.224.11.139 "cd /var/www/servicetextpro/backend && npm install zod nanoid"

# Restart backend
ssh root@46.224.11.139 pm2 restart servicetextpro-backend
```

---

## 🌐 Step 5: Deploy Frontend

```bash
# Install dependencies locally
cd d:\newtry1\Marketplace
npm install socket.io-client

# Build
npm run build

# Upload
scp -r d:\newtry1\Marketplace\.next root@46.224.11.139:/var/www/servicetextpro/Marketplace/
scp -r d:\newtry1\Marketplace\src\lib\chatApi.ts root@46.224.11.139:/var/www/servicetextpro/Marketplace/src/lib/
scp -r d:\newtry1\Marketplace\src\contexts\ChatContext.tsx root@46.224.11.139:/var/www/servicetextpro/Marketplace/src/contexts/
scp -r d:\newtry1\Marketplace\src\components\chat root@46.224.11.139:/var/www/servicetextpro/Marketplace/src/components/
scp -r d:\newtry1\Marketplace\src\app\chat root@46.224.11.139:/var/www/servicetextpro/Marketplace/src/app/

# Restart frontend
ssh root@46.224.11.139 pm2 restart servicetextpro-frontend
```

---

## ✅ Step 6: Test the System

### 6.1: Test Backend API

```bash
# Get conversations
curl -H "Authorization: Bearer YOUR_TOKEN" https://maystorfix.com/api/v1/chat/conversations

# Send message
curl -X POST -H "Authorization: Bearer YOUR_TOKEN" -H "Content-Type: application/json" \
  -d '{"type":"text","body":"Test message"}' \
  https://maystorfix.com/api/v1/chat/conversations/CONVERSATION_ID/messages
```

### 6.2: Test Web Interface

1. Go to https://maystorfix.com/chat
2. Login as service provider
3. Check conversations list
4. Open a conversation
5. Send a message
6. Verify real-time delivery

### 6.3: Test Cross-Platform

1. Send message from web
2. Check if it appears in Android app
3. Send message from Android
4. Check if it appears in web

---

## 🧹 Step 7: Remove Old Chat Files (After Testing)

**⚠️ ONLY after confirming new system works!**

```bash
# Backup old files first
ssh root@46.224.11.139 "mkdir -p /var/www/servicetextpro/backup/old_chat"
ssh root@46.224.11.139 "cp /var/www/servicetextpro/Marketplace/src/components/ChatModal.tsx /var/www/servicetextpro/backup/old_chat/"
ssh root@46.224.11.139 "cp /var/www/servicetextpro/Marketplace/src/components/ChatWidget.tsx /var/www/servicetextpro/backup/old_chat/"
ssh root@46.224.11.139 "cp /var/www/servicetextpro/Marketplace/src/contexts/ChatWidgetContext.tsx /var/www/servicetextpro/backup/old_chat/"

# Remove old files
ssh root@46.224.11.139 "rm /var/www/servicetextpro/Marketplace/src/components/ChatModal.tsx"
ssh root@46.224.11.139 "rm /var/www/servicetextpro/Marketplace/src/components/ChatWidget.tsx"
ssh root@46.224.11.139 "rm /var/www/servicetextpro/Marketplace/src/contexts/ChatWidgetContext.tsx"
```

---

## 📱 Step 8: Update Android App

### 8.1: Add Dependencies

In `android/app/build.gradle`:

```gradle
dependencies {
    // Socket.IO
    implementation 'io.socket:socket.io-client:2.1.0'
    
    // Room Database
    implementation "androidx.room:room-runtime:2.6.0"
    kapt "androidx.room:room-compiler:2.6.0"
    implementation "androidx.room:room-ktx:2.6.0"
}
```

### 8.2: Update API Endpoints

Update `ChatApiService.kt` to use new endpoints:
- `/api/v1/chat/conversations`
- `/api/v1/chat/conversations/:id/messages`
- etc.

### 8.3: Update Socket Connection

```kotlin
val socket = IO.socket("https://maystorfix.com/chat", IO.Options().apply {
    auth = mapOf("token" to authToken)
    transports = arrayOf("websocket", "polling")
})
```

---

## 🔍 Step 9: Monitoring & Logs

### Check Backend Logs
```bash
ssh root@46.224.11.139 pm2 logs servicetextpro-backend --lines 50
```

### Check Frontend Logs
```bash
ssh root@46.224.11.139 pm2 logs servicetextpro-frontend --lines 50
```

### Check Database
```bash
ssh root@46.224.11.139 sudo -u postgres psql -d servicetext_pro -c "SELECT COUNT(*) FROM marketplace_chat_messages WHERE sender_user_id IS NOT NULL;"
```

---

## 🎯 Success Criteria

- ✅ Backend API responds with camelCase data
- ✅ Socket.IO connects successfully
- ✅ Messages send and receive in real-time
- ✅ Typing indicators work
- ✅ Read receipts update
- ✅ Web ↔ Android messaging works
- ✅ No console errors
- ✅ Old chat files removed

---

## 🐛 Troubleshooting

### Issue: "Cannot find module 'zod'"
**Solution:** Run `npm install zod nanoid` in backend directory

### Issue: Socket not connecting
**Solution:** Check JWT token is valid and `/chat` namespace is initialized

### Issue: Messages not appearing
**Solution:** Check browser console for errors, verify API responses

### Issue: Database migration fails
**Solution:** Check if tables already exist, run migration manually line by line

---

## 📞 Support

If issues persist:
1. Check backend logs: `pm2 logs servicetextpro-backend`
2. Check frontend logs: `pm2 logs servicetextpro-frontend`
3. Check browser console (F12)
4. Verify database schema: `\d marketplace_chat_messages`

---

**Status:** Ready for deployment
**Estimated Time:** 30-45 minutes
**Risk Level:** Low (old system remains as backup)
