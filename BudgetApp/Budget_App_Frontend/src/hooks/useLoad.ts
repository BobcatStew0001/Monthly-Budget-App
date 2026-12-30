import { DependencyList, useCallback, useEffect, useRef, useState } from 'react';

// Loads data when a page opens, and again whenever something in "deps" changes (usually the month).
// Call reload() after saving to get fresh numbers.
export function useLoad<T>(load: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const reload = useCallback(async () => {
    // Clicking quickly through months starts several loads. Only the newest one may update the page.
    const request = ++latest.current;
    try {
      const result = await load();
      if (request !== latest.current) return;
      setData(result);
      setError('');
    } catch (err) {
      if (request === latest.current) setError(err instanceof Error ? err.message : 'Could not load this page.');
    }
  }, deps);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload };
}
