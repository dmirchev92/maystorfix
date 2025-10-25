-- Check marketplace chat tables
\d marketplace_conversations
\d marketplace_chat_messages

-- Check sample data
SELECT * FROM marketplace_conversations LIMIT 3;
SELECT * FROM marketplace_chat_messages LIMIT 5;
