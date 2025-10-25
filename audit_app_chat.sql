-- Find all chat/message/conversation related tables
SELECT table_name, table_type 
FROM information_schema.tables 
WHERE table_schema='public' 
  AND (
    table_name ILIKE '%chat%' 
    OR table_name ILIKE '%message%' 
    OR table_name ILIKE '%conversation%'
  )
ORDER BY table_name;

-- Show all tables for reference
SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;
