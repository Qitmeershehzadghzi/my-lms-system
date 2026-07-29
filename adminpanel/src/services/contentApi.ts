/** Content library resource — notes/papers/books with approval workflow. */
import { ok, type ApiResponse } from "./apiClient";
import { classes, contentFiles, activity, nextId, type ContentFile } from "@/utils/seedData";
import type { ApprovalStatus } from "@/utils/constants";

export interface ContentWithClass extends ContentFile {
  className: string;
}

const decorate = (f: ContentFile): ContentWithClass => ({
  ...f,
  className: classes.find((c) => c.id === f.classId)?.name ?? "—",
});

export const contentApi = {
  async getContent(filters?: { classId?: string; type?: string; approval?: string; search?: string }): Promise<
    ApiResponse<ContentWithClass[]>
  > {
    let list = contentFiles.map(decorate);
    if (filters?.classId && filters.classId !== "all") list = list.filter((f) => f.classId === filters.classId);
    if (filters?.type && filters.type !== "all") list = list.filter((f) => f.type === filters.type);
    if (filters?.approval && filters.approval !== "all")
      list = list.filter((f) => f.approval === filters.approval);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((f) => f.title.toLowerCase().includes(q));
    }
    list.sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1));
    return ok(list, "Content loaded");
  },

  async createContent(payload: Omit<ContentFile, "id" | "uploadedAt">): Promise<ApiResponse<ContentFile>> {
    const record: ContentFile = { ...payload, id: nextId("f"), uploadedAt: new Date().toISOString() };
    contentFiles.unshift(record);
    activity.unshift({
      id: `ac${Date.now()}`,
      kind: "upload",
      message: `New content added: "${record.title}"`,
      at: record.uploadedAt,
    });
    return ok(record, "Content added");
  },

  async updateContent(id: string, patch: Partial<ContentFile>): Promise<ApiResponse<ContentFile | null>> {
    const idx = contentFiles.findIndex((f) => f.id === id);
    if (idx === -1) return ok(null, "File not found");
    contentFiles[idx] = { ...contentFiles[idx], ...patch };
    return ok(contentFiles[idx], "Content updated");
  },

  async setApproval(id: string, approval: ApprovalStatus) {
    return contentApi.updateContent(id, { approval });
  },

  async deleteContent(id: string): Promise<ApiResponse<string>> {
    const idx = contentFiles.findIndex((f) => f.id === id);
    if (idx > -1) contentFiles.splice(idx, 1);
    return ok(id, "Content deleted");
  },
};
