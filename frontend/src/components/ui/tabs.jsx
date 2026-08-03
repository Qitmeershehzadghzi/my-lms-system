import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils";
import { jsxDEV as _jsxDEV } from "react/jsx-dev-runtime";

const Tabs = TabsPrimitive.Root;

const TabsList = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    TabsPrimitive.List,
    {
      ref: ref,
      className: cn(
        "inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground",
        className,
      ),
      ...props,
    },
    void 0,
    false,
  ),
);
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    TabsPrimitive.Trigger,
    {
      ref: ref,
      className: cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow",
        className,
      ),
      ...props,
    },
    void 0,
    false,
  ),
);
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    TabsPrimitive.Content,
    {
      ref: ref,
      className: cn(
        "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className,
      ),
      ...props,
    },
    void 0,
    false,
  ),
);
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
