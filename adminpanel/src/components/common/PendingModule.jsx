/** PendingModule — shown on pages whose backend API is not implemented yet.
 *  Keeps the page and navigation intact while making the state explicit. */
import { Construction } from "lucide-react";

export function PendingModule({ title = "Module", description, className }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 px-6 py-14 text-center ${className ?? ""}`}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Construction className="size-6" />
      </span>
      <div>
        <p className="font-display text-lg font-semibold">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          {description ||
            "This module is pending backend implementation. It will be available as soon as its API lands — the UI is ready."}
        </p>
      </div>
      <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary">
        Pending backend implementation
      </span>
    </div>
  );
}
