import { cn } from "@/lib/utils";
import { jsx as _jsxDEV } from "react/jsx-runtime";

function Skeleton({ className, ...props }) {
  return /*#__PURE__*/ _jsxDEV(
    "div",
    { className: cn("animate-pulse rounded-md bg-primary/10", className), ...props },
    void 0,
    false,
  );
}

export { Skeleton };
