# 🧪 Comprehensive CaseController Test Plan

**Based on Actual Code Analysis**  
**Date:** October 19, 2025, 1:05 AM

---

## 📋 All Functions Found in caseController.ts

### Core Case Management (8 functions):
1. ✅ `createCase` - Create new service case
2. ✅ `getCase` - Get single case by ID
3. ✅ `getProviderCases` - Get cases for specific provider
4. ✅ `getCasesWithFilters` - Get cases with filtering & pagination
5. ✅ `acceptCase` - Provider accepts case
6. ✅ `declineCase` - Provider declines case
7. ✅ `undeclineCase` - Remove from declined list
8. ✅ `completeCase` - Mark case as completed

### Case Discovery (3 functions):
9. ✅ `getAvailableCases` - Get open cases (excluding declined)
10. ✅ `getDeclinedCases` - Get provider's declined cases
11. ✅ `getSmartMatches` - Get smart-matched providers for case

### Advanced Features (2 functions):
12. ✅ `autoAssignCase` - Auto-assign to best provider
13. ✅ `updateCaseStatus` - Update case status

### Statistics (2 functions):
14. ✅ `getCaseStats` - Get case statistics
15. ✅ `getIncomeStats` - Get income statistics

### Income Tracking (4 functions):
16. ✅ `getIncomeTransactionsByMethod` - Filter by payment method
17. ✅ `getIncomeTransactionsByMonth` - Filter by month
18. ✅ `updateIncomeTransaction` - Update income record
19. ✅ `getIncomeYears` - Get years with income data

**Total: 19 functions to test!**

---

## 🎯 Comprehensive Test Structure

### Phase 1: Case Discovery & Creation (Priority 1)

#### 1. getCasesWithFilters (Most Complex!)
```typescript
describe('getCasesWithFilters', () => {
  // Basic filtering
  it('should get all cases without filters')
  it('should filter by status (pending, accepted, wip, completed)')
  it('should filter by category')
  it('should filter by providerId')
  it('should filter by customerId')
  it('should filter by createdByUserId')
  it('should filter onlyUnassigned cases')
  
  // Pagination
  it('should paginate results correctly')
  it('should handle page 1')
  it('should handle page 2 with offset')
  it('should respect limit parameter')
  
  // Sorting
  it('should sort by status priority when no status filter')
  it('should sort by created_at DESC with status filter')
  
  // Edge cases
  it('should return empty array when no matches')
  it('should handle invalid parameters gracefully')
  
  // Performance
  it('should use proper SQL JOINs (no N+1)')
});
```

#### 2. getAvailableCases
```typescript
describe('getAvailableCases', () => {
  it('should get open cases for provider')
  it('should exclude cases provider declined')
  it('should filter by category if provided')
  it('should paginate results')
  it('should return empty array if no available cases')
  it('should require providerId')
});
```

#### 3. getDeclinedCases
```typescript
describe('getDeclinedCases', () => {
  it('should get all declined cases for provider')
  it('should include decline reason')
  it('should include decline timestamp')
  it('should return empty array if no declined cases')
  it('should require providerId')
});
```

#### 4. getSmartMatches
```typescript
describe('getSmartMatches', () => {
  it('should find matching providers for case')
  it('should rank by distance')
  it('should rank by rating')
  it('should rank by availability')
  it('should respect limit parameter')
  it('should return empty array if no matches')
  it('should require caseId')
  it('should call SmartMatchingService')
});
```

#### 5. createCase
```typescript
describe('createCase', () => {
  // Validation
  it('should create case with valid data')
  it('should require serviceType, description, phone, city')
  it('should validate required fields')
  it('should set default priority to "normal"')
  it('should set default preferredTime to "morning"')
  it('should set default category from serviceType')
  
  // Assignment logic
  it('should create specific assignment (assignmentType: specific)')
  it('should create open assignment (assignmentType: open)')
  it('should set providerId for specific assignment')
  it('should set providerId to null for open assignment')
  it('should set is_open_case flag correctly')
  
  // Screenshots
  it('should handle screenshots array')
  it('should skip invalid screenshots')
  it('should insert screenshots into case_screenshots table')
  
  // Notifications
  it('should send notification for specific assignment')
  it('should not send notification for open assignment')
  it('should handle notification errors gracefully')
  
  // Security
  it('should prevent SP from creating case for themselves')
  it('should set customerId correctly')
  
  // Response
  it('should return 201 with caseId')
  it('should return appropriate message for assignment type')
});
```

---

### Phase 2: Case Assignment (Priority 2)

#### 6. acceptCase
```typescript
describe('acceptCase', () => {
  // Basic functionality
  it('should accept pending case')
  it('should update status to "accepted"')
  it('should set providerId and providerName')
  it('should update updated_at timestamp')
  
  // Validation
  it('should require caseId and providerId')
  it('should only accept cases with status "pending"')
  
  // Notifications
  it('should send notification to customer')
  it('should handle missing customer_id gracefully')
  
  // Edge cases
  it('should not accept already accepted case')
  it('should not accept completed case')
  it('should handle database errors')
});
```

#### 7. declineCase
```typescript
describe('declineCase', () => {
  // Basic functionality
  it('should decline case for provider')
  it('should insert into case_declines table')
  it('should store decline reason')
  it('should store decline timestamp')
  
  // Validation
  it('should require caseId and providerId')
  it('should allow optional reason')
  
  // Business logic
  it('should allow multiple providers to decline same case')
  it('should not affect case status')
  it('should hide case from provider\'s available list')
  
  // Edge cases
  it('should handle duplicate declines gracefully')
  it('should handle database errors')
});
```

#### 8. undeclineCase
```typescript
describe('undeclineCase', () => {
  it('should remove case from declined list')
  it('should delete from case_declines table')
  it('should make case visible again')
  it('should require caseId and providerId')
  it('should handle non-existent decline gracefully')
});
```

#### 9. autoAssignCase
```typescript
describe('autoAssignCase', () => {
  it('should auto-assign to best matched provider')
  it('should use SmartMatchingService')
  it('should update case with providerId')
  it('should send notification to assigned provider')
  it('should handle no available providers')
  it('should require caseId')
  it('should only auto-assign pending cases')
});
```

---

### Phase 3: Case Execution (Priority 3)

#### 10. updateCaseStatus
```typescript
describe('updateCaseStatus', () => {
  // Valid transitions
  it('should update status to wip')
  it('should update status to completed')
  it('should update status to closed')
  
  // Validation
  it('should validate status values')
  it('should require caseId and status')
  it('should allow optional message')
  
  // Completion logic
  it('should set completed_at when status is completed')
  it('should send completion notifications')
  it('should call notificationService.notifyCaseCompleted')
  
  // Edge cases
  it('should handle invalid status values')
  it('should handle database errors')
});
```

#### 11. completeCase
```typescript
describe('completeCase', () => {
  // Basic functionality
  it('should complete case with valid data')
  it('should update status to "completed"')
  it('should set completed_at timestamp')
  it('should store completion_notes')
  
  // Income tracking
  it('should record income if provided')
  it('should insert into income_tracking table')
  it('should store payment method')
  it('should store income amount')
  
  // Validation
  it('should require caseId')
  it('should only complete cases with status wip or accepted')
  
  // Notifications
  it('should send completion notification to customer')
  it('should trigger survey notification')
  
  // Edge cases
  it('should handle missing income gracefully')
  it('should handle notification errors')
  it('should not complete already completed case')
});
```

---

### Phase 4: Case Retrieval (Priority 4)

#### 12. getCase
```typescript
describe('getCase', () => {
  it('should get case by ID')
  it('should return case with all fields')
  it('should return 404 if case not found')
  it('should require caseId')
  it('should handle database errors')
});
```

#### 13. getProviderCases
```typescript
describe('getProviderCases', () => {
  it('should get cases assigned to provider')
  it('should include open cases')
  it('should order by created_at DESC')
  it('should require providerId')
  it('should return empty array if no cases')
  it('should handle database errors')
});
```

#### 14. getCaseStats
```typescript
describe('getCaseStats', () => {
  // Provider stats
  it('should get stats for provider')
  it('should count by status')
  it('should calculate total income')
  it('should calculate average income')
  
  // Customer stats
  it('should get stats for customer')
  it('should count customer cases')
  
  // Edge cases
  it('should return zero stats if no cases')
  it('should handle missing providerId/customerId')
});
```

---

### Phase 5: Income Tracking (Priority 5)

#### 15. getIncomeStats
```typescript
describe('getIncomeStats', () => {
  // Basic stats
  it('should get income stats for provider')
  it('should calculate total income')
  it('should calculate average income')
  it('should count completed cases')
  
  // Date filtering
  it('should filter by date range')
  it('should filter by period (month, year)')
  
  // Breakdown
  it('should break down by payment method')
  it('should break down by month')
  
  // Edge cases
  it('should return zero stats if no income')
  it('should require providerId')
});
```

#### 16. getIncomeTransactionsByMethod
```typescript
describe('getIncomeTransactionsByMethod', () => {
  it('should get transactions by payment method')
  it('should filter by cash, card, bank_transfer')
  it('should include case details')
  it('should order by date DESC')
  it('should require providerId and paymentMethod')
});
```

#### 17. getIncomeTransactionsByMonth
```typescript
describe('getIncomeTransactionsByMonth', () => {
  it('should get transactions for specific month')
  it('should filter by YYYY-MM format')
  it('should include case details')
  it('should calculate month total')
  it('should require providerId and month')
});
```

#### 18. updateIncomeTransaction
```typescript
describe('updateIncomeTransaction', () => {
  it('should update income transaction')
  it('should update amount')
  it('should update payment method')
  it('should update notes')
  it('should require incomeId')
  it('should handle non-existent transaction')
});
```

#### 19. getIncomeYears
```typescript
describe('getIncomeYears', () => {
  it('should get years with income data')
  it('should return distinct years')
  it('should order by year DESC')
  it('should require providerId')
  it('should return empty array if no income')
});
```

---

## 📊 Test Priority Matrix

### Must Have (Phase 1 & 2): ~50 tests
- getCasesWithFilters (15 tests) - Most complex
- createCase (20 tests) - Core functionality
- acceptCase (10 tests) - Critical workflow
- declineCase (5 tests) - Important feature

### Should Have (Phase 3): ~20 tests
- completeCase (10 tests) - End of workflow
- updateCaseStatus (10 tests) - Status management

### Nice to Have (Phase 4 & 5): ~30 tests
- All retrieval functions (15 tests)
- Income tracking (15 tests)

**Total: ~100 tests for complete coverage!**

---

## 🎯 Recommended Implementation Order

### Week 1: Core Functionality (50 tests)
1. ✅ createCase (20 tests) - 2 hours
2. ✅ getCasesWithFilters (15 tests) - 2 hours
3. ✅ acceptCase (10 tests) - 1 hour
4. ✅ declineCase (5 tests) - 30 min

### Week 2: Execution & Retrieval (30 tests)
5. ✅ completeCase (10 tests) - 1 hour
6. ✅ updateCaseStatus (10 tests) - 1 hour
7. ✅ getCase, getProviderCases, getCaseStats (10 tests) - 1 hour

### Week 3: Advanced Features (20 tests)
8. ✅ Income tracking functions (15 tests) - 2 hours
9. ✅ Smart matching & auto-assign (5 tests) - 1 hour

---

## 🚀 Quick Start: Top 5 Most Important Tests

### 1. createCase - Basic Creation
```typescript
it('should create case with valid data', async () => {
  // Test the most common use case
});
```

### 2. getCasesWithFilters - Basic Filtering
```typescript
it('should filter by status', async () => {
  // Test core filtering logic
});
```

### 3. acceptCase - Happy Path
```typescript
it('should accept pending case', async () => {
  // Test successful acceptance
});
```

### 4. completeCase - With Income
```typescript
it('should complete case and record income', async () => {
  // Test complete workflow
});
```

### 5. getCasesWithFilters - Smart Sorting
```typescript
it('should sort by status priority', async () => {
  // Test your custom sorting logic
});
```

---

## 💡 Special Test Considerations

### 1. **Screenshot Handling**
- Test with valid URLs
- Test with invalid URLs
- Test with empty array
- Test with null

### 2. **Assignment Logic**
- Test specific vs open assignment
- Test providerId setting
- Test is_open_case flag

### 3. **Notification Integration**
- Mock NotificationService
- Test notification calls
- Test error handling

### 4. **Income Tracking**
- Test with income data
- Test without income data
- Test different payment methods

### 5. **Smart Matching**
- Mock SmartMatchingService
- Test ranking logic
- Test empty results

---

## 🎯 What to Test First?

**My Recommendation:**
Start with **createCase** and **getCasesWithFilters** because:
1. ✅ Most complex logic
2. ✅ Core functionality
3. ✅ Recently worked on (fresh in mind)
4. ✅ High impact on app

**Want me to create the actual test file starting with these?** 🧪
