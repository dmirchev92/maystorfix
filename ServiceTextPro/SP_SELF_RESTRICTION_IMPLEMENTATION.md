# Service Provider Self-Restriction Implementation

## Overview
Implemented validation to prevent Service Providers from creating cases for themselves and leaving reviews/ratings for themselves.

## Changes Made

### 🔒 Backend Validation

#### 1. Case Creation Controller (`backend/src/controllers/caseController.ts`)
**Added validation to prevent SPs from creating cases for themselves:**

```typescript
// Prevent Service Providers from creating cases for themselves
if (customerId && providerId && customerId === providerId) {
  logger.warn('⚠️ Service Provider attempted to create case for themselves:', {
    userId: customerId,
    providerId
  });
  res.status(403).json({
    success: false,
    error: {
      code: 'FORBIDDEN',
      message: 'Service Providers cannot create cases for themselves'
    }
  });
  return;
}
```

**Location:** Line 57-71 in `createCase` function

**Behavior:**
- Checks if `customerId === providerId`
- Returns HTTP 403 Forbidden error
- Logs warning for security monitoring
- Prevents case creation in database

---

#### 2. Review Creation Controller (`backend/src/controllers/reviewController.ts`)
**Added validation to prevent SPs from reviewing themselves:**

```typescript
// Prevent Service Providers from reviewing themselves
if (userId === providerId) {
  logger.warn('⚠️ Service Provider attempted to review themselves:', {
    userId,
    providerId
  });
  res.status(403).json({
    success: false,
    error: {
      code: 'FORBIDDEN',
      message: 'Service Providers cannot leave reviews for themselves'
    }
  });
  return;
}
```

**Location:** Line 60-74 in `createReview` function

**Behavior:**
- Checks if authenticated `userId === providerId`
- Returns HTTP 403 Forbidden error
- Logs warning for security monitoring
- Prevents review creation in database

---

### 🎨 Frontend Validation

#### 3. Chat Modal (`Marketplace/src/components/ChatModal.tsx`)
**Added validation before case creation:**

```typescript
// Prevent Service Providers from creating cases for themselves
if (caseData.assignmentType === 'specific' && user.id === provider.id) {
  alert('❌ Грешка: Не можете да създадете заявка за себе си като специалист.')
  return
}
```

**Location:** Line 354-358 in `handleCaseCreation` function

**Behavior:**
- Checks if user is creating a case assigned to themselves
- Shows user-friendly error message in Bulgarian
- Prevents API call from being made
- Only applies to specific assignments (not open cases)

---

#### 4. Survey Modal (`Marketplace/src/components/SurveyModal.tsx`)
**Added validation before review submission:**

```typescript
// Prevent Service Providers from reviewing themselves
if (user?.id === providerId) {
  setError('❌ Грешка: Не можете да оставите оценка за себе си като специалист.')
  return
}
```

**Location:** Line 168-172 in `handleSubmit` function

**Behavior:**
- Checks if authenticated user is the provider being reviewed
- Shows error message in the modal
- Prevents review submission
- Error message displayed in Bulgarian

---

#### 5. Search Results Page (`Marketplace/src/app/search/page.tsx`)
**Hidden action buttons when viewing own profile in search results:**

```typescript
{/* Hide Заявка and Чат buttons if viewing own profile */}
{user?.id !== provider.id && (
  <>
    <button
      onClick={() => handleCreateCase(provider)}
      className="bg-purple-600/80 text-white py-2 px-4 rounded-md hover:bg-purple-600 transition-colors text-sm font-medium"
    >
      Заявка
    </button>
    <button
      onClick={() => handleStartChat(provider)}
      className="bg-indigo-600/80 text-white py-2 px-4 rounded-md hover:bg-indigo-600 transition-colors text-sm font-medium"
    >
      Чат
    </button>
  </>
)}
```

**Location:** Line 611-627

**Behavior:**
- Hides "Заявка" (Create Case) button when SP sees their own card
- Hides "Чат" (Chat) button when SP sees their own card
- Only "Виж повече" (View More) button remains visible
- Prevents SPs from initiating cases/chats with themselves

---

#### 6. Provider Profile Page (`Marketplace/src/app/provider/[id]/page.tsx`)
**Hidden contact button when viewing own profile:**

```typescript
{/* Only show contact button if user is not viewing their own profile */}
{user?.id !== provider.id && (
  <div className="space-y-3">
    <button
      onClick={() => setShowContactForm(true)}
      className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 px-4 rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-300 font-medium"
    >
      ✉️ Изпрати съобщение
    </button>
  </div>
)}

{/* Show message when viewing own profile */}
{user?.id === provider.id && (
  <div className="bg-blue-500/20 border border-blue-400/30 rounded-lg p-4 text-center">
    <p className="text-blue-200 text-sm">
      👤 Това е вашият профил
    </p>
  </div>
)}
```

**Location:** Line 551-570

**Behavior:**
- Hides "✉️ Изпрати съобщение" button when SP views their own profile
- Shows friendly message "👤 Това е вашият профил" instead
- Button visible for all other users viewing the profile
- Prevents SPs from initiating contact/cases with themselves

---

## Security Features

### ✅ **Multi-Layer Protection:**
1. **Frontend Validation** - Immediate user feedback, prevents unnecessary API calls
2. **Backend Validation** - Enforces business rules at API level
3. **Logging** - Security monitoring for attempted violations

### ✅ **Error Handling:**
- **Frontend:** User-friendly messages in Bulgarian
- **Backend:** Proper HTTP status codes (403 Forbidden)
- **Logging:** Warning logs for security auditing

### ✅ **Validation Points:**
- **UI Level:** Contact button hidden on own profile
- **Frontend:** Case creation validation in chat modal
- **Frontend:** Review submission validation in survey modal
- **Backend:** Case creation validation at API endpoint
- **Backend:** Review creation validation at API endpoint

---

## Testing Scenarios

### ✅ **Test Case 1: SP Viewing Own Profile**
1. Login as Service Provider
2. Navigate to your own profile page
3. **Expected:** 
   - "✉️ Изпрати съобщение" button is hidden
   - "👤 Това е вашият профил" message displayed instead
   - Cannot initiate contact with yourself

### ✅ **Test Case 2: SP Creating Case for Themselves**
1. Login as Service Provider
2. Open chat with yourself (if possible) or try to create case with your ID
3. **Expected:** Error message displayed, case not created

### ✅ **Test Case 3: SP Reviewing Themselves**
1. Login as Service Provider
2. Complete a case where you are the provider
3. Try to submit survey/review
4. **Expected:** Error message displayed, review not created

### ✅ **Test Case 4: Normal Customer Flow**
1. Login as Customer
2. Create case for Service Provider
3. Complete case and submit review
4. **Expected:** Works normally, no restrictions

### ✅ **Test Case 5: SP Viewing Other Profiles**
1. Login as Service Provider
2. Navigate to another SP's profile
3. **Expected:**
   - "✉️ Изпрати съобщение" button is visible
   - Can initiate contact normally
   - All features work as expected

### ✅ **Test Case 6: Direct API Calls**
1. Attempt to POST to `/api/v1/cases` with matching customerId and providerId
2. **Expected:** HTTP 403 Forbidden response
3. Attempt to POST to `/api/v1/reviews` with matching userId and providerId
4. **Expected:** HTTP 403 Forbidden response

---

## Error Messages

### Frontend (Bulgarian):
- **Own Profile View:** "👤 Това е вашият профил"
- **Case Creation:** "❌ Грешка: Не можете да създадете заявка за себе си като специалист."
- **Review Submission:** "❌ Грешка: Не можете да оставите оценка за себе си като специалист."

### Backend (English):
- **Case Creation:** "Service Providers cannot create cases for themselves"
- **Review Creation:** "Service Providers cannot leave reviews for themselves"

---

## Implementation Status

| Feature | Backend | Frontend | Status |
|---------|---------|----------|--------|
| Hide Contact Button on Own Profile | N/A | ✅ | Complete |
| Case Creation Restriction | ✅ | ✅ | Complete |
| Review Creation Restriction | ✅ | ✅ | Complete |
| Error Handling | ✅ | ✅ | Complete |
| Security Logging | ✅ | N/A | Complete |

---

## Files Modified

### Backend:
1. `backend/src/controllers/caseController.ts` - Added case creation validation
2. `backend/src/controllers/reviewController.ts` - Added review creation validation

### Frontend:
1. `Marketplace/src/app/search/page.tsx` - Hidden action buttons for own profile in search
2. `Marketplace/src/app/provider/[id]/page.tsx` - Hidden contact button for own profile
3. `Marketplace/src/components/ChatModal.tsx` - Added case creation validation
4. `Marketplace/src/components/SurveyModal.tsx` - Added review submission validation

---

## Notes

- All validations use strict equality (`===`) to compare user IDs
- Backend validation is the primary security layer
- Frontend validation provides better UX by preventing unnecessary API calls
- All error messages are logged for security monitoring
- No database changes required - purely application logic

---

## Future Enhancements

Potential improvements:
1. Add rate limiting for repeated violation attempts
2. Add admin dashboard to view violation logs
3. Add automated alerts for suspicious behavior patterns
4. Consider adding CAPTCHA for repeated violations
