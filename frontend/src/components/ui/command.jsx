"use client";

import * as React from "react";
import "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { jsxDEV as _jsxDEV } from "react/jsx-dev-runtime";

const Command = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    CommandPrimitive,
    {
      ref: ref,
      className: cn(
        "flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground",
        className,
      ),
      ...props,
    },
    void 0,
    false,
  ),
);
Command.displayName = CommandPrimitive.displayName;

const CommandDialog = ({ children, ...props }) => {
  return (
    /*#__PURE__*/
    _jsxDEV(
      Dialog,
      {
        ...props,
        /*#__PURE__*/
        children: _jsxDEV(
          DialogContent,
          {
            className: "overflow-hidden p-0",
            /*#__PURE__*/
            children: _jsxDEV(
              Command,
              {
                className:
                  "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5",
                children: children,
              },
              void 0,
              false,
            ),
          },
          void 0,
          false,
        ),
      },
      void 0,
      false,
    )
  );
};

const CommandInput = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    "div",
    {
      className: "flex items-center border-b px-3",
      "cmdk-input-wrapper": "",
      children: [
        /*#__PURE__*/
        _jsxDEV(
          Search,
          { className: "mr-2 h-4 w-4 shrink-0 opacity-50" },
          void 0,
          false,
        ) /*#__PURE__*/,
        _jsxDEV(
          CommandPrimitive.Input,
          {
            ref: ref,
            className: cn(
              "flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
              className,
            ),
            ...props,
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

CommandInput.displayName = CommandPrimitive.Input.displayName;

const CommandList = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    CommandPrimitive.List,
    {
      ref: ref,
      className: cn("max-h-[300px] overflow-y-auto overflow-x-hidden", className),
      ...props,
    },
    void 0,
    false,
  ),
);

CommandList.displayName = CommandPrimitive.List.displayName;

const CommandEmpty = /*#__PURE__*/ React.forwardRef((props, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    CommandPrimitive.Empty,
    { ref: ref, className: "py-6 text-center text-sm", ...props },
    void 0,
    false,
  ),
);

CommandEmpty.displayName = CommandPrimitive.Empty.displayName;

const CommandGroup = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    CommandPrimitive.Group,
    {
      ref: ref,
      className: cn(
        "overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground",
        className,
      ),
      ...props,
    },
    void 0,
    false,
  ),
);

CommandGroup.displayName = CommandPrimitive.Group.displayName;

const CommandSeparator = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    CommandPrimitive.Separator,
    {
      ref: ref,
      className: cn("-mx-1 h-px bg-border", className),
      ...props,
    },
    void 0,
    false,
  ),
);
CommandSeparator.displayName = CommandPrimitive.Separator.displayName;

const CommandItem = /*#__PURE__*/ React.forwardRef(({ className, ...props }, ref) =>
  /*#__PURE__*/
  _jsxDEV(
    CommandPrimitive.Item,
    {
      ref: ref,
      className: cn(
        "relative flex cursor-default gap-2 select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      ),
      ...props,
    },
    void 0,
    false,
  ),
);

CommandItem.displayName = CommandPrimitive.Item.displayName;

const CommandShortcut = ({ className, ...props }) => {
  return (
    /*#__PURE__*/
    _jsxDEV(
      "span",
      {
        className: cn("ml-auto text-xs tracking-widest text-muted-foreground", className),
        ...props,
      },
      void 0,
      false,
    )
  );
};
CommandShortcut.displayName = "CommandShortcut";

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};
