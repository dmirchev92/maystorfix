# Real-Time Notifications Implementation

## Overview
Implemented real-time push notifications for the Android app using WebSocket (Socket.IO) to notify users instantly when:
1. Someone initiates a chat with them
2. Someone creates a case and assigns it to them

## Architecture

### Components Created

1. **SocketService.ts** - WebSocket connection manager
2. **NotificationToast.tsx** - Toast notification UI component
3. **NotificationContext.tsx** - Global notification state management

### Technology Stack
- **Socket.IO Client** - For WebSocket connections
- **React Context API** - For global state management
- **React Native Animated** - For smooth toast animations

## Features Implemented

### 1. WebSocket Connection Management

**File:** `D:\newtry1\ServiceTextPro\src\services\SocketService.ts`

**Features:**
- ✅ Automatic connection on user login
- ✅ Automatic reconnection on disconnect
- ✅ Connection status monitoring
- ✅ User room management
- ✅ Conversation room management
- ✅ Event listeners for various notification types

**Connection Flow:**
```typescript
// Connect when user logs in
SocketService.getInstance().connect(userId, token);

// Join user room for notifications
socket.joinUserRoom(userId);

// Join conversation for real-time chat
socket.joinConversation(conversationId);
```

### 2. Notification Types

#### A. New Message Notifications
**Event:** `new_message_notification`

**Triggered when:**
- Someone sends you a chat message
- You're not currently in that conversation

**Notification shows:**
- 💬 Icon
- Sender name
- Message preview
- Tap to open conversation

#### B. New Case Notifications
**Event:** `new_case_notification`

**Triggered when:**
- Someone creates an open case in your area/category
- A customer creates a case for all providers

**Notification shows:**
- 📋 Icon
- Customer name
- Service type
- Tap to view case details

#### C. Case Assignment Notifications
**Event:** `case_assigned`

**Triggered when:**
- A customer creates a direct case specifically for you
- Someone assigns a case to you

**Notification shows:**
- 🎯 Icon
- "Директна заявка" title
- Service type
- Tap to view case

#### D. Case Status Updates
**Event:** `case_status_update`

**Triggered when:**
- Your case is accepted by a provider
- Case status changes (accepted, declined, completed)

**Notification shows:**
- ✅ Icon (for accepted)
- Status message
- Tap to view case

### 3. Toast Notification UI

**File:** `D:\newtry1\ServiceTextPro\src\components\NotificationToast.tsx`

**Features:**
- ✅ Animated slide-in from top
- ✅ Auto-dismiss after 5 seconds
- ✅ Manual dismiss with X button
- ✅ Tap to navigate to relevant screen
- ✅ Color-coded by notification type
- ✅ Icon for each notification type

**Notification Colors:**
- 💬 Message → Blue (#2196F3)
- 📋 Case → Green (#4CAF50)
- ✅ Success → Green (#10B981)
- ❌ Error → Red (#EF4444)
- ℹ️ Info → Indigo (theme primary)

### 4. Global Notification Context

**File:** `D:\newtry1\ServiceTextPro\src\contexts\NotificationContext.tsx`

**Features:**
- ✅ Manages WebSocket connection lifecycle
- ✅ Handles app state changes (foreground/background)
- ✅ Automatic reconnection when app comes to foreground
- ✅ Global notification state
- ✅ Unread count tracking
- ✅ Notification display management

**Context API:**
```typescript
const { 
  showNotification,      // Show a notification
  clearNotification,     // Dismiss current notification
  unreadCount,           // Number of unread notifications
  refreshUnreadCount     // Refresh unread count
} = useNotifications();
```

## Backend Integration

### WebSocket Events Expected

The backend should emit these events:

#### 1. New Message Notification
```typescript
socket.emit('new_message_notification', {
  messageId: string,
  conversationId: string,
  senderType: 'customer' | 'provider',
  senderName: string,
  message: string,
  customerName: string,
  customerEmail: string,
  timestamp: string
});
```

#### 2. New Case Notification
```typescript
socket.emit('new_case_notification', {
  caseId: string,
  serviceType: string,
  description: string,
  customerName: string,
  assignmentType: 'open' | 'specific',
  timestamp: string
});
```

#### 3. Case Assignment
```typescript
socket.emit('case_assigned', {
  caseId: string,
  serviceType: string,
  description: string,
  customerName: string,
  providerId: string,
  timestamp: string
});
```

#### 4. Case Status Update
```typescript
socket.emit('case_status_update', {
  caseId: string,
  status: 'pending' | 'accepted' | 'declined' | 'completed',
  message: string,
  timestamp: string
});
```

### Room Management

**User Rooms:**
```typescript
// Backend should handle
socket.on('join-user-room', (userId) => {
  socket.join(`user-${userId}`);
});

// Emit to user
io.to(`user-${userId}`).emit('new_message_notification', data);
```

**Conversation Rooms:**
```typescript
// Backend should handle
socket.on('join-conversation', (conversationId) => {
  socket.join(`conversation-${conversationId}`);
});

// Emit to conversation
io.to(`conversation-${conversationId}`).emit('new_message', data);
```

## User Flow

### Scenario 1: New Chat Message

1. **User A** sends message to **User B**
2. **Backend** emits `new_message_notification` to User B's room
3. **User B's app** receives notification via WebSocket
4. **Toast appears** at top of screen: "💬 Ново съобщение от User A"
5. **User B taps** notification → Opens chat with User A
6. **Toast dismisses** automatically

### Scenario 2: New Case Assignment

1. **Customer** creates case and assigns to **Provider**
2. **Backend** emits `case_assigned` to Provider's room
3. **Provider's app** receives notification
4. **Toast appears**: "🎯 Директна заявка - Електричество"
5. **Provider taps** → Opens case details
6. **Provider** can accept/decline

### Scenario 3: Open Case Available

1. **Customer** creates open case
2. **Backend** emits `new_case_notification` to all relevant providers
3. **All providers** receive notification
4. **Toast appears**: "📋 Нова заявка - Customer Name ви изпрати заявка"
5. **Provider taps** → Opens "Налични" tab
6. **Provider** sees case and can accept

## App State Handling

### Foreground
- ✅ WebSocket connected
- ✅ Notifications show as toasts
- ✅ Real-time updates

### Background
- ✅ WebSocket stays connected (for a while)
- ⚠️ OS may kill connection after some time
- ✅ Reconnects when app comes to foreground

### App Killed
- ❌ WebSocket disconnected
- ✅ Reconnects on next app open
- 💡 Future: Implement FCM for background notifications

## Testing

### Test Scenario 1: Chat Notification

1. **Setup:**
   - Login as Provider A on device 1
   - Login as Customer on device 2

2. **Test:**
   - Customer sends message to Provider A
   - Check Provider A's device

3. **Expected:**
   - Toast notification appears
   - Shows sender name and message preview
   - Tapping opens chat

### Test Scenario 2: Case Assignment

1. **Setup:**
   - Login as Provider on device 1
   - Login as Customer on marketplace

2. **Test:**
   - Customer creates direct case for Provider
   - Check Provider's device

3. **Expected:**
   - Toast notification appears
   - Shows "Директна заявка"
   - Tapping opens case details

### Test Scenario 3: Reconnection

1. **Setup:**
   - Login on device
   - Put app in background for 5 minutes

2. **Test:**
   - Bring app to foreground
   - Check console logs

3. **Expected:**
   - "🔄 App became active, reconnecting socket..."
   - "✅ Connected to ServiceText Pro WebSocket server"

## Console Logs

### Connection Logs
```
🔌 Connecting to WebSocket server: https://maystorfix.com
👤 User ID: abc-123
✅ Connected to ServiceText Pro WebSocket server
👤 Joining user room: abc-123
```

### Notification Logs
```
📨 Received new message notification: {...}
📋 Received new case notification: {...}
🎯 Received case assignment: {...}
🔄 Received case status update: {...}
```

### Reconnection Logs
```
❌ Disconnected from WebSocket server: transport close
🔄 Attempting to reconnect (1/5)...
✅ Connected to ServiceText Pro WebSocket server
```

## Future Enhancements

### 1. Firebase Cloud Messaging (FCM)
- Push notifications when app is killed
- Background notifications
- Notification badges

### 2. Notification History
- Store notifications locally
- View past notifications
- Mark as read/unread

### 3. Notification Settings
- Enable/disable notification types
- Quiet hours
- Sound preferences

### 4. Rich Notifications
- Images in notifications
- Action buttons (Accept/Decline)
- Inline reply for messages

### 5. Notification Sounds
- Different sounds for different types
- Vibration patterns
- Custom sounds

## Dependencies

Add to `package.json`:
```json
{
  "dependencies": {
    "socket.io-client": "^4.7.2"
  }
}
```

Install:
```bash
cd D:\newtry1\ServiceTextPro
npm install socket.io-client
```

## Files Created/Modified

### Created:
1. **D:\newtry1\ServiceTextPro\src\services\SocketService.ts**
   - WebSocket connection manager

2. **D:\newtry1\ServiceTextPro\src\components\NotificationToast.tsx**
   - Toast notification UI component

3. **D:\newtry1\ServiceTextPro\src\contexts\NotificationContext.tsx**
   - Global notification state management

### Modified:
4. **D:\newtry1\ServiceTextPro\App.tsx**
   - Wrapped app with NotificationProvider

## Build Commands

```bash
# Install dependencies
cd D:\newtry1\ServiceTextPro
npm install socket.io-client

# Clean build
cd android
.\gradlew.bat clean

# Build APK
.\gradlew.bat assembleRelease

# Upload to server
scp D:\newtry1\ServiceTextPro\android\app\build\outputs\apk\release\app-release.apk root@46.224.11.139:/var/www/servicetextpro/downloads/ServiceTextPro.apk
```

## Summary

✅ Real-time WebSocket connection
✅ Toast notifications for messages and cases
✅ Automatic reconnection
✅ App state handling
✅ Global notification management
✅ Beautiful animated UI
✅ Tap to navigate
✅ Auto-dismiss

Users will now receive instant notifications when:
- 💬 Someone sends them a message
- 📋 Someone creates a case for them
- 🎯 They get a direct case assignment
- ✅ Their case status changes

The notification system is ready for testing! 🎉
