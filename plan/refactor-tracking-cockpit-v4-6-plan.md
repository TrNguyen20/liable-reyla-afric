# Tracking Cockpit UX Polish & Modular Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor `/tracking` and its floating modals into maintainable modules while fixing Rule 10 status/QC inconsistencies, tightening toolbar/filter UX, and adding desktop keyboard navigation—on top of the existing `sync-outbox` / `gsheets-fast-ingest` baseline.

**Architecture:** Behavior-preserving extraction first (`tracking.tsx` 4,517 lines → focused specs, filter popovers, toolbar, and hooks), followed by Rule 10 status alignment, keyboard navigation, and thin-slice modularization of the 3 large modals (`lot-detail-modal.tsx`, `batch-operations-modal.tsx`, `attachment-field.tsx`). Every task keeps Graphite Wireframe UI v2.8.x, 36-column schema, pagination (`30`/`50`/`100`), Bento Grid 4-zone modal layout, and Back-by-Back Nested Modal Stack intact.

**Tech Stack:** TanStack Start, TanStack Router, React 19, TypeScript 5.8, Tailwind CSS v4, Vitest, Testing Library, IndexedDB, Google Sheets/Apps Script (`sync-outbox`).

**Spec:** Agreed via `/grilling` session (Rounds 1–3, `YES All`), grounded in [`DESIGN-SYSTEM.md`](../DESIGN-SYSTEM.md) (v2.8.7) and [`AGENTS.md`](../AGENTS.md).

## Global Constraints

- **Design System (Graphite Wireframe UI v2.8.x):** Static elements use `rounded-xs` (2px) or `rounded-sm` (max 4px); floating modals use `rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-card shadow-2xl`; quantitative/ID/date/status fields use `font-mono tabular-nums`; do not modify root palette tokens or Circular Reveal (700ms).
- **36-Column Schema & 7 Immutable Master Columns:** Keep `ma_hang`, `ngay_tao`, `quoc_gia`, `phong_sx`, `doi_tuong_hang`, `id_ma_hang`, `cty_qt` strictly read-only; preserve Epoch timestamp sorting (`ngay_tao` desc default).
- **Rule 10 Status Alignment:** *Tiến độ NCC* (`ncc_tatus`) = `WAIT` | `HEAT` | `TRANSIT` | `DONE`; *NCC Nghiệm thu QC* (`ncc_ket_qua_qc`) = `PASS` | `FAIL` | Chưa nghiệm thu (no `PENDING`).
- **Desktop & Tablet Responsive:** Optimize for `1280×720`, `1440×900`, `1920×1080` with sticky left identifier columns and Zero-Gap Full-Height pagination (`flex-1 min-h-0 overflow-auto relative` + `shrink-0` pagination bar) holding cleanly at `1024×768` tablet landscape.
- **Preserved Modal Invariants:** Keep Bento Grid 4-zone layout (`lot-detail-modal.tsx`), Back-by-Back Nested Modal Stack (`Esc` closes topmost layer only), Read-Only Guard, and Heat Cycle prefill (`form.ncc_giando || item.ncc_giando`).
- **i18n Parity (`vi`/`en`/`ja`):** Every new/changed key in `src/i18n/locales/vi/` must match `en/` and `ja/` 100% (`node scripts/verify_parity.cjs` → 0 diffs, 0 empty strings). Never construct dynamic prefix keys inside `t('prefix.' + key)` (`TC-I18N-T4-05`).
- **Git & Lovable Safety:** Never run `git push -f`, `rebase`, or `squash` on published commits; follow `qt-mes-git-release` 5-stage pipeline when releasing.
- **Quality Gates:** Every phase must pass `npm test`, `node scripts/verify_parity.cjs`, and `npm run build`.

## Review Focus

1. **Keyboard shortcuts firing inside text inputs / selects / open modals:** Pressing `E`, `Space`, `Enter`, or `↑`/`↓` while typing in search, inline edit, date cell, or when a modal/popover is open must be ignored so user input and Back-by-Back `Esc` stack are never hijacked.
2. **Legacy records with empty or `'PENDING'` QC verdict:** Existing Google Sheet rows whose `ncc_ket_qua_qc` is `""`, `null`, `undefined`, or legacy `"PENDING"` must group cleanly under the *Chưa nghiệm thu* bucket in counts and filters rather than disappearing.
3. **Inline vendor status selector showing/saving `'TRANSIT'`:** Filtering, counting, badge rendering, and inline editing for `ncc_tatus` must handle all 4 states (`WAIT`, `HEAT`, `TRANSIT`, `DONE`) identically across `tracking.tsx` and `lot-detail-modal.tsx`.
4. **Pagination + selection bounds when filters change:** Moving active keyboard row index or `Space` selection after applying a filter or changing page size must clamp safely to `[0, pageRows.length - 1]` and never reference an out-of-range row.
5. **Uncommitted `sync-outbox` baseline isolation:** Stage 0 tests and commits must only touch sync-related files (`src/lib/sync-outbox.ts`, `docs/apps-script/`, `src/test/fast-ingest-read.test.ts`, `src/test/sync-outbox.test.ts`), leaving unrelated `.agents/` edits unstaged.

---

### Task 1 (Phase 0): Verify & Commit `sync-outbox` / `gsheets-fast-ingest` Baseline

**Files:**
- Verify & Commit: `src/lib/sync-outbox.ts`
- Verify & Commit: `docs/apps-script/Code.gs` (and related docs under `docs/apps-script/`)
- Test: `src/test/sync-outbox.test.ts`, `src/test/fast-ingest-read.test.ts`

**Interfaces:**
- Produces: Stable, tested `sync-outbox` baseline commit separate from `/tracking` UI refactors.

- [ ] **Step 1: Inspect untracked sync files status**

Run: `git status --short src/ docs/apps-script/`
Expected: Only the expected `sync-outbox`, `fast-ingest-read`, and `docs/apps-script/` changes appear.

- [ ] **Step 2: Run sync unit tests**

Run: `npx vitest run src/test/sync-outbox.test.ts src/test/fast-ingest-read.test.ts`
Expected: PASS (0 failures).

- [ ] **Step 3: Run full baseline test suite & build**

Run: `npm test; npm run build`
Expected: All existing tests pass (including `design-system-compliance.test.ts`, `app-routing.test.tsx`) and production build succeeds.

- [ ] **Step 4: Commit sync baseline separately**

```bash
git add src/lib/sync-outbox.ts docs/apps-script/ src/test/fast-ingest-read.test.ts src/test/sync-outbox.test.ts
git commit -m "feat(sync): establish sync-outbox and gsheets-fast-ingest baseline"
```

---

### Task 2 (Phase 1A): Extract Column Specs & View Helpers from `tracking.tsx`

**Files:**
- Create: `src/components/tracking/column-specs.ts`
- Modify: `src/routes/tracking.tsx`
- Test: `src/test/column-view-switcher.test.ts`, `src/test/column-config-customization.test.ts`

**Interfaces:**
- Consumes: Existing `Focus`, `SortField`, `ColumnKey`, `ColumnView`, `VIEW_SPEC_KEYS`, `COLUMN_VIEW_SPECS`, `isColumnVisibleInView`, `ACTIVE_GRID_COLUMNS`, `TableDensity` currently defined in `src/routes/tracking.tsx` lines 97–554.
- Produces: Pure exports from `src/components/tracking/column-specs.ts`, re-exported from `src/routes/tracking.tsx` so no external import breaks.

- [ ] **Step 1: Verify existing column tests pass before refactor**

Run: `npx vitest run src/test/column-view-switcher.test.ts src/test/column-config-customization.test.ts`
Expected: PASS.

- [ ] **Step 2: Create `src/components/tracking/column-specs.ts`**

Move pure type definitions, `VIEW_SPEC_KEYS`, `COLUMN_VIEW_SPECS`, `ACTIVE_GRID_COLUMNS`, `isColumnVisibleInView`, and default column width/meta maps verbatim from `src/routes/tracking.tsx` into `src/components/tracking/column-specs.ts` (zero behavior change).

- [ ] **Step 3: Replace moved definitions in `src/routes/tracking.tsx` with imports & re-exports**

Ensure all previously exported types and constants remain re-exported from `src/routes/tracking.tsx`.

- [ ] **Step 4: Run column & compliance tests**

Run: `npx vitest run src/test/column-view-switcher.test.ts src/test/column-config-customization.test.ts src/test/design-system-compliance.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/tracking/column-specs.ts src/routes/tracking.tsx
git commit -m "refactor(tracking): extract column specs and view helpers"
```

---

### Task 3 (Phase 1B): Extract Filter Popovers & Header Filter Cell

**Files:**
- Create: `src/components/tracking/tracking-filter-popovers.tsx`
- Modify: `src/routes/tracking.tsx`
- Test: `src/test/tracking-sorting-and-filters.test.ts`

**Interfaces:**
- Consumes: `ColumnKey`, `SortField` from `./column-specs`.
- Produces: `DistinctValueFilterPopover` and `HeaderFilterCell` exported from `src/components/tracking/tracking-filter-popovers.tsx`.

- [ ] **Step 1: Extract `DistinctValueFilterPopover` and `HeaderFilterCell` verbatim**

Move lines 555–814 (exact bounds verified when editing) from `src/routes/tracking.tsx` into `src/components/tracking/tracking-filter-popovers.tsx`, keeping `rounded-xs` and `font-mono tabular-nums` classes untouched.

- [ ] **Step 2: Update `src/routes/tracking.tsx` imports**

Import `DistinctValueFilterPopover` and `HeaderFilterCell` from `@/components/tracking/tracking-filter-popovers`.

- [ ] **Step 3: Run sorting, filter & compliance tests**

Run: `npx vitest run src/test/tracking-sorting-and-filters.test.ts src/test/design-system-compliance.test.ts`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/components/tracking/tracking-filter-popovers.tsx src/routes/tracking.tsx
git commit -m "refactor(tracking): extract distinct filter popovers and header filter cell"
```

---

### Task 4 (Phase 1C): Extract `use-tracking-filters` Hook

**Files:**
- Create: `src/hooks/use-tracking-filters.ts`
- Modify: `src/routes/tracking.tsx`
- Test: `src/test/tracking-sorting-and-filters.test.ts`

**Interfaces:**
- Produces: `VENDOR_STATUS_OPTIONS = ['WAIT', 'HEAT', 'TRANSIT', 'DONE'] as const`, `VENDOR_QC_VERDICT_OPTIONS = ['PASS', 'FAIL', 'UNSET'] as const`, `normalizeVendorQcVerdict(raw?: string | null): 'PASS' | 'FAIL' | 'UNSET'`, and hook `useTrackingFilters(...)` returning memoized `counts`, `rows`, `activeFilters`, `totalKg`, and facet option arrays.

- [ ] **Step 1: Write failing unit tests for `normalizeVendorQcVerdict` & status constants**

Add assertions to `src/test/tracking-sorting-and-filters.test.ts` (or a new focused test `src/test/tracking-rule10-sync.test.ts`):
- `VENDOR_STATUS_OPTIONS` equals `['WAIT', 'HEAT', 'TRANSIT', 'DONE']` (contains `'TRANSIT'`).
- `VENDOR_QC_VERDICT_OPTIONS` does NOT contain `'PENDING'`.
- `normalizeVendorQcVerdict('PASS')` → `'PASS'`, `normalizeVendorQcVerdict('FAIL')` → `'FAIL'`, `normalizeVendorQcVerdict('PENDING')` → `'UNSET'`, `normalizeVendorQcVerdict('')` → `'UNSET'`, `normalizeVendorQcVerdict(null)` → `'UNSET'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/test/tracking-rule10-sync.test.ts`
Expected: FAIL (module/exports not defined yet).

- [ ] **Step 3: Implement `src/hooks/use-tracking-filters.ts`**

Move single-pass O(N) `counts` aggregation, `rows` filtering/sorting (preserving Epoch numeric timestamp sorting), and `activeFilters` summary from `src/routes/tracking.tsx` into `src/hooks/use-tracking-filters.ts`. Wire `VENDOR_STATUS_OPTIONS`, `VENDOR_QC_VERDICT_OPTIONS`, and `normalizeVendorQcVerdict`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/test/tracking-rule10-sync.test.ts src/test/tracking-sorting-and-filters.test.ts src/test/tracking-enhancements.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/use-tracking-filters.ts src/routes/tracking.tsx src/test/tracking-rule10-sync.test.ts
git commit -m "refactor(tracking): extract useTrackingFilters hook and align Rule 10 statuses"
```

---

### Task 5 (Phase 2A): Align Rule 10 UI (`TRANSIT` / Drop `PENDING`) & Tighten Toolbar

**Files:**
- Create: `src/components/tracking/tracking-toolbar.tsx`
- Modify: `src/routes/tracking.tsx`
- Modify: `src/i18n/locales/vi/tracking.json`, `src/i18n/locales/en/tracking.json`, `src/i18n/locales/ja/tracking.json` (only if new label key for `UNSET` / Chưa nghiệm thu is needed)
- Test: `src/test/tracking-rule10-sync.test.ts`, `src/test/i18n-standardization.test.ts`

**Interfaces:**
- Consumes: `VENDOR_STATUS_OPTIONS`, `VENDOR_QC_VERDICT_OPTIONS`, `normalizeVendorQcVerdict` from `@/hooks/use-tracking-filters`.
- Produces: `TrackingToolbar` component with tightened spacing, cleaner hierarchy, and tablet `1024×768` wrap/overflow safety.

- [ ] **Step 1: Add UI assertions for Rule 10 inline controls & filter chips**

Verify `src/routes/tracking.tsx` and `tracking-toolbar.tsx` contain no hardcoded `'PENDING'` option in QC filters/inline selects and include `'TRANSIT'` in vendor progress filters/inline selects/badges.

- [ ] **Step 2: Run test to verify failure before UI update**

Run: `npx vitest run src/test/tracking-rule10-sync.test.ts`
Expected: FAIL on existing `PENDING` / missing `TRANSIT` UI references.

- [ ] **Step 3: Extract `TrackingToolbar` and update inline status/QC selectors & badges**

Move the toolbar JSX into `src/components/tracking/tracking-toolbar.tsx`. Tighten grouping into 3 clean zones (Search & Focus, View/Filter controls, Data/Export/Zen actions), ensure `rounded-xs` static corners, clear focus rings, and zero clipping at `1024×768` and `1280×720`. Update `vi`/`en`/`ja` JSON symmetrically if adding any label key (e.g. `Chưa nghiệm thu` / `Not Inspected` / `未検査`) using dictionary mapping (no dynamic prefix `t()`).

- [ ] **Step 4: Run tests & i18n parity check**

Run: `npx vitest run src/test/tracking-rule10-sync.test.ts src/test/design-system-compliance.test.ts src/test/i18n-standardization.test.ts; node scripts/verify_parity.cjs`
Expected: PASS, 0 i18n diffs.

- [ ] **Step 5: Commit**

```bash
git add src/components/tracking/tracking-toolbar.tsx src/routes/tracking.tsx src/i18n/locales/ src/test/tracking-rule10-sync.test.ts
git commit -m "feat(tracking): extract tightened toolbar and sync Rule 10 vendor status/QC UI"
```

---

### Task 6 (Phase 2B): Add Industrial Keyboard Navigation (`use-tracking-keyboard`)

**Files:**
- Create: `src/hooks/use-tracking-keyboard.ts`
- Modify: `src/routes/tracking.tsx`
- Modify: `src/components/tracking/tracking-table-row.tsx` (optional subtle active-row focus ring class)
- Test: `src/test/tracking-keyboard.test.ts`

**Interfaces:**
- Produces: `useTrackingKeyboard({ enabled, rowCount, activeIndex, onChangeIndex, onOpenDetail, onQuickEdit, onToggleSelect })` handling `ArrowDown`, `ArrowUp`, `Enter`, `e`/`E`, and `Space` safely.

- [ ] **Step 1: Write failing unit tests for `useTrackingKeyboard`**

Test cases in `src/test/tracking-keyboard.test.ts`:
- `ArrowDown` increments `activeIndex` and clamps at `rowCount - 1`.
- `ArrowUp` decrements `activeIndex` and clamps at `0`.
- `Enter` calls `onOpenDetail(activeIndex)` when `activeIndex >= 0`.
- `e` / `E` calls `onQuickEdit(activeIndex)`.
- `Space` calls `onToggleSelect(activeIndex)` and prevents page scroll.
- **Ignored when `enabled === false`** (modal/popover open) so Back-by-Back `Esc` stack is untouched.
- **Ignored when focus target is `INPUT`, `TEXTAREA`, `SELECT`, or `contentEditable`**.
- **Clamps cleanly when `rowCount` shrinks to `0`** after filtering.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run src/test/tracking-keyboard.test.ts`
Expected: FAIL (`useTrackingKeyboard` not found).

- [ ] **Step 3: Implement `src/hooks/use-tracking-keyboard.ts` and wire into `src/routes/tracking.tsx`**

Pass `enabled={!activeLot && !bulkEditOpen && !batchPrintOpen && !columnConfigOpen}`. Clamp `activeRowIndex` when `pageRows.length` or `tablePage` changes. Add a crisp graphite focus ring indicator (`ring-1 ring-inset ring-ring`) on the active row without adding layout shift.

- [ ] **Step 4: Run keyboard & tracking tests**

Run: `npx vitest run src/test/tracking-keyboard.test.ts src/test/tracking-enhancements.test.ts src/test/design-system-compliance.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/use-tracking-keyboard.ts src/routes/tracking.tsx src/components/tracking/tracking-table-row.tsx src/test/tracking-keyboard.test.ts
git commit -m "feat(tracking): add guarded desktop keyboard navigation"
```

---

### Task 7 (Phase 3): Thin-Slice Modularization of the 3 Large Modals

**Files:**
- Modify: `src/components/tracking/lot-detail-modal.tsx` (1,614 lines → extract read-only/edit section cards into `src/components/tracking/lot-detail/`)
- Modify: `src/components/tracking/batch-operations-modal.tsx` (1,469 lines → extract step panels/summary into `src/components/tracking/batch-ops/`)
- Modify: `src/components/tracking/attachment-field.tsx` (1,406 lines → extract preview popover / upload list into `src/components/tracking/attachments/`)
- Test: `src/test/lot-detail-modal-floating-window.test.ts`, `src/test/batch-operations-modal.test.ts`, `src/test/attachment-and-date-fields.test.ts`

**Interfaces:**
- Consumes: Existing props and callbacks of all 3 modals — public component signatures MUST NOT change.
- Produces: Focused sub-components preserving 100% of Bento Grid 4-zone layout, Back-by-Back Nested Modal Stack, Read-Only Guard, Heat Cycle prefill, and Rule 10 statuses.

- [ ] **Step 1: Verify all 3 modal test suites pass before slicing**

Run: `npx vitest run src/test/lot-detail-modal-floating-window.test.ts src/test/batch-operations-modal.test.ts src/test/attachment-and-date-fields.test.ts`
Expected: PASS.

- [ ] **Step 2: Slice `lot-detail-modal.tsx` (1 commit)**

Extract pure UI zone sub-components while keeping modal stack state (`Escape` handler, backdrop click), Read-Only Guard, and Heat Cycle prefill in the parent modal. Re-run `lot-detail-modal-floating-window.test.ts` → PASS.

- [ ] **Step 3: Slice `batch-operations-modal.tsx` (1 commit)**

Extract step panels & preview table without changing batch outbox submission logic. Re-run `batch-operations-modal.test.ts` → PASS.

- [ ] **Step 4: Slice `attachment-field.tsx` (1 commit)**

Extract hover preview popover & file list item renderer without changing Drive/data URL compatibility or 3 MB guard. Re-run `attachment-and-date-fields.test.ts` → PASS.

- [ ] **Step 5: Commit each slice cleanly**

Commit each modal slice separately (`refactor(tracking): slice lot-detail-modal`, `batch-operations-modal`, `attachment-field`).

---

### Task 8 (Phase 4): Full Quality Gate & Release Preparation

**Files:**
- Verify: Entire repository (`npm test`, `verify_parity.cjs`, `npm run build`)

- [ ] **Step 1: Run full Vitest suite**

Run: `npm test`
Expected: 100% test files pass (0 failures).

- [ ] **Step 2: Run trilingual i18n parity check**

Run: `node scripts/verify_parity.cjs`
Expected: 0 diffs, 0 empty keys across `vi`, `en`, `ja`.

- [ ] **Step 3: Run production build**

Run: `npm run build`
Expected: Clean Vite/Nitro build with exit code 0.

- [ ] **Step 4: Run `qt-mes-git-release` 5-stage pipeline (when user approves release)**

Check `git worktree list`, confirm standing on root `main`, create `release/v4.6.0` (never force-push/rebase), open PR and wait for CI checks before tagging.

---

## Self-Review

1. **Spec coverage:** Phase 0 (`sync-outbox` baseline) → Task 1. `tracking.tsx` modular split → Tasks 2–4. Rule 10 alignment (`TRANSIT` / drop `PENDING`) & tightened toolbar → Task 5. Keyboard navigation → Task 6. Thin-slice 3 large modals → Task 7. Full quality gates (test, i18n parity, build, `qt-mes-git-release`) → Task 8. All confirmed Round 1–3 decisions covered.
2. **Step scan:** Every step specifies exact files, signatures, commands, and expected output with no vague placeholders.
3. **Type consistency:** `VENDOR_STATUS_OPTIONS`, `VENDOR_QC_VERDICT_OPTIONS`, `normalizeVendorQcVerdict`, `useTrackingFilters`, and `useTrackingKeyboard` match consistently across Tasks 4, 5, and 6.
4. **Review Focus coverage:** All 5 failure modes map directly to tests in Tasks 1, 4, 5, and 6.
5. **Proportion:** Concise plan targeting exact architectural seams without transcribing full component bodies.
