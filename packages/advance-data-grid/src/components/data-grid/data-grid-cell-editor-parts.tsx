"use client"

import {
  AlignLeftIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  StarIcon,
  XIcon,
} from "lucide-react"

import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import type { CellEditorParts } from "@/shared/cell-editors/parts"
import { cn } from "@/lib/utils"

const classes: ReturnType<CellEditorParts["useClasses"]> = {
  inlineInput:
    "h-full w-full min-w-0 [text-align:inherit] bg-transparent p-0 text-inherit outline-none placeholder:text-muted-foreground aria-invalid:text-destructive",
  inlineRow: "flex h-full w-full min-w-0 items-center gap-1",
  affix: "shrink-0 text-muted-foreground",
  colourSwatch:
    "size-5 shrink-0 cursor-pointer rounded-sm border border-border bg-transparent p-0",
  rating: "flex h-full items-center gap-0.5 outline-none",
  ratingStar: "cursor-pointer text-muted-foreground data-filled:text-primary",
  textarea:
    "min-h-20 w-72 max-w-full min-w-full resize rounded-md border border-border bg-background px-2 py-1 text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40",
  field:
    "h-8 w-full min-w-0 rounded-md border border-border bg-background px-2 text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive aria-invalid:text-destructive",
  hint: "text-xs text-muted-foreground",
  status: "px-2 text-xs text-muted-foreground empty:hidden",
  calendar: "flex flex-col gap-1",
  calendarHeader: "flex items-center justify-between gap-2",
  monthButton:
    "inline-flex size-7 items-center justify-center rounded-md hover:bg-muted",
  monthName: "font-medium",
  calendarTable: "w-full border-collapse text-center",
  weekday: "size-8 text-xs font-normal text-muted-foreground",
  day: "p-0",
  dayButton:
    "inline-flex size-8 items-center justify-center rounded-md tabular-nums outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60 data-outside:text-muted-foreground data-selected:bg-primary data-selected:text-primary-foreground",
  timeList: "flex max-h-48 flex-col overflow-y-auto",
  timeOption:
    "cursor-default rounded-md px-2 py-1 tabular-nums outline-none hover:bg-muted focus-visible:bg-muted aria-selected:bg-primary aria-selected:text-primary-foreground",
  optionList: "flex max-h-56 min-w-40 flex-col overflow-y-auto outline-none",
  option:
    "flex cursor-default items-center gap-2 rounded-md px-2 py-1 aria-selected:font-medium data-active:bg-muted data-active:outline-1 data-active:-outline-offset-1 data-active:outline-transparent",
  clearOption:
    "sticky bottom-0 mt-2 bg-popover text-muted-foreground shadow-[0_-4px_0_var(--color-popover)] before:absolute before:inset-x-0 before:-top-1 before:border-t before:border-border",
  tagBox:
    "flex max-w-80 min-w-full flex-wrap items-center gap-1 rounded-md border border-border bg-background p-1",
  tag: "inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs",
  tagRemove:
    "rounded-sm outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring/60",
  tagInput:
    "h-6 min-w-20 flex-1 bg-transparent px-1 text-foreground outline-none placeholder:text-muted-foreground",
}

/** What the shadcn Grid brings to the built-in Cell Editors. */
export const cellEditorParts: CellEditorParts = {
  useClasses: () => classes,
  Checkbox: ({ label, ...props }) => (
    <Checkbox tabIndex={-1} aria-label={label} {...props} />
  ),
  Switch: ({ label, ...props }) => (
    <Switch tabIndex={-1} aria-label={label} {...props} />
  ),
  Star: ({ filled }) => (
    <StarIcon className="size-4" fill={filled ? "currentColor" : "none"} />
  ),
  PreviousMonth: () => (
    <ChevronLeftIcon aria-hidden="true" className="size-4 rtl:rotate-180" />
  ),
  NextMonth: () => (
    <ChevronRightIcon aria-hidden="true" className="size-4 rtl:rotate-180" />
  ),
  Selected: ({ visible }) => (
    <CheckIcon
      aria-hidden="true"
      className={cn("size-4 shrink-0", !visible && "invisible")}
    />
  ),
  RemoveTag: () => <XIcon aria-hidden="true" className="size-3" />,
  Clear: () => <XIcon aria-hidden="true" className="size-4 shrink-0" />,
  icons: {
    options: <ChevronDownIcon />,
    date: <CalendarIcon />,
    time: <ClockIcon />,
    longText: <AlignLeftIcon />,
  },
}
