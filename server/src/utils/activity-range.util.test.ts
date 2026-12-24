import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveActivityDateRange } from './activity-range.util.js';

const options = { defaultDays: 7, maxSpanDays: 90 };

describe('resolveActivityDateRange', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('accepts the Beijing date as today while UTC is still on the previous day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-14T17:00:00Z'));

    expect(resolveActivityDateRange('2026-05-09', '2026-05-15', options)).toEqual({
      start: '2026-05-09',
      end: '2026-05-15',
    });
    expect(resolveActivityDateRange(undefined, undefined, options)).toEqual({
      start: '2026-05-09',
      end: '2026-05-15',
    });
    expect(resolveActivityDateRange('2026-05-09', '2026-05-16', options)).toEqual({
      error: '结束日期不能晚于今天',
    });
  });
});
