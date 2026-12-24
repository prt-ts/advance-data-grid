"use client"

import type {
  WranglerFact,
  WranglerShare,
} from "@/shared/wrangler/use-wrangler-panel"

export function Facts({ facts }: { facts: WranglerFact[] }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs">
      {facts.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="max-w-36 truncate text-end tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Shares of the data as bars. */
export function Shares({ shares }: { shares: WranglerShare[] }) {
  return (
    <dl className="flex flex-col gap-2.5 text-xs">
      {shares.map(({ label, value, percent }) => (
        <div key={label} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-end tabular-nums">{value}</dd>
          <dd
            aria-hidden
            className="col-span-2 h-1 overflow-hidden rounded-full bg-primary/15"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${percent}%`, minWidth: percent ? 2 : 0 }}
            />
          </dd>
        </div>
      ))}
    </dl>
  )
}
