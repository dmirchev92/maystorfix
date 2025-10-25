# Case API Fix - Available Cases Not Showing

## Issue Identified
Cases created from the browser were not appearing in the Android app's "Налични" (Available) tab.

## Root Cause Analysis

### Backend Issue (caseController.ts)
The `getCasesWithFilters` function had flawed logic for handling `onlyUnassigned` filter:

**Old Logic (Lines 807-829):**
```typescript
if (createdByUserId) {
  if (onlyUnassigned === 'true') {
    // WRONG: Only showed unassigned cases created BY the provider
    conditions.push(`c.customer_id = $${paramIndex++} AND c.provider_id IS NULL`);
    conditions.push(`c.id NOT IN (SELECT case_id FROM marketplace_case_declines WHERE provider_id = $${paramIndex++})`);
    params.push(createdByUserId, createdByUserId);
  }
}
```

**Problem:** When `onlyUnassigned === 'true'` AND `createdByUserId` was provided, it filtered by `customer_id = createdByUserId`. This meant it only showed unassigned cases **created by that user**. Since service providers don't create cases (customers do), this returned no results.

### App Issue (CasesScreen.tsx)
The app was correctly sending:
- `onlyUnassigned = 'true'`
- `excludeDeclinedBy = user.id`

But NOT sending `createdByUserId` or `providerId`, which should have worked but the backend logic was still problematic.

## Solution Implemented

### Backend Fix (caseController.ts)

**New Logic (Lines 806-829):**
```typescript
// Handle onlyUnassigned filter (for available cases view)
if (onlyUnassigned === 'true') {
  // Show ALL unassigned cases (provider_id IS NULL)
  conditions.push(`c.provider_id IS NULL`);
  console.log('🔍 Backend - Filtering for unassigned cases (provider_id IS NULL)');
}

// Handle user-specific filtering
if (createdByUserId) {
  // Show cases where user is either customer or provider
  conditions.push(`(c.customer_id = $${paramIndex++} OR c.provider_id = $${paramIndex++})`);
  params.push(createdByUserId, createdByUserId);
} else {
  // Only apply individual filters if createdByUserId is not provided
  if (providerId) {
    conditions.push(`c.provider_id = $${paramIndex++}`);
    params.push(providerId);
  }

  if (customerId) {
    conditions.push(`c.customer_id = $${paramIndex++}`);
    params.push(customerId);
  }
}
```

**Key Changes:**
1. **Separated `onlyUnassigned` logic** - Now handled independently at the top
2. **Shows ALL unassigned cases** - No longer filters by `customer_id`
3. **Simplified user filtering** - Removed complex nested conditions
4. **Added logging** - Better debugging for future issues

### App Enhancement (CasesScreen.tsx)

Added comprehensive logging to help debug API issues:

```typescript
console.log('📋 CasesScreen - Fetching cases for viewMode:', viewMode);
console.log('📋 CasesScreen - User ID:', user.id);
console.log('📋 CasesScreen - Filter params:', filterParams);
console.log('📋 CasesScreen - API response:', response);
console.log('📋 CasesScreen - Cases found:', cases.length);
```

Added better error handling:
```typescript
if (response.success && response.data) {
  const cases = response.data.data?.cases || [];
  console.log('📋 CasesScreen - Cases found:', cases.length);
  setCases(cases);
} else {
  console.error('📋 CasesScreen - Failed to fetch cases:', response.error);
  Alert.alert('Грешка', response.error?.message || 'Не успяхме да заредим заявките');
  setCases([]);
}
```

## How It Works Now

### Available Cases View (Налични)
**Query Parameters:**
```typescript
{
  onlyUnassigned: 'true',
  excludeDeclinedBy: user.id,
  status: statusFilter || undefined,
  page: 1,
  limit: 50
}
```

**SQL Logic:**
```sql
WHERE c.provider_id IS NULL  -- All unassigned cases
  AND c.id NOT IN (           -- Exclude cases this provider declined
    SELECT case_id 
    FROM marketplace_case_declines 
    WHERE provider_id = $providerId
  )
```

**Result:** Shows ALL unassigned cases from ANY customer, excluding cases the current provider has declined.

### Assigned Cases View (Моите)
**Query Parameters:**
```typescript
{
  providerId: user.id,
  status: statusFilter || undefined,
  page: 1,
  limit: 50
}
```

**SQL Logic:**
```sql
WHERE c.provider_id = $providerId
```

**Result:** Shows only cases assigned to the current provider.

### Declined Cases View (Отказани)
Uses separate endpoint: `getDeclinedCases(providerId)`

**SQL Logic:**
```sql
SELECT c.*, cd.declined_at, cd.reason
FROM marketplace_service_cases c
INNER JOIN marketplace_case_declines cd ON c.id = cd.case_id
WHERE cd.provider_id = $providerId
```

**Result:** Shows cases the current provider has declined.

## Testing Results

✅ **Backend restarted** - Changes deployed to production
✅ **APK rebuilt** - New version with enhanced logging
✅ **APK uploaded** - Available at `/var/www/servicetextpro/downloads/ServiceTextPro.apk`

## Expected Behavior

1. **Create case from browser** → Case has `provider_id = NULL`
2. **Open app "Налични" tab** → Case appears in list
3. **Accept case** → Case moves to "Моите" tab
4. **Decline case** → Case moves to "Отказани" tab and disappears from "Налични"

## Deployment

- **Backend:** Restarted via PM2 on server
- **Frontend (App):** New APK uploaded to server
- **Download URL:** `https://maystorfix.com/downloads/ServiceTextPro.apk`

## Files Modified

1. `backend/src/controllers/caseController.ts` - Fixed `getCasesWithFilters` logic
2. `ServiceTextPro/src/screens/CasesScreen.tsx` - Added logging and error handling

## Date
October 24, 2025 - 9:15 PM UTC+3
