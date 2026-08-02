import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { childrenOf } from "@/services/parentApi";

const KEY = "lms.parent.child";

/**
 * useParentChild — gives a parent their list of children and a persisted
 * selected child id. Used by all parent portal pages so the chosen child
 * carries across pages.
 */
export function useParentChild() {
  const { user } = useAuth();
  const { data: children, loading } = useFetch(() => childrenOf(user?.id), [user?.id]);
  const [childId, setChildId] = useState(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(KEY);
  });

  const child = useMemo(
    () => (children ?? []).find((c) => c.id === childId) ?? (children ?? [])[0] ?? null,
    [children, childId],
  );

  useEffect(() => {
    if (child) localStorage.setItem(KEY, child.id);
  }, [child]);

  return { children: children ?? [], child, childId: child?.id ?? null, setChildId, loading };
}
