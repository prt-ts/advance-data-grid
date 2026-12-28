import {
  profileWranglerColumn,
  topShownValues,
} from "@/shared/wrangler/profile"
import {
  dateText,
  valueText,
  type WranglerColumn,
} from "@/shared/wrangler/table"
import { formatNumber, useWrangler } from "@/shared/wrangler/wrangler-context"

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
  const top = topShownValues(column).slice(0, limit)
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
export function useDistribution(column: WranglerColumn, limit = 5) {
  const { text, locale } = useWrangler()
  const bars = useBars(column, limit)
  const highest = Math.max(1, ...bars.map((bar) => bar.count))
  const titles = bars.map((bar) =>
    text.distributionBar({
      value: bar.label,
      count: formatNumber(bar.count, locale),
    })
  )
  return {
    chartProps: {
      role: "img",
      "aria-label": `${text.distribution({ column: column.name })}. ${titles.join("; ")}`,
      "data-slot": "data-wrangler-distribution",
    },
    bars: bars.map((bar, index) => ({
      title: titles[index],
      style: {
        height: `${(bar.count / highest) * 100}%`,
        minHeight: bar.count ? 1 : 0,
      },
    })),
  }
}
