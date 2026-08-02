"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { jsxDEV as _jsxDEV } from "react/jsx-dev-runtime";

const Select = SelectPrimitive.Root;

const SelectGroup = SelectPrimitive.Group;

const SelectValue = SelectPrimitive.Value;

const SelectTrigger = /*#__PURE__*/ React.forwardRef(({ className, children, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    SelectPrimitive.Trigger,
    {
      ref: ref,
      className: cn(
        "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background cursor-pointer data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
        className,
      ),
      ...props,
      children: [
        children /*#__PURE__*/,
        _jsxDEV(
          SelectPrimitive.Icon,
          {
            asChild: true,
            /*#__PURE__*/
            children: _jsxDEV(ChevronDown, { className: "h-4 w-4 opacity-50" }, void 0, false),
          },
          void 0,
          false,
        ),
      ],
    },
    void 0,
    true,
  ),
);
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectScrollUpButton = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    SelectPrimitive.ScrollUpButton,
    {
      ref: ref,
      className: cn("flex cursor-default items-center justify-center py-1", className),
      ...props,
      /*#__PURE__*/

      children: _jsxDEV(ChevronUp, { className: "h-4 w-4" }, void 0, false),
    },
    void 0,
    false,
  ),
);
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;

const SelectScrollDownButton = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    SelectPrimitive.ScrollDownButton,
    {
      ref: ref,
      className: cn("flex cursor-default items-center justify-center py-1", className),
      ...props,
      /*#__PURE__*/

      children: _jsxDEV(ChevronDown, { className: "h-4 w-4" }, void 0, false),
    },
    void 0,
    false,
  ),
);
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName;

const SelectContent = /*#__PURE__*/ React.forwardRef(
  ({ className, children, position = "popper", ...props }, ref) =>
    /*#__PURE__*/
    _jsxDEV(
      SelectPrimitive.Portal,
      {
        /*#__PURE__*/
        children: _jsxDEV(
          SelectPrimitive.Content,
          {
            ref: ref,
            className: cn(
              "relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-select-content-transform-origin)",
              position === "popper" &&
                "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
              className,
            ),
            position: position,
            ...props,
            children: [
              /*#__PURE__*/

              _jsxDEV(SelectScrollUpButton, {}, void 0, false) /*#__PURE__*/,
              _jsxDEV(
                SelectPrimitive.Viewport,
                {
                  className: cn(
                    "p-1",
                    position === "popper" &&
                      "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]",
                  ),
                  children: children,
                },
                void 0,
                false,
              ) /*#__PURE__*/,
              _jsxDEV(SelectScrollDownButton, {}, void 0, false),
            ],
          },
          void 0,
          true,
        ),
      },
      void 0,
      false,
    ),
);
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectLabel = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    SelectPrimitive.Label,
    {
      ref: ref,
      className: cn("px-2 py-1.5 text-sm font-semibold", className),
      ...props,
    },
    void 0,
    false,
  ),
);
SelectLabel.displayName = SelectPrimitive.Label.displayName;

const SelectItem = /*#__PURE__*/ React.forwardRef(({ className, children, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    SelectPrimitive.Item,
    {
      ref: ref,
      className: cn(
        "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className,
      ),
      ...props,
      children: [
        /*#__PURE__*/

        _jsxDEV(
          "span",
          {
            className: "absolute right-2 flex h-3.5 w-3.5 items-center justify-center",
            /*#__PURE__*/
            children: _jsxDEV(
              SelectPrimitive.ItemIndicator,
              { /*#__PURE__*/ children: _jsxDEV(Check, { className: "h-4 w-4" }, void 0, false) },
              void 0,
              false,
            ),
          },
          void 0,
          false,
        ) /*#__PURE__*/,
        _jsxDEV(SelectPrimitive.ItemText, { children: children }, void 0, false),
      ],
    },
    void 0,
    true,
  ),
);
SelectItem.displayName = SelectPrimitive.Item.displayName;

const SelectSeparator = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    SelectPrimitive.Separator,
    {
      ref: ref,
      className: cn("-mx-1 my-1 h-px bg-muted", className),
      ...props,
    },
    void 0,
    false,
  ),
);
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
};
