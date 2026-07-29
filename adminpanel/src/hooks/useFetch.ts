/**
 * useFetch — tiny data hook for the mock service layer.
 * Handles loading/error state and exposes refetch() after mutations.
 */
import { useCallback, useEffect, useState } from "react";
import type { ApiResponse } from "@/services/apiClient";

export function useFetch<T>(fetcher: () => Promise<ApiResponse<T>>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetcher();
      if (res.success) setData(res.data);
      else setError(res.message);
    } catch (e) {
      setError((e as Error).message);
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
