-- Check the marketplace_chat_messages table schema
\d marketplace_chat_messages

-- Check a sample message to see the actual data
SELECT id, sender_type, sender_name, message, created_at 
FROM marketplace_chat_messages 
ORDER BY created_at DESC 
LIMIT 5;
