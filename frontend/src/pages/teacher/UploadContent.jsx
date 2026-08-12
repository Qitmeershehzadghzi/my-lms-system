import { useState } from "react";
import { BookOpen } from "lucide-react";
import { Card } from "@/components/common/Card";
import { contentApi } from "@/services/contentApi";

export default function TeacherUploadContent() {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !fileUrl.trim()) {
      alert("Title and File URL are required");
      return;
    }
    setBusy(true);
    const res = await contentApi.uploadContent({
      title: title.trim(),
      subject: subject.trim(),
      fileUrl: fileUrl.trim(),
      description: description.trim(),
      targetRole: "students",
    });
    setBusy(false);
    if (res.success) {
      alert("Study material uploaded!");
      setTitle("");
      setSubject("");
      setFileUrl("");
      setDescription("");
    } else {
      alert(res.message || "Failed to upload content");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="max-w-xl mx-auto space-y-4">
        <h1 className="font-display text-xl font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" /> Upload Study Material
        </h1>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="text-xs font-semibold">Title *</label>
            <input className="w-full mt-1 p-2 border rounded" placeholder="e.g. Chapter 1 Summary PDF" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold">Subject</label>
            <input className="w-full mt-1 p-2 border rounded" placeholder="e.g. Chemistry" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold">File URL *</label>
            <input className="w-full mt-1 p-2 border rounded" placeholder="https://res.cloudinary.com/..." value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold">Description</label>
            <textarea className="w-full mt-1 p-2 border rounded h-20" placeholder="Brief note about the file..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <button disabled={busy} type="submit" className="w-full py-2 bg-primary text-white font-medium rounded">
            {busy ? "Uploading..." : "Upload Material"}
          </button>
        </form>
      </Card>
    </div>
  );
}
