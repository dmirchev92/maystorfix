# Assignment Type Badge Feature

## Overview
Added visual badges to distinguish between cases assigned specifically to you vs. open cases available for all providers.

## Visual Design

### 👤 Direct Assignment Badge
**Appearance:**
- Light blue background (#E3F2FD)
- Blue border (#2196F3)
- Icon: 👤
- Text: "Директна заявка"

**When shown:**
- Case has `assignment_type = 'specific'`
- Case `provider_id` matches current user ID
- Indicates the customer specifically requested YOU

### 🌐 Open Assignment Badge
**Appearance:**
- Light purple background (#F3E5F5)
- Purple border (#9C27B0)
- Icon: 🌐
- Text: "Отворена заявка"

**When shown:**
- Case has `assignment_type = 'open'`
- Case `provider_id` is null
- Only shown in "Налични" (Available) tab
- Indicates case is open for any provider to accept

## Implementation Details

### New Function: `getAssignmentBadge()`
```typescript
const getAssignmentBadge = (caseItem: Case) => {
  // Check if case is assigned specifically to current user
  const isDirectlyAssigned = caseItem.assignment_type === 'specific' && caseItem.provider_id === user?.id;
  const isOpenCase = caseItem.assignment_type === 'open' || !caseItem.provider_id;

  if (isDirectlyAssigned) {
    return (
      <View style={[styles.assignmentBadge, styles.directAssignmentBadge]}>
        <Text style={styles.assignmentBadgeText}>👤 Директна заявка</Text>
      </View>
    );
  } else if (isOpenCase && viewMode === 'available') {
    return (
      <View style={[styles.assignmentBadge, styles.openAssignmentBadge]}>
        <Text style={styles.assignmentBadgeText}>🌐 Отворена заявка</Text>
      </View>
    );
  }
  return null;
};
```

### UI Placement
The badge appears:
- Below the case header (category + status)
- Above the case description
- Only in the "Налични" (Available) cases view

### Styles Added
```typescript
assignmentBadge: {
  paddingHorizontal: theme.spacing.sm,
  paddingVertical: theme.spacing.xs,
  borderRadius: theme.borderRadius.sm,
  alignSelf: 'flex-start',
  marginTop: theme.spacing.xs,
  marginBottom: theme.spacing.xs,
},
directAssignmentBadge: {
  backgroundColor: '#E3F2FD',
  borderWidth: 1,
  borderColor: '#2196F3',
},
openAssignmentBadge: {
  backgroundColor: '#F3E5F5',
  borderWidth: 1,
  borderColor: '#9C27B0',
},
assignmentBadgeText: {
  fontSize: theme.fontSize.xs,
  fontWeight: theme.fontWeight.semibold,
  color: theme.colors.text.primary,
}
```

## User Experience

### Before
- No visual indication of assignment type
- Users couldn't tell if case was specifically for them
- Confusion between direct requests and open cases
- Status filters shown in all tabs (cluttered UI)

### After
- Clear visual distinction with colored badges in "Налични" tab
- Direct assignments stand out with blue badge
- Open cases marked with purple badge
- Status filters ONLY shown in "Моите" tab (cleaner UI)
- Easier to prioritize which cases to accept

## UI Behavior by Tab

### "Налични" (Available) Tab
✅ Shows assignment badges (Direct/Open)
❌ NO status filters (all cases are pending anyway)

### "Моите" (My Cases) Tab
❌ NO assignment badges (already assigned to you)
✅ Shows status filters (Всички, Чакащи, В процес, Завършени)

### "Отказани" (Declined) Tab
❌ NO assignment badges
❌ NO status filters

## Example Case Card Layout

```
┌─────────────────────────────────────┐
│ Електричество      🟡 Чакаща     ▶ │
│ 👤 Директна заявка                  │
│ Нужен е електротехник за...         │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Водопровод         🟡 Чакаща     ▶ │
│ 🌐 Отворена заявка                  │
│ Течаща тръба в банята...            │
└─────────────────────────────────────┘
```

## Data Requirements

The feature relies on case data having:
- `assignment_type`: 'specific' | 'open'
- `provider_id`: UUID or null
- Current user ID for comparison

## Testing Checklist

- [ ] Direct assignment badge shows for cases with `assignment_type='specific'` and matching `provider_id`
- [ ] Open assignment badge shows for cases with `assignment_type='open'` or null `provider_id`
- [ ] Badges only appear in "Налични" (Available) tab
- [ ] No badge shown in "Моите" (My Cases) tab
- [ ] No badge shown in "Отказани" (Declined) tab
- [ ] Badge colors and borders render correctly
- [ ] Badge text is readable and properly sized

## Files Modified

- `D:\newtry1\ServiceTextPro\src\screens\CasesScreen.tsx`
  - Added `getAssignmentBadge()` function
  - Updated case card UI to include badge
  - Added badge styles

## Next Steps

1. **Rebuild APK** with this feature
2. **Upload to server** at `/var/www/servicetextpro/downloads/ServiceTextPro.apk`
3. **Test on device:**
   - Create direct assignment case (from chat with specific provider)
   - Create open assignment case (general queue)
   - Verify badges appear correctly
   - Verify colors and styling

## Benefits

✅ **Better UX** - Users immediately see which cases are specifically for them
✅ **Prioritization** - Easier to prioritize direct requests from customers
✅ **Clarity** - No confusion about case assignment type
✅ **Visual Hierarchy** - Color coding helps scan cases quickly
