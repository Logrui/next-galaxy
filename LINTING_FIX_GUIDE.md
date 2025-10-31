# TypeScript/ESLint Error Fix Guide

## Quick Summary
The `001-refactor-prior-to` branch has **~60 linting errors** that need to be fixed before the dev server can run. These are mostly:
1. `any` type usages without proper types
2. Unused variables
3. `@ts-ignore` comments that should be `@ts-expect-error`
4. `let` variables that should be `const`

---

## Priority Fixes (Top Issues)

### 1. **useChatState.ts** - Most Critical
**File**: `app/galaxy/hooks/useChatState.ts`  
**Issues**: Lines 18, 28

Fix these `any` types:

**Before**:
```typescript
type ChatAction = 
    | { type: 'ADD_TO_CHAT_HISTORY'; payload: any[] }

interface ChatState {
    chatHistory: any[];
}
```

**After**:
```typescript
interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

type ChatAction = 
    | { type: 'ADD_TO_CHAT_HISTORY'; payload: ChatMessage[] }

interface ChatState {
    chatHistory: ChatMessage[];
}
```

---

### 2. **MarkdownMessage.tsx** - Quick Fix
**File**: `app/components/chat/MarkdownMessage.tsx`  
**Line 38**

Add proper type to `node` parameter:

**Before**:
```typescript
const renderNode = (node: any, inline?: boolean) => {
```

**After**:
```typescript
import type { ReactNode, CSSProperties } from 'react';

const renderNode = (node: { type: string; children: ReactNode[] }, inline?: boolean): ReactNode => {
```

---

### 3. **page.tsx** - Window Type Fix
**File**: `app/page.tsx`  
**Lines 56-57**

Declare window properties properly:

**Before**:
```typescript
if ((window as any).__exitStation) {
  (window as any).__exitStation();
}
```

**After**:
```typescript
declare global {
  interface Window {
    __exitStation?: () => void;
  }
}

// Then in component:
if (window.__exitStation) {
  window.__exitStation();
}
```

---

### 4. **Unused Variable Fixes** - Easy wins

**app/page.tsx Line 4**: Remove unused import
```typescript
// REMOVE:
import { createPortal } from 'react-dom';

// Also remove portalTarget usage
```

**app/components/galaxy/StationPanel.tsx Line 20**: Mark as intentionally unused
```typescript
export function StationPanel({ stationName, onClose: _onClose }: StationPanelProps) {
  // Use _onClose if needed, or remove parameter
}
```

---

### 5. **const vs let** - Multiple files

**app/galaxy/presets/dyingStar.ts Line 14**:
```typescript
// CHANGE:
let baseRadius = 200;

// TO:
const baseRadius = 200;
```

Same fix needed in:
- `galaxy.ts` Line 12
- `nebula.ts` Line 10

---

## Systematic Fix Approach

### Step 1: Define Proper Types (15 min)
Create `types/chat.ts`:
```typescript
export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface ChatState {
  chatHistory: ChatMessage[];
  inputText: string;
  isLoading: boolean;
  isStreaming: boolean;
  showWelcomeMessage: boolean;
  isWindowExpanded: boolean;
  dynamicPlaceholderIndex: number;
  showDynamicPlaceholderText: boolean;
}
```

### Step 2: Fix Window Types (10 min)
Create `types/window.ts`:
```typescript
declare global {
  interface Window {
    __exitStation?: () => void;
    __navigateToStation?: (station: string) => void;
  }
}

export {};
```

### Step 3: Fix Individual Files (30 min)
Go through each file with errors and:
- Replace `any` with proper types from step 1
- Remove unused variables
- Change `let` to `const` where possible
- Replace `@ts-ignore` with `@ts-expect-error`

### Step 4: Test (5 min)
```powershell
pnpm build --turbopack
pnpm dev
```

---

## Files That Need Fixing (Sorted by Severity)

**High Priority** (blocking dev):
- [ ] `app/galaxy/hooks/useChatState.ts` - 2 errors
- [ ] `app/components/chat/MarkdownMessage.tsx` - 1 error
- [ ] `app/page.tsx` - 2 errors + 2 unused

**Medium Priority** (quality):
- [ ] `app/utils/PerformanceConfig.ts` - 2 `@ts-ignore` fixes
- [ ] `app/utils/PerformanceMonitor.ts` - 2 `@ts-ignore` fixes
- [ ] `app/utils/AssetManager.ts` - 9 errors
- [ ] `app/galaxy/location_presets.ts` - 1 error

**Low Priority** (warnings/styling):
- [ ] `app/galaxy/presets/*.ts` - 3 `const` fixes
- [ ] Unused variable cleanup across multiple files

---

## Testing After Fixes

Once linting passes:

```powershell
# Build should succeed with no errors
pnpm build --turbopack

# Dev server should start
pnpm dev

# Should see 6 station buttons at bottom
# Chat station should work when clicked
```

---

## Quick Fix Script (Optional)

Would you like me to fix the top 5 issues automatically? The fixes are straightforward:
1. Create proper type interfaces
2. Replace `any` with proper types
3. Remove unused variables
4. Fix unused function parameters

Just let me know if you want me to proceed with automated fixes!
