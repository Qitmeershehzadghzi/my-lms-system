import {
  FileText,
  File,
  FileArchive,
  FileSpreadsheet,
  FileImage,
  FileVideo,
  FileAudio,
  Link2,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** Resolve a file-type tone + icon from a URL/extension/title. */
export function fileTypeOf(url = "", title = "") {
  const hay = `${url} ${title}`.toLowerCase();
  const img = /\.(png|jpe?g|gif|webp|svg|bmp|avif)/;
  const video = /\.(mp4|webm|mov|mkv|avi)/;
  const audio = /\.(mp3|wav|ogg|m4a|aac)/;
  const doc = /\.(docx?|rtf|odt|pages)/;
  const sheet = /\.(xlsx?|csv|ods|numbers)/;
  const archive = /\.(zip|rar|7z|tar|gz)/;
  const pdf = /\.pdf/;

  if (img.test(hay))
    return { key: "image", icon: FileImage, label: "Image", tone: "text-sky", bg: "bg-sky-soft" };
  if (video.test(hay))
    return {
      key: "video",
      icon: FileVideo,
      label: "Video",
      tone: "text-violet",
      bg: "bg-violet-soft",
    };
  if (audio.test(hay))
    return {
      key: "audio",
      icon: FileAudio,
      label: "Audio",
      tone: "text-amber",
      bg: "bg-amber-soft",
    };
  if (pdf.test(hay))
    return { key: "pdf", icon: FileText, label: "PDF", tone: "text-rose", bg: "bg-rose-soft" };
  if (doc.test(hay))
    return {
      key: "doc",
      icon: File,
      label: "Document",
      tone: "text-primary",
      bg: "bg-primary-soft",
    };
  if (sheet.test(hay))
    return {
      key: "sheet",
      icon: FileSpreadsheet,
      label: "Sheet",
      tone: "text-success",
      bg: "bg-success/10",
    };
  if (archive.test(hay))
    return {
      key: "archive",
      icon: FileArchive,
      label: "Archive",
      tone: "text-muted-foreground",
      bg: "bg-muted",
    };
  if (/^https?:\/\//.test(url))
    return { key: "link", icon: Link2, label: "Link", tone: "text-teal", bg: "bg-teal-soft" };
  return {
    key: "file",
    icon: FileText,
    label: "File",
    tone: "text-muted-foreground",
    bg: "bg-muted",
  };
}

/** Rounded icon tile that communicates file type at a glance. */
export function FileTypeIcon({ url, title, className, size = "size-5" }) {
  const { icon: Icon, tone, bg } = fileTypeOf(url, title);
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl ring-1 ring-border/60",
        bg,
        tone,
        className,
      )}
    >
      <Icon className={size} />
    </span>
  );
}
