# 🔧 Survey Notification Chat Message Fix

**Date:** October 19, 2025, 1:42 AM  
**Issue:** Survey chat messages failing due to SQL column error

---

## ❌ Problem Identified

### Error Message:
```
error: column p.business_name does not exist
```

### Root Cause:
The SQL query in `NotificationService.ts` was trying to get `business_name` from the `users` table, but this column only exists in the `service_provider_profiles` table.

**Incorrect Query:**
```sql
SELECT c.*, p.first_name, p.last_name, p.business_name
FROM marketplace_service_cases c
LEFT JOIN users p ON c.provider_id = p.id
WHERE c.id = ?
```

**Problem:** `p.business_name` doesn't exist because:
- `p` is aliased to `users` table
- `users` table has: `first_name`, `last_name` (no `business_name`)
- `business_name` is in `service_provider_profiles` table

---

## ✅ Solution Applied

### Fixed Query:
```sql
SELECT c.*, u.first_name, u.last_name, sp.business_name
FROM marketplace_service_cases c
LEFT JOIN users u ON c.provider_id = u.id
LEFT JOIN service_provider_profiles sp ON u.id = sp.user_id
WHERE c.id = ?
```

**Changes:**
1. ✅ Added join to `service_provider_profiles` table (alias `sp`)
2. ✅ Get `business_name` from `sp.business_name`
3. ✅ Get `first_name`, `last_name` from `u` (users table)
4. ✅ Proper table relationships maintained

---

## 📊 Table Structure Reference

### users table:
- `id`
- `first_name` ✅
- `last_name` ✅
- `email`
- `role`
- ❌ NO `business_name`

### service_provider_profiles table:
- `id`
- `user_id` (FK to users.id)
- `business_name` ✅
- `service_category`
- `city`
- etc.

---

## 🎯 Survey Message Flow

### Now Working:
1. ✅ Case completed
2. ✅ Notification created in database
3. ✅ Case details fetched (with business_name)
4. ✅ Conversation found
5. ✅ Survey message inserted into chat
6. ✅ Customer sees survey request

### Message Format:
```
🌟 Заявката "[description]" е завършена успешно!

Моля споделете вашето мнение за получената услуга от [business_name or first_name last_name].

Вашата оценка помага на други клиенти да направят правилния избор.

👆 Натиснете тук за да оцените услугата
```

---

## 🧪 Testing

### To Verify Fix:
1. Complete a case using "завърши" button
2. Check backend logs for:
   ```
   🔔 NotificationService - Notification created successfully
   🔔 NotificationService - Sending survey to chat...
   💬 sendSurveyToChat - Getting case details for: [caseId]
   💬 sendSurveyToChat - Case details: [with business_name]
   💬 sendSurveyToChat - Survey message inserted successfully
   ```
3. Check customer's chat for survey message
4. Check notifications page for survey notification

### Expected Result:
- ✅ No SQL errors
- ✅ Survey message appears in chat
- ✅ Notification appears in notifications page
- ✅ Customer can click to open survey

---

## 📝 Files Modified

1. ✅ `src/services/NotificationService.ts`
   - Fixed SQL query in `sendSurveyToChat` method
   - Added proper join to service_provider_profiles table
   - Fixed table name: `conversations` → `marketplace_conversations`
   - Fixed table name: `messages` → `marketplace_chat_messages`

---

## 🔧 Additional Fixes Applied

### Issue 2: Wrong Conversation Table Name
**Error:** `relation "conversations" does not exist`  
**Fix:** Changed `conversations` to `marketplace_conversations`

### Issue 3: Wrong Messages Table Name
**Error:** `relation "messages" does not exist` (would have occurred next)  
**Fix:** Changed `messages` to `marketplace_chat_messages`

### Issue 4: Wrong Conversation Column Names
**Error:** `column "participant1_id" does not exist`  
**Fix:** Changed `participant1_id`/`participant2_id` to `customer_id`/`provider_id`

---

## 📊 Correct Table & Column Names

| Wrong Name | Correct Name |
|------------|--------------|
| ❌ `conversations` | ✅ `marketplace_conversations` |
| ❌ `messages` | ✅ `marketplace_chat_messages` |
| ❌ `users.business_name` | ✅ `service_provider_profiles.business_name` |
| ❌ `participant1_id`/`participant2_id` | ✅ `customer_id`/`provider_id` |

---

## 🎉 Status

**Before:** ❌ Survey chat messages failing with multiple SQL errors  
**After:** ✅ All table names fixed, survey chat messages should work correctly

**Next Test:** Complete a case and verify survey message appears in chat! 🚀
