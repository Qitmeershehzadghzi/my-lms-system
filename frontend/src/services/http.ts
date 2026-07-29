// Simulates network latency so mock APIs feel real.
export const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const ok = async <T>(data: T, message = "OK"): Promise<ApiResponse<T>> => {
  await delay();
  return { success: true, data, message };
};
