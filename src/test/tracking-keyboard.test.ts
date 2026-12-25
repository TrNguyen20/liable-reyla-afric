import { describe, it, expect, vi } from 'vitest';
import { clampActiveRowIndex, shouldIgnoreKeyboardEvent, handleTrackingKeyEvent } from '@/hooks/use-tracking-keyboard';

describe('useTrackingKeyboard helpers (TDD)', () => {
  it('TC-KB-01: clampActiveRowIndex handles empty list and bounds safely', () => {
    expect(clampActiveRowIndex(0, 0)).toBe(-1);
    expect(clampActiveRowIndex(5, 0)).toBe(-1);
    expect(clampActiveRowIndex(-2, 10)).toBe(0);
    expect(clampActiveRowIndex(15, 10)).toBe(9);
    expect(clampActiveRowIndex(3, 10)).toBe(3);
  });

  it('TC-KB-02: ignores shortcuts inside input, textarea, select, or contentEditable', () => {
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const select = document.createElement('select');
    const div = document.createElement('div');
    expect(shouldIgnoreKeyboardEvent(input)).toBe(true);
    expect(shouldIgnoreKeyboardEvent(textarea)).toBe(true);
    expect(shouldIgnoreKeyboardEvent(select)).toBe(true);
    expect(shouldIgnoreKeyboardEvent(div)).toBe(false);
    expect(shouldIgnoreKeyboardEvent(null)).toBe(false);
  });

  it('TC-KB-03: ArrowDown / ArrowUp move activeIndex clamped to [0, rowCount - 1]', () => {
    const onChangeIndex = vi.fn();
    const callbacks = {
      rowCount: 3,
      activeIndex: 0,
      onChangeIndex,
      onOpenDetail: vi.fn(),
      onQuickEdit: vi.fn(),
      onToggleSelect: vi.fn(),
    };

    handleTrackingKeyEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }), callbacks);
    expect(onChangeIndex).toHaveBeenLastCalledWith(1);

    handleTrackingKeyEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }), callbacks);
    expect(onChangeIndex).toHaveBeenLastCalledWith(0);

    handleTrackingKeyEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }), { ...callbacks, activeIndex: 2 });
    expect(onChangeIndex).toHaveBeenLastCalledWith(2);
  });

  it('TC-KB-04: Enter opens detail, e/E quick-edits, Space toggles selection and prevents default', () => {
    const onOpenDetail = vi.fn();
    const onQuickEdit = vi.fn();
    const onToggleSelect = vi.fn();
    const callbacks = {
      rowCount: 5,
      activeIndex: 2,
      onChangeIndex: vi.fn(),
      onOpenDetail,
      onQuickEdit,
      onToggleSelect,
    };

    handleTrackingKeyEvent(new KeyboardEvent('keydown', { key: 'Enter' }), callbacks);
    expect(onOpenDetail).toHaveBeenCalledWith(2);

    handleTrackingKeyEvent(new KeyboardEvent('keydown', { key: 'e' }), callbacks);
    expect(onQuickEdit).toHaveBeenCalledWith(2);

    handleTrackingKeyEvent(new KeyboardEvent('keydown', { key: 'E' }), callbacks);
    expect(onQuickEdit).toHaveBeenCalledTimes(2);

    const spaceEvent = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    handleTrackingKeyEvent(spaceEvent, callbacks);
    expect(onToggleSelect).toHaveBeenCalledWith(2);
    expect(spaceEvent.defaultPrevented).toBe(true);
  });
});
