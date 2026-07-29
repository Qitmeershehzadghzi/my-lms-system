import { useCallback, useEffect, useState } from "react";

/** Small helper hook mirroring an ApiResponse-style fetcher. */
export function useFetch<T>(fn: () => Promise<{ success: boolean; data: T }>, deps: React.DependencyList = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fn()
      .then((res) => {
        if (cancelled) return;
        if (res.success) setData(res.data);
        else setError("Failed to load");
      })
      .catch(() => !cancelled && setError("Failed to load"))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);
  return { data, loading, error, refetch };
}
