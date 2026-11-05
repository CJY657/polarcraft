import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../utils/logger.js', () => ({
  logger: { error: vi.fn() },
}));

import { createPostHogHttpPort, PostHogAnalyticsError } from './posthog-read.port.js';

const API_KEY = 'phx_secret';

function jsonResponse(body: unknown, status = 200): Response {
  return { ok: status < 400, status, json: async () => body } as Response;
}

function portWith(fetchImpl: (url: string, init?: RequestInit) => Promise<Response>, timeoutMs = 15_000) {
  const fetchMock = vi.fn(fetchImpl);
  const port = createPostHogHttpPort({
    appHost: 'https://us.posthog.com',
    environmentId: 'env-123',
    personalApiKey: API_KEY,
    timeoutMs,
    fetch: fetchMock as unknown as typeof fetch,
  });
  return { port, fetchMock };
}

/** A fetch that stays pending until `release` is called. */
function heldFetch() {
  const releases: Array<() => void> = [];
  let active = 0;
  let peak = 0;
  const impl = () => {
    active += 1;
    peak = Math.max(peak, active);
    return new Promise<Response>((resolve) => {
      releases.push(() => {
        active -= 1;
        resolve(jsonResponse({ results: [] }));
      });
    });
  };
  return { impl, releases, peak: () => peak };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  vi.useRealTimers();
});

describe('PostHog HTTP port: query', () => {
  it('posts the HogQL and its values to the environment query endpoint', async () => {
    const { port, fetchMock } = portWith(async () => jsonResponse({ results: [['a', 1]] }));

    const rows = await port.query({
      name: 'probe',
      query: '\n  SELECT {name}, 1\n',
      values: { name: 'a' },
    });

    expect(rows).toEqual([['a', 1]]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://us.posthog.com/api/environments/env-123/query/');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({ Authorization: `Bearer ${API_KEY}` });
    expect(JSON.parse(String(init?.body))).toEqual({
      query: { kind: 'HogQLQuery', query: 'SELECT {name}, 1', values: { name: 'a' } },
      name: 'probe',
    });
  });

  it('reads rows from an async query status and ignores anything that is not a row', async () => {
    const { port } = portWith(async () => jsonResponse({ query_status: { results: [['x'], 'junk', null] } }));
    const { port: emptyPort } = portWith(async () => jsonResponse({}));

    await expect(port.query({ name: 'probe', query: 'SELECT 1' })).resolves.toEqual([['x']]);
    await expect(emptyPort.query({ name: 'probe', query: 'SELECT 1' })).resolves.toEqual([]);
  });

  it('turns upstream and network failures into one sanitized error', async () => {
    const { port: failing } = portWith(async () => jsonResponse({ detail: `bad key ${API_KEY}` }, 500));
    const { port: offline } = portWith(async () => {
      throw new Error(`connect failed with ${API_KEY}`);
    });

    for (const port of [failing, offline]) {
      const error = await port.query({ name: 'probe', query: 'SELECT 1' }).catch((caught) => caught);
      expect(error).toBeInstanceOf(PostHogAnalyticsError);
      expect(error.message).toBe('行为数据查询失败，请稍后重试');
      expect(String(error)).not.toContain(API_KEY);
    }
  });

  it('gives up after the timeout with the sanitized error', async () => {
    vi.useFakeTimers();
    const { port } = portWith(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
      25
    );

    const result = port.query({ name: 'probe', query: 'SELECT 1' }).catch((caught) => caught);
    await vi.advanceTimersByTimeAsync(25);

    expect(await result).toBeInstanceOf(PostHogAnalyticsError);
  });

  it('runs at most three queries at once, each port with its own limit', async () => {
    const busy = heldFetch();
    const { port } = portWith(busy.impl);
    const other = heldFetch();
    const { port: otherPort } = portWith(other.impl);

    const queries = Array.from({ length: 5 }, () => port.query({ name: 'probe', query: 'SELECT 1' }));
    const otherQuery = otherPort.query({ name: 'probe', query: 'SELECT 1' });
    await flush();

    expect(busy.releases).toHaveLength(3);
    expect(other.releases).toHaveLength(1);

    while (busy.releases.length > 0) {
      busy.releases.shift()!();
      await flush();
    }
    other.releases.shift()!();

    await Promise.all([...queries, otherQuery]);
    expect(busy.peak()).toBe(3);
  });
});

describe('PostHog HTTP port: findPerson', () => {
  it('looks the person up by distinct id and keeps only the summary fields', async () => {
    const { port, fetchMock } = portWith(async () =>
      jsonResponse({
        results: [
          {
            id: 0,
            uuid: 'person-uuid',
            created_at: '2026-04-01T00:00:00.000Z',
            last_seen_at: null,
            properties: { email: 'kept@server.only' },
          },
        ],
      })
    );

    await expect(port.findPerson('a b&c')).resolves.toEqual({
      id: '0',
      uuid: 'person-uuid',
      created_at: '2026-04-01T00:00:00.000Z',
      last_seen_at: null,
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://us.posthog.com/api/environments/env-123/persons/?distinct_id=a+b%26c&limit=1'
    );
  });

  it('reports an unknown distinct id as no person', async () => {
    const { port } = portWith(async () => jsonResponse({ results: [] }));

    await expect(port.findPerson('nobody')).resolves.toBeNull();
  });
});
