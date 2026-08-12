/** QRCodeImage — renders a QR data-URL for any payload (student/teacher id). */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
export function QRCodeImage({ value, size = 128 }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: { dark: "#2563eb", light: "#ffffff" },
    })
      .then((url) => active && setSrc(url))
      .catch(() => active && setSrc(""));
    return () => {
      active = false;
    };
  }, [value, size]);
  return (
    <div
      className="flex items-center justify-center rounded-lg border border-border bg-card p-1"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt={`QR code for ${value}`} width={size - 8} height={size - 8} />
      ) : (
        <span className="text-[10px] text-muted-foreground">QR…</span>
      )}
    </div>
  );
}
