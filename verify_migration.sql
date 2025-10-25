-- Verify new tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema='public' 
  AND table_name LIKE '%chat%'
ORDER BY table_name;

-- Check new columns on marketplace_chat_messages
\d marketplace_chat_messages

-- Check participants table
SELECT COUNT(*) as participant_count FROM marketplace_chat_participants;

-- Check if messages were backfilled
SELECT 
  COUNT(*) as total_messages,
  COUNT(sender_user_id) as backfilled_messages,
  COUNT(*) - COUNT(sender_user_id) as missing_user_id
FROM marketplace_chat_messages;
