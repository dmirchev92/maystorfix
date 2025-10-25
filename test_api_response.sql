-- Test what the API should return
SELECT 
  id,
  conversation_id as "conversationId",
  sender_type as "senderType",
  sender_name as "senderName",
  message,
  message_type as "messageType",
  is_read as "isRead",
  sent_at as "timestamp"
FROM marketplace_chat_messages 
WHERE conversation_id = 'in8lbabk5mh6k24o9'
ORDER BY sent_at ASC 
LIMIT 5;
