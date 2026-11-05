/**
 * PostHog Read Port
 * PostHog 读取端口
 *
 * What activity analytics needs from PostHog: run one HogQL query and get its
 * rows, or look a person up by distinct id. The HTTP adapter owns everything
 * about talking to PostHog: auth, the timeout, the concurrency cap, pulling
 * rows out of the response, and turning every failure into one sanitized
 * error that never carries the API key.
 * 学习活动分析对 PostHog 的全部依赖：执行一条 HogQL 并取回结果行，或按 distinct id 查人。
 */

import type { AdminUserPostHogPerson } from '../types/user.types.js';
import { logger } from '../utils/logger.js';

export interface HogQLRequest {
  /** Shown in PostHog's query log. */
  name: string;
  /**
   * HogQL with a `{placeholder}` for every caller-supplied value; PostHog
   * substitutes `values` as constants, so nothing here needs escaping.
   */
  query: string;
  values?: Record<string, string>;
}

export interface PostHogReadPort {
  query(request: HogQLRequest): Promise<unknown[][]>;
  findPerson(distinctId: string): Promise<AdminUserPostHogPerson | null>;
}

export class PostHogAnalyticsError extends Error {
  readonly code = 'POSTHOG_QUERY_FAILED';
  readonly statusCode = 502;

  constructor() {
    super('行为数据查询失败，请稍后重试');
    this.name = 'PostHogAnalyticsError';
  }
}

export interface PostHogHttpPortOptions {
  appHost: string;
  environmentId: string;
  personalApiKey: string;
  timeoutMs: number;
  /** PostHog rate-limits concurrent queries per team. */
  maxConcurrentQueries?: number;
  fetch?: typeof fetch;
}

type QueryResponse = {
  results?: unknown;
  query_status?: { results?: unknown };
};

type PersonResponse = {
  results?: Array<{
    id?: string | number;
    uuid?: string | null;
    created_at?: string | null;
    last_seen_at?: string | null;
  }>;
};

const DEFAULT_MAX_CONCURRENT_QUERIES = 3;

function rowsOf(response: QueryResponse): unknown[][] {
  const rows = response.results ?? response.query_status?.results;
  return Array.isArray(rows) ? rows.filter((row): row is unknown[] => Array.isArray(row)) : [];
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function createPostHogHttpPort(options: PostHogHttpPortOptions): PostHogReadPort {
  const fetchImpl = options.fetch ?? fetch;
  const maxConcurrentQueries = options.maxConcurrentQueries ?? DEFAULT_MAX_CONCURRENT_QUERIES;
  let activeQueries = 0;
  const waitingQueries: Array<() => void> = [];

  function acquireQuerySlot(): Promise<void> {
    if (activeQueries < maxConcurrentQueries) {
      activeQueries += 1;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      waitingQueries.push(resolve);
    });
  }

  function releaseQuerySlot(): void {
    const next = waitingQueries.shift();
    if (next) {
      next();
    } else {
      activeQueries -= 1;
    }
  }

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const response = await fetchImpl(`${options.appHost}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${options.personalApiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`PostHog upstream returned status ${response.status}`);
      }

      return (await response.json()) as T;
    } catch (error) {
      logger.error('PostHog analytics request failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new PostHogAnalyticsError();
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    async query({ name, query, values }) {
      await acquireQuerySlot();
      try {
        const response = await request<QueryResponse>(
          `/api/environments/${options.environmentId}/query/`,
          {
            method: 'POST',
            body: JSON.stringify({
              query: { kind: 'HogQLQuery', query: query.trim(), values: values ?? {} },
              name,
            }),
          }
        );
        return rowsOf(response);
      } finally {
        releaseQuerySlot();
      }
    },

    async findPerson(distinctId) {
      const search = new URLSearchParams({ distinct_id: distinctId, limit: '1' });
      const response = await request<PersonResponse>(
        `/api/environments/${options.environmentId}/persons/?${search.toString()}`
      );
      const person = response.results?.[0];
      if (person?.id === undefined || person.id === null) {
        return null;
      }

      return {
        id: String(person.id),
        uuid: stringOrNull(person.uuid),
        created_at: stringOrNull(person.created_at),
        last_seen_at: stringOrNull(person.last_seen_at),
      };
    },
  };
}
