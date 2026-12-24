"use client"

import { cn } from "@/lib/utils"
import type { WranglerColumn } from "@/shared/wrangler/table"
import { useDistribution } from "@/shared/wrangler/use-distribution"

/** A histogram for numbers and dates, or bars of the most common values. */
export function WranglerDistribution({
  column,
  limit,
  className,
}: {
  column: WranglerColumn
  limit?: number
  className?: string
}) {
  const { chartProps, bars } = useDistribution(column, limit)
  if (!bars.length) return <div className={className} />
  return (
    <div {...chartProps} className={cn("flex items-end gap-px", className)}>
      {bars.map(({ title, style }, index) => (
        <span
          key={index}
          title={title}
          className="flex h-full min-w-0 flex-1 items-end"
        >
          <span
            className="w-full rounded-t-[2px] bg-primary/60 hover:bg-primary"
            style={style}
          />
        </span>
      ))}
    </div>
  )
}
