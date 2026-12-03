import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider, useTranslation } from '@/i18n';

describe('lazy locale dictionaries', () => {
  it('keeps Vietnamese available immediately and loads selected dictionaries on demand', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(I18nProvider, null, children);
    const { result } = renderHook(() => useTranslation(), { wrapper });

    expect(result.current.t('common.cancel')).toBe('Hủy');

    act(() => result.current.setLocale('en'));
    await waitFor(() => expect(result.current.t('common.cancel')).toBe('Cancel'));

    act(() => result.current.setLocale('ja'));
    await waitFor(() => expect(result.current.t('common.cancel')).toBe('キャンセル'));
  });
});