# Dashboard Debugging Guide

## Issue
Dashboard shows no data in the Android app for user `mirchev92@yahoo.com`, but data is visible in the marketplace.

## Debug Steps Added

### Enhanced Logging
Added comprehensive console logging to track:

1. **User Loading:**
   - User ID being used
   - Response from getCurrentUser API

2. **Available Years Fetch:**
   - Request parameters (user ID)
   - API response
   - Years array returned
   - Selected year logic

3. **Income Stats Fetch:**
   - Request parameters (user ID, date range)
   - Full API response
   - Data structure received
   - Success/error status

## What to Check

### 1. Check Console Logs in React Native Debugger

Open the app and navigate to Dashboard tab. Look for these logs:

```
📅 Dashboard - Fetching available years for user: {userId}
📅 Dashboard - Available years response: {...}
📅 Dashboard - Available years: [2024, 2023]
📅 Dashboard - Setting selected year to current: 2024

📊 Dashboard - Fetching income stats: {
  userId: "...",
  startDate: "2024-01-01",
  endDate: "2024-12-31"
}
📊 Dashboard - Income stats response: {...}
📊 Dashboard - Setting income stats: {...}
```

### 2. Possible Issues

#### Issue A: Wrong User ID
**Symptom:** User ID in logs doesn't match expected ID
**Check:** Compare user ID in app logs vs marketplace
**Fix:** Verify getCurrentUser API returns correct user data

#### Issue B: API Endpoint Mismatch
**Symptom:** 404 errors or wrong endpoint being called
**Check:** API endpoint format in logs
**Expected:** 
- `/api/v1/cases/income/years/{providerId}`
- `/api/v1/cases/income/stats/{providerId}?startDate=...&endDate=...`

#### Issue C: Response Structure Mismatch
**Symptom:** Response received but data not displayed
**Check:** Response structure in logs
**Expected:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalIncome": 150.00,
      "incomeCount": 5,
      "averageIncome": 30.00
    },
    "monthlyIncome": [...],
    "paymentMethods": [...]
  }
}
```

#### Issue D: Empty Data
**Symptom:** API returns success but empty arrays
**Possible causes:**
- No income data for selected year
- Wrong provider ID being used
- Date range issue

### 3. Compare with Marketplace

Check marketplace API calls in browser DevTools:

1. Open https://maystorfix.com/dashboard
2. Open DevTools → Network tab
3. Look for API calls to:
   - `/api/v1/cases/income/years/...`
   - `/api/v1/cases/income/stats/...`
4. Compare:
   - User ID used
   - Response data structure
   - Date parameters

### 4. Backend Verification

SSH to server and check backend logs:

```bash
ssh root@46.224.11.139
pm2 logs servicetextpro-backend --lines 100
```

Look for:
- Income stats API requests
- User ID in requests
- SQL queries being executed
- Any errors

### 5. Database Check

Verify income data exists in database:

```bash
ssh root@46.224.11.139
sudo -u postgres psql servicetext_pro
```

```sql
-- Check if income records exist for user
SELECT 
  ci.id,
  ci.case_id,
  ci.provider_id,
  ci.amount,
  ci.payment_method,
  ci.created_at
FROM marketplace_case_income ci
JOIN users u ON ci.provider_id = u.id
WHERE u.email = 'mirchev92@yahoo.com'
ORDER BY ci.created_at DESC
LIMIT 10;

-- Check available years
SELECT DISTINCT 
  EXTRACT(YEAR FROM created_at) as year
FROM marketplace_case_income ci
JOIN users u ON ci.provider_id = u.id
WHERE u.email = 'mirchev92@yahoo.com'
ORDER BY year DESC;
```

## Quick Fix Attempts

### Fix 1: Force Refresh
Pull down on dashboard to trigger refresh

### Fix 2: Restart App
Close and reopen the app completely

### Fix 3: Clear App Data
Settings → Apps → ServiceTextPro → Clear Data
(Will need to login again)

### Fix 4: Check API Base URL
Verify ApiService is using correct base URL:
```typescript
const API_BASE_URL = 'https://maystorfix.com/api/v1';
```

## Testing with Debug Build

To get more detailed logs, you can:

1. Run in development mode:
```bash
cd D:\newtry1\ServiceTextPro
npx react-native run-android
```

2. Open React Native Debugger
3. Navigate to Dashboard
4. Check all console logs

## Expected vs Actual

### Expected Behavior:
1. User opens Dashboard tab
2. App fetches available years → Gets [2024, 2023, ...]
3. App selects current year (2024)
4. App fetches income stats for 2024
5. Dashboard displays:
   - Summary cards with totals
   - Monthly breakdown
   - Payment method breakdown

### If Not Working:
- Check which step fails
- Look at error messages
- Compare API responses with marketplace

## Files with Debug Logging

1. **D:\newtry1\ServiceTextPro\src\screens\DashboardScreen.tsx**
   - fetchAvailableYears() - Lines 81-110
   - fetchIncomeStats() - Lines 112-126

2. **D:\newtry1\ServiceTextPro\src\services\ApiService.ts**
   - getIncomeStats() - Line 432
   - getIncomeYears() - Line 441

## Next Steps

1. **Rebuild APK** with enhanced logging
2. **Install on device**
3. **Open Dashboard tab**
4. **Check console logs** (use React Native Debugger or `adb logcat`)
5. **Report findings:**
   - What logs appear?
   - Any error messages?
   - What's the user ID being used?
   - What's the API response?

This will help identify exactly where the issue is!
