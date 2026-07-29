/**
 * QRScanner — camera-based QR scanning via html5-qrcode.
 * The library is imported dynamically so it never runs during SSR.
 * A "simulate scan" fallback is provided by the parent page.
 */
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface QRScannerProps {
  onScan: (text: string) => void;
}

const REGION_ID = "qr-scan-region";

export function QRScanner({ onScan }: QRScannerProps) {
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scannerRef = useRef<any>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const scanner = new Html5Qrcode(REGION_ID);
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decoded: string) => onScan(decoded),
          () => {},
        );
      } catch (e) {
        if (!cancelled) {
          setError((e as Error)?.message ?? "Camera unavailable");
          setActive(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      const s = scannerRef.current;
      if (s) {
        s.stop()
          .then(() => s.clear())
          .catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [active, onScan]);

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-primary-dark/90">
        <div id={REGION_ID} className="size-full [&_video]:size-full [&_video]:object-cover" />
        {!active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-primary-foreground">
            <CameraOff className="size-8 opacity-70" />
            <p className="text-sm opacity-80">Camera is off</p>
          </div>
        )}
        <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-dashed border-gold/70" />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <Button
        className="w-full"
        variant={active ? "outline" : "default"}
        onClick={() => {
          setError(null);
          setActive((v) => !v);
        }}
      >
        <Camera className="size-4" />
        {active ? "Stop camera" : "Start camera scanning"}
      </Button>
    </div>
  );
}
