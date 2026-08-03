/**
 * useFetch — tiny data hook for the mock service layer.
 * Handles loading/error state and exposes refetch() after mutations.
 */
import { useCallback, useEffect, useState } from "react";
export function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const run = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetcher();
      if (res.success) setData(res.data);
      else setError(res.message);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    void run();
  }, [run]);
  return { data, loading, error, refetch: run };
}
