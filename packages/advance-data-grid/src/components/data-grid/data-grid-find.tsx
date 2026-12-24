"use client"

import { ChevronDownIcon, ChevronUpIcon, SearchIcon, XIcon } from "lucide-react"
import type { ComponentProps } from "react"

import { useFind } from "@/shared/use-find"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { forwardRef } from "@/lib/forward-ref"

export interface DataGridFindProps extends ComponentProps<"div"> {
  /** Milliseconds to wait after typing before matches update. */
  debounceMs?: number
}

/** The find bar that Ctrl/Cmd+F opens in the grid: highlights matches and steps through them. */
export const DataGridFind = forwardRef(function DataGridFind({
  debounceMs = 150,
  className,
  ...props
}: DataGridFindProps) {
  const find = useFind(debounceMs)
  if (!find.open) return null

  return (
    <div
      role="search"
      aria-label={find.label}
      data-slot="data-grid-find"
      className={cn("mb-2 flex items-center gap-1", className)}
      {...props}
    >
      <div className="relative w-full max-w-xs">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground rtl:right-2.5 rtl:left-auto"
        />
        <Input
          {...find.inputProps}
          type="search"
          className="ps-8"
          onChange={(event) => find.setText(event.target.value)}
        />
      </div>
      <span
        aria-live="polite"
        aria-atomic
        data-slot="data-grid-find-status"
        className="min-w-20 px-1 text-sm whitespace-nowrap text-muted-foreground tabular-nums"
      >
        {find.status}
      </span>
      <Button type="button" variant="ghost" size="icon-sm" {...find.previous}>
        <ChevronUpIcon aria-hidden="true" />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" {...find.next}>
        <ChevronDownIcon aria-hidden="true" />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" {...find.close}>
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  )
})
