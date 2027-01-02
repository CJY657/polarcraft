import { useCallback, useEffect, useRef } from 'react';
import { useKeyedState } from './useKeyedState';

/** Pass a stable loader (or null to skip). Only the latest request may publish a result. */
export function useAsyncResource<T>(load: (() => Promise<T>) | null, fallback: string) {
  const source = [load, fallback];
  const [data, setData] = useKeyedState<T | null>(source, null);
  const [error, setError] = useKeyedState<string | null>(source, null);
  const [isLoading, setIsLoading] = useKeyedState(source, load !== null);
  const request = useRef(0);

  const run = useCallback(async () => {
    if (!load) return;
    const id = ++request.current;
    try {
      const result = await load();
      if (id === request.current) setData(() => result);
    } catch (err) {
      if (id === request.current) setError(err instanceof Error && err.message ? err.message : fallback);
    } finally {
      if (id === request.current) setIsLoading(false);
    }
  }, [load, fallback, setData, setError, setIsLoading]);

  const activeRun = useRef<typeof run | null>(null);
  useEffect(() => {
    activeRun.current = run;
    void run();
    return () => {
      activeRun.current = null;
      request.current += 1;
    };
  }, [run]);

  const reload = useCallback(async () => {
    // A mutation can finish after its original page or filter is gone.
    if (!load || activeRun.current !== run) return;
    setIsLoading(true);
    setError(null);
    await run();
  }, [load, run, setError, setIsLoading]);

  return { data, error, isLoading, reload, setData, setError };
}
