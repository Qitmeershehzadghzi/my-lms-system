import { cn } from "@/lib/utils";

/** Full-page loader. */ import { jsxDEV as _jsxDEV } from "react/jsx-dev-runtime";
export function Loader({ className }) {
  return (
    /*#__PURE__*/
    _jsxDEV(
      "div",
      {
        className: cn("flex items-center justify-center py-16", className),
        /*#__PURE__*/
        children: _jsxDEV(
          "div",
          {
            className:
              "h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent",
          },
          void 0,
          false,
        ),
      },
      void 0,
      false,
    )
  );
}

/** Inline placeholder for empty lists / no data. */
export function EmptyState({ title, description, icon }) {
  return (
    /*#__PURE__*/
    _jsxDEV(
      "div",
      {
        className:
          "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 py-12 text-center",
        children: [
          /*#__PURE__*/
          _jsxDEV(
            "div",
            { className: "text-muted-foreground", children: icon },
            void 0,
            false,
          ) /*#__PURE__*/,
          _jsxDEV(
            "div",
            { className: "font-medium text-foreground", children: title },
            void 0,
            false,
          ),
          description &&
            /*#__PURE__*/ _jsxDEV(
              "div",
              { className: "text-sm text-muted-foreground", children: description },
              void 0,
              false,
            ),
        ],
      },
      void 0,
      true,
    )
  );
}
