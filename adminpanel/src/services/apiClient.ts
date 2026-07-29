/**
 * Shared mock API helpers.
 * Every service returns the same envelope shape as a real backend:
 * { success, data, message } — so swapping to fetch() later is a one-file change.
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

/** Simulated network latency. */
export const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

export async function ok<T>(data: T, message = "OK", ms?: number): Promise<ApiResponse<T>> {
  await delay(ms);
  return { success: true, data, message };
}
