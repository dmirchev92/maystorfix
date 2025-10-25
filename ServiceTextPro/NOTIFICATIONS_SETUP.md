# 📱 Push Notifications Setup Guide

## Overview
The mobile app now has push notifications for:
- **💬 New chat messages** - Messenger-style balloon notifications
- **📋 New case assignments** - Pop-up notifications for new service requests

## Installation Steps

### 1. Install Dependencies
```bash
cd D:/newtry1/ServiceTextPro
npm install
```

### 2. Link Native Modules (if needed)
```bash
npx react-native link @notifee/react-native
```

### 3. Rebuild the App
```bash
# Clean build
cd android
./gradlew clean
cd ..

# Rebuild
npx react-native run-android
```

## Features Implemented

### 📬 Chat Message Notifications
**Trigger:** When a new message arrives from a customer
**Behavior:**
- Shows messenger-style notification with sender name and message
- Only shows if:
  - App is in background, OR
  - User is viewing a different conversation
- Increments badge count
- Tapping notification opens the chat

**Visual Style:**
- Blue color scheme
- Sender name as title
- Message preview as body
- Messaging-style Android notification

### 📋 Case Assignment Notifications
**Trigger:** When a new case is assigned to the service provider
**Behavior:**
- Shows notification with case details
- Priority-based visual indicators:
  - 🟢 Low priority
  - 🟡 Medium priority
  - 🟠 High priority
  - 🔴 Urgent priority
- Action buttons: "View Case" and "Dismiss"
- Increments badge count
- Tapping notification opens the case details

**Visual Style:**
- Color-coded by priority
- Customer name and service type
- Description preview
- Big text style for full details

## Testing Instructions

### Test Chat Notifications

1. **Setup:**
   - Login to mobile app as Service Provider
   - Open a chat with a customer
   - Leave the chat screen or put app in background

2. **Trigger notification:**
   - From marketplace web app, send a message as the customer
   - Or use Socket.IO to emit a `new_message` event

3. **Expected result:**
   - Notification appears with sender name and message
   - Tapping opens the chat conversation
   - Badge count increases

### Test Case Assignment Notifications

1. **Setup:**
   - Login to mobile app as Service Provider
   - Go to dashboard

2. **Trigger notification:**
   - From marketplace, create a new case assigned to this provider
   - Or use Socket.IO to emit a `case_assigned` event

3. **Expected result:**
   - Notification appears with case details
   - Priority indicator shows correct color
   - Tapping opens the case
   - Badge count increases

## Socket.IO Events

### Chat Message Event
```typescript
socket.emit('new_message', {
  id: 'msg_123',
  conversationId: 'conv_456',
  senderType: 'customer',
  senderName: 'John Doe',
  message: 'Hello, I need help with my plumbing',
  timestamp: new Date().toISOString()
})
```

### Case Assignment Event
```typescript
socket.emit('case_assigned', {
  id: 'case_789',
  customerName: 'Jane Smith',
  serviceType: 'Electrician',
  description: 'Need to fix electrical outlet',
  priority: 'high' // 'low' | 'medium' | 'high' | 'urgent'
})
```

## Notification Channels (Android)

### Chat Messages Channel
- **ID:** `chat_messages`
- **Name:** Chat Messages
- **Importance:** HIGH
- **Sound:** Default
- **Vibration:** Enabled

### Case Assignments Channel
- **ID:** `case_assignments`
- **Name:** Case Assignments
- **Importance:** HIGH
- **Sound:** Default
- **Vibration:** Enabled (longer for urgent)

## Badge Count Management

The app manages notification badge counts:
- **Increment:** When new notification arrives
- **Clear:** When user opens the app or views notifications
- **Manual:** Can be cleared via `NotificationService.clearBadgeCount()`

## Permissions

The app requests these permissions:
- **POST_NOTIFICATIONS** - Show notifications (Android 13+)
- **VIBRATE** - Vibrate on notification

Permissions are requested automatically when the app starts.

## Troubleshooting

### Notifications not showing
1. Check notification permissions in app settings
2. Verify Socket.IO is connected
3. Check console logs for notification service errors
4. Ensure app is in background or different screen

### Notifications showing for own messages
- This is prevented by tracking `currentConversationId`
- Only shows notifications for messages from other users

### Badge count not updating
- Check if `NotificationService.incrementBadgeCount()` is called
- Verify badge permissions are granted

## API Reference

### NotificationService Methods

```typescript
// Initialize service
await NotificationService.getInstance().initialize()

// Show chat notification
await notificationService.showChatNotification({
  conversationId: string,
  senderName: string,
  message: string,
  timestamp: string
})

// Show case notification
await notificationService.showCaseNotification({
  caseId: string,
  customerName: string,
  serviceType: string,
  description: string,
  priority: 'low' | 'medium' | 'high' | 'urgent'
})

// Badge management
await notificationService.incrementBadgeCount()
await notificationService.clearBadgeCount()
await notificationService.setBadgeCount(5)

// Cancel notifications
await notificationService.cancelAllNotifications()
await notificationService.cancelNotification(notificationId)
```

## Next Steps

1. **Test thoroughly** with real Socket.IO events
2. **Add navigation** to specific screens when tapping notifications
3. **Customize sounds** for different notification types
4. **Add iOS support** (currently Android-only)
5. **Implement notification history** in the app

## Notes

- Notifications only show when app is in background or user is on different screen
- Badge count persists across app restarts
- Notification channels can be customized by user in Android settings
- All notifications are local (no FCM/push server needed for now)
