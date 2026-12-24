"use client"

import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  ReplaceIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useColumnAnalysis } from "@/shared/wrangler/use-wrangler-panel"
import { useWrangler } from "@/shared/wrangler/wrangler-context"
import { WranglerDistribution } from "@/wrangler/wrangler-distribution"
import { Facts } from "@/wrangler/wrangler-facts"

const actionIcons = {
  sortAscending: ArrowUpIcon,
  sortDescending: ArrowDownIcon,
  rename: PencilIcon,
  changeType: ReplaceIcon,
  remove: Trash2Icon,
}

const headingClass = "text-xs font-medium text-muted-foreground"

/** The chosen column in depth: counts, statistics, distribution and most common values. */
export function WranglerAnalysis() {
  const { text } = useWrangler()
  const analysis = useColumnAnalysis()
  if (!analysis) return null
  const { column, previous, next, cards, statistics, range, topValues } =
    analysis
  return (
    <section
      aria-label={analysis.title}
      data-slot="data-wrangler-analysis"
      className="flex h-2/5 flex-none flex-col border-t border-border text-sm @3xl:h-auto @3xl:w-72 @3xl:border-s @3xl:border-t-0"
    >
      <div className="flex flex-none items-center gap-0.5 border-b border-border px-2 py-1.5">
        <h2 className="min-w-0 flex-1 truncate px-1 font-medium" dir="auto">
          {column.name}
        </h2>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={text.previousColumn}
          disabled={!previous}
          onClick={previous}
        >
          <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={text.nextColumn}
          disabled={!next}
          onClick={next}
        >
          <ChevronRightIcon aria-hidden="true" className="rtl:rotate-180" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={text.closeAnalysis}
          onClick={analysis.close}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
        <div className="flex items-center gap-2">
          <span className="flex-1 text-xs text-muted-foreground">
            <span aria-hidden className="font-mono text-[10px]">
              {analysis.typeMark}
            </span>{" "}
            {analysis.typeName}
          </span>
          {analysis.actions.map(({ id, label, run }) => {
            const Icon = actionIcons[id]
            return (
              <Button
                key={id}
                variant="ghost"
                size="icon-xs"
                title={label}
                aria-label={label}
                onClick={run}
              >
                <Icon aria-hidden="true" />
              </Button>
            )
          })}
        </div>
        <dl className="grid grid-cols-2 gap-2">
          {cards.map(([label, value]) => (
            <div key={label} className="rounded-md bg-muted/50 px-2.5 py-2">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="truncate font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {range ? (
          <div className="flex flex-col gap-1.5">
            <h3 className={headingClass}>{text.distributionTitle}</h3>
            <WranglerDistribution column={column} className="h-24" />
            <div
              aria-hidden
              className="flex justify-between gap-2 border-t border-border pt-1 text-[10px] text-muted-foreground tabular-nums"
            >
              <span>{range[0]}</span>
              <span>{range[1]}</span>
            </div>
          </div>
        ) : null}
        {statistics.length ? (
          <div className="flex flex-col gap-1.5">
            <h3 className={headingClass}>{text.statistics}</h3>
            <Facts facts={statistics} />
          </div>
        ) : null}
        {topValues.length ? (
          <div className="flex flex-col gap-1.5">
            <h3 className={headingClass}>{text.mostCommon}</h3>
            <ul className="flex flex-col gap-1">
              {topValues.map(
                ({ label, value, percent, keepLabel, keep }, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      title={keep ? keepLabel : undefined}
                      disabled={!keep}
                      className={cn(
                        "relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-sm px-2 py-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                        keep && "cursor-pointer hover:bg-accent"
                      )}
                      onClick={keep}
                    >
                      <span
                        aria-hidden
                        className="absolute inset-x-[0_auto] inset-y-0 bg-primary/15"
                        style={{ width: `${percent}%` }}
                      />
                      <span className="relative truncate" dir="auto">
                        {label}
                      </span>
                      <span className="relative flex-none text-muted-foreground tabular-nums">
                        {value}
                      </span>
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  )
}
