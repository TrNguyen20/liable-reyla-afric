import { useEffect } from 'react';

export interface TrackingKeyboardHandlers {
  rowCount: number;
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onOpenDetail: (index: number) => void;
  onQuickEdit: (index: number) => void;
  onToggleSelect: (index: number) => void;
}

export interface UseTrackingKeyboardOptions extends TrackingKeyboardHandlers {
  enabled: boolean;
}

export function clampActiveRowIndex(index: number, rowCount: number): number {
  if (rowCount <= 0) return -1;
  if (index < 0) return 0;
  if (index >= rowCount) return rowCount - 1;
  return index;
}

export function shouldIgnoreKeyboardEvent(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

export function handleTrackingKeyEvent(
  event: KeyboardEvent,
  { rowCount, activeIndex, onChangeIndex, onOpenDetail, onQuickEdit, onToggleSelect }: TrackingKeyboardHandlers,
): boolean {
  if (rowCount <= 0) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (shouldIgnoreKeyboardEvent(event.target)) return false;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    const next = activeIndex < 0 ? 0 : clampActiveRowIndex(activeIndex + 1, rowCount);
    onChangeIndex(next);
    return true;
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    const next = activeIndex < 0 ? 0 : clampActiveRowIndex(activeIndex - 1, rowCount);
    onChangeIndex(next);
    return true;
  }

  if (activeIndex < 0 || activeIndex >= rowCount) return false;

  if (event.key === 'Enter') {
    event.preventDefault();
    onOpenDetail(activeIndex);
    return true;
  }

  if (event.key === 'e' || event.key === 'E') {
    event.preventDefault();
    onQuickEdit(activeIndex);
    return true;
  }

  if (event.key === ' ') {
    event.preventDefault();
    onToggleSelect(activeIndex);
    return true;
  }

  return false;
}

export function useTrackingKeyboard({
  enabled,
  rowCount,
  activeIndex,
  onChangeIndex,
  onOpenDetail,
  onQuickEdit,
  onToggleSelect,
}: UseTrackingKeyboardOptions): void {
  useEffect(() => {
    if (!enabled) return;
    const listener = (event: KeyboardEvent) => {
      handleTrackingKeyEvent(event, {
        rowCount,
        activeIndex,
        onChangeIndex,
        onOpenDetail,
        onQuickEdit,
        onToggleSelect,
      });
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [enabled, rowCount, activeIndex, onChangeIndex, onOpenDetail, onQuickEdit, onToggleSelect]);
}
