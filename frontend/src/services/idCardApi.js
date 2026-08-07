/**
 * ID Card API — consumes the backend-generated ID card JSON.
 * GET /idcard — current user's own card (no param needed).
 * GET /idcards/:userId/pdf — downloadable PDF (Blob) of an ID card.
 */
import { apiFetch, api } from "./apiClient";

/** GET /idcard — the signed-in user's backend-generated ID card. */
export async function getMyIdCard() {
  return apiFetch("/idcard");
}

/** GET /idcard/:userId — a specific user's card (role-permitted callers). */
export async function getIdCard(userId) {
  return apiFetch(`/idcard/${userId}`);
}

/**
 * GET /idcard/:userId/pdf — streams the backend-generated PDF (axios, blob)
 * and triggers a browser download. Returns { success, message }.
 */
export async function downloadIdCardPdf(userId, filename = "id-card.pdf") {
  try {
    const blob = await api.get(`/idcard/${userId}/pdf`, { responseType: "blob" });
    if (!(blob instanceof Blob)) {
      return { success: false, message: blob?.message || "Could not download the ID card" };
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { success: true, message: "Card downloaded" };
  } catch (err) {
    return { success: false, message: err?.message || "Download failed" };
  }
}
