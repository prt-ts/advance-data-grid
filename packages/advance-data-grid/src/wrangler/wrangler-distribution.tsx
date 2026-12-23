"use client"

import { cn } from "@/lib/utils"
import { profileWranglerColumn } from "@/wrangler/profile"
import { dateText, valueText, type WranglerColumn } from "@/wrangler/table"
import { formatNumber, useWrangler } from "@/wrangler/wrangler-context"

interface Bar {
  label: string
  count: number
}

function useBars(column: WranglerColumn, limit: number): Bar[] {
  const { text, locale } = useWrangler()
  const profile = profileWranglerColumn(column)
  if (profile.histogram) {
    const edge = (value: number) =>
      column.type === "date"
        ? dateText(new Date(value)).slice(0, 10)
        : formatNumber(value, locale)
    return profile.histogram.map((bin) => ({
      label:
        bin.from === bin.to
          ? edge(bin.from)
          : `${edge(bin.from)} – ${edge(bin.to)}`,
      count: bin.count,
    }))
  }
  const top = profile.top.slice(0, limit)
  const others =
    profile.count -
    profile.missing -
    top.reduce((sum, item) => sum + item.count, 0)
  return [
    ...top.map((item) => ({ label: valueText(item.value), count: item.count })),
    ...(others > 0 ? [{ label: text.otherValues, count: others }] : []),
  ]
}

/** A histogram for numbers and dates, or bars of the most common values. */
export function WranglerDistribution({
  column,
  limit = 5,
  className,
}: {
  column: WranglerColumn
  limit?: number
  className?: string
}) {
  const { text, locale } = useWrangler()
  const bars = useBars(column, limit)
  const highest = Math.max(1, ...bars.map((bar) => bar.count))
  const describe = (bar: Bar) =>
    text.distributionBar({
      value: bar.label,
      count: formatNumber(bar.count, locale),
    })
  if (!bars.length) return <div className={className} />
  return (
    <div
      role="img"
      aria-label={`${text.distribution({ column: column.name })}. ${bars.map(describe).join("; ")}`}
      data-slot="data-wrangler-distribution"
      className={cn("flex items-end gap-px", className)}
    >
      {bars.map((bar, index) => (
        <span
          key={index}
          title={describe(bar)}
          className="flex h-full min-w-0 flex-1 items-end"
        >
          <span
            className="w-full rounded-t-[2px] bg-primary/60 hover:bg-primary"
            style={{
              height: `${(bar.count / highest) * 100}%`,
              minHeight: bar.count ? 1 : 0,
            }}
          />
        </span>
      ))}
    </div>
  )
}
