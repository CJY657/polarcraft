// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAsyncResource } from './useAsyncResource';

function deferred() {
  let resolve!: (value: string) => void;
  const promise = new Promise<string>((done) => { resolve = done; });
  return { load: vi.fn(() => promise), resolve };
}

describe('useAsyncResource', () => {
  it('ignores old responses and callbacks after switching resources', async () => {
    const first = deferred();
    const second = deferred();
    const { result, rerender } = renderHook((load) => useAsyncResource(load, 'failed'), {
      initialProps: first.load,
    });
    const staleReload = result.current.reload;
    rerender(second.load);
    await act(async () => { first.resolve('old'); });
    expect(result.current).toMatchObject({ isLoading: true, data: null, error: null });
    await act(async () => { await staleReload(); });
    await act(async () => { second.resolve('new'); });
    expect(first.load).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ isLoading: false, data: 'new', error: null });
  });

  it('clears the error on retry and resets when disabled', async () => {
    const load = vi.fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce('ready');
    const { result, rerender } = renderHook((enabled) => useAsyncResource(enabled ? load : null, 'failed'), {
      initialProps: true,
    });
    await waitFor(() => expect(result.current).toMatchObject({ isLoading: false, error: 'offline' }));
    await act(async () => { await result.current.reload(); });
    expect(result.current).toMatchObject({ data: 'ready', error: null });
    rerender(false);
    await act(async () => { await result.current.reload(); });
    expect(result.current).toMatchObject({ isLoading: false, data: null, error: null });
    expect(load).toHaveBeenCalledTimes(2);
  });
});
