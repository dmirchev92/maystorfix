-- Clear all chat messages
DELETE FROM marketplace_chat_messages;

-- Clear all conversations
DELETE FROM marketplace_conversations;

-- Show results
SELECT 'Chat messages deleted' as status;
SELECT 'Conversations deleted' as status;
