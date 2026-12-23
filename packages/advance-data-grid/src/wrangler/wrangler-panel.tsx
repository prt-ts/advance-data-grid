"use client"

import { ChevronRightIcon, PencilIcon, Trash2Icon } from "lucide-react"
import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { paramsForColumn } from "@/wrangler/operations"
import { profileWranglerColumn, profileWranglerTable } from "@/wrangler/profile"
import { valueText, type WranglerColumn } from "@/wrangler/table"
import {
  formatNumber,
  formatPercent,
  useWrangler,
} from "@/wrangler/wrangler-context"
import { WranglerDistribution } from "@/wrangler/wrangler-distribution"
import { WranglerOperationForm } from "@/wrangler/wrangler-operation-form"

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group border-b border-border last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center gap-1 bg-muted/50 px-2 py-1.5 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
        <ChevronRightIcon
          aria-hidden="true"
          className="size-4 flex-none transition-transform group-open:rotate-90 rtl:rotate-180"
        />
        <h2 className="text-sm font-medium">{title}</h2>
      </summary>
      {children}
    </details>
  )
}

function Facts({ facts }: { facts: [label: string, value: ReactNode][] }) {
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

function TableSummary() {
  const { wrangler, text, locale } = useWrangler()
  const table = useDeferredValue(wrangler.table)
  const profile = useMemo(() => profileWranglerTable(table), [table])
  const cells = profile.rows * profile.columns
  const share = (count: number, whole: number) =>
    `${formatNumber(count, locale)} (${formatPercent(count, whole, locale)})`
  return (
    <Facts
      facts={[
        [text.rows, formatNumber(profile.rows, locale)],
        [text.columns, formatNumber(profile.columns, locale)],
        [text.missingCells, share(profile.missingCells, cells)],
        [text.rowsWithMissing, share(profile.rowsWithMissing, profile.rows)],
        [text.duplicateRows, share(profile.duplicateRows, profile.rows)],
      ]}
    />
  )
}

function ColumnSummary({ column }: { column: WranglerColumn }) {
  const { text, locale } = useWrangler()
  const profile = profileWranglerColumn(column)
  const { numbers } = profile
  const show = (value: unknown) =>
    typeof value === "number" ? formatNumber(value, locale) : valueText(value)
  const facts: [string, ReactNode][] = [
    [text.type, text.types[column.type]],
    [
      text.missing,
      `${show(profile.missing)} (${formatPercent(profile.missing, profile.count, locale)})`,
    ],
    [text.distinct, show(profile.distinct)],
  ]
  if (profile.min !== undefined) {
    facts.push([text.minimum, show(profile.min)])
    if (numbers) {
      facts.push(
        [text.lowerQuartile, show(numbers.lowerQuartile)],
        [text.median, show(numbers.median)],
        [text.upperQuartile, show(numbers.upperQuartile)]
      )
    }
    facts.push([text.maximum, show(profile.max)])
  }
  if (numbers) {
    facts.push([text.mean, show(numbers.mean)])
    if (numbers.standardDeviation !== null) {
      facts.push([text.standardDeviation, show(numbers.standardDeviation)])
    }
  }
  if (profile.text) {
    facts.push(
      [text.shortest, show(profile.text.shortest)],
      [text.longest, show(profile.text.longest)]
    )
  }
  return (
    <>
      <Facts facts={facts} />
      {profile.histogram ? (
        <WranglerDistribution column={column} className="h-16" />
      ) : null}
      {profile.top.length ? (
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-medium">{text.mostCommon}</h3>
          <Facts
            facts={profile.top.slice(0, 5).map((item) => [
              // a blank text would leave an empty label
              valueText(item.value).trim() || JSON.stringify(item.value),
              `${show(item.count)} (${formatPercent(item.count, profile.count, locale)})`,
            ])}
          />
        </div>
      ) : null}
    </>
  )
}

function Summary() {
  const { wrangler, text } = useWrangler()
  const id = useId()
  const { columns } = wrangler.table
  const column = columns.find((item) => item.name === wrangler.selectedColumn)
  return (
    <Section title={text.summary}>
      <div className="flex flex-col gap-3 p-3">
        <div className="flex items-center gap-2">
          <Label htmlFor={id}>{text.summaryOf}</Label>
          <NativeSelect
            id={id}
            size="sm"
            className="min-w-0 flex-1"
            // the index, so a column named "" can be chosen too
            value={column ? columns.indexOf(column) : ""}
            onChange={({ target }) =>
              wrangler.selectColumn(
                target.value === ""
                  ? null
                  : (columns[Number(target.value)]?.name ?? null)
              )
            }
          >
            <NativeSelectOption value="">{text.allData}</NativeSelectOption>
            {columns.map((item, index) => (
              <NativeSelectOption key={item.name} value={index}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        {column ? <ColumnSummary column={column} /> : <TableSummary />}
      </div>
    </Section>
  )
}

function OperationList() {
  const { wrangler, text } = useWrangler()
  const [query, setQuery] = useState("")
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = wrangler.operations.filter((operation) => {
    const searched =
      `${operation.label} ${operation.category} ${operation.description}`.toLowerCase()
    return words.every((word) => searched.includes(word))
  })
  const categories = [...new Set(matches.map((item) => item.category))]
  return (
    <div className="flex flex-col gap-3 p-3">
      <Input
        type="search"
        aria-label={text.searchOperations}
        placeholder={text.searchOperations}
        className="h-7"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {categories.map((category) => (
        <div key={category}>
          <h3 className="px-2 text-xs text-muted-foreground">{category}</h3>
          <ul>
            {matches
              .filter((operation) => operation.category === category)
              .map((operation) => (
                <li key={operation.id}>
                  <button
                    type="button"
                    title={operation.description}
                    className="w-full cursor-pointer rounded-md px-2 py-1 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    onClick={() => {
                      const column = wrangler.table.columns.find(
                        (item) => item.name === wrangler.selectedColumn
                      )
                      wrangler.startOperation(
                        operation.id,
                        column && paramsForColumn(operation, column)
                      )
                    }}
                  >
                    {operation.label}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
      {matches.length ? null : (
        <p className="text-muted-foreground">{text.noOperations}</p>
      )}
    </div>
  )
}

function Operations() {
  const { wrangler, text } = useWrangler()
  const { draft } = wrangler
  const contentRef = useRef<HTMLDivElement>(null)
  const open = draft !== undefined
  const wasOpen = useRef(open)
  useEffect(() => {
    // the form is gone, so give the keyboard somewhere to go on
    if (wasOpen.current && !open) {
      contentRef.current?.querySelector("input")?.focus()
    }
    wasOpen.current = open
  }, [open])
  return (
    <Section title={text.operations}>
      <div ref={contentRef}>
        {draft ? (
          <WranglerOperationForm
            key={`${draft.operation.id}-${draft.stepId}`}
            draft={draft}
          />
        ) : (
          <OperationList />
        )}
      </div>
    </Section>
  )
}

const stepClass =
  "min-w-0 flex-1 cursor-pointer rounded-md px-2 py-1 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-default disabled:hover:bg-transparent aria-pressed:bg-accent"

function Steps() {
  const { wrangler, text } = useWrangler()
  const { results, viewedStepId, viewStep, draft } = wrangler
  const toggle = (id: string) => viewStep(viewedStepId === id ? null : id)
  return (
    <Section title={text.steps}>
      <div className="p-2">
        <button
          type="button"
          aria-pressed={viewedStepId === "original"}
          disabled={!!draft}
          className={cn(stepClass, "w-full")}
          onClick={() => toggle("original")}
        >
          {text.originalData}
        </button>
        {results.length ? (
          <ol aria-label={text.steps}>
            {results.map(({ step, operation, error, skipped }, index) => {
              const label = operation?.describe(step.params) ?? step.operation
              return (
                <li
                  key={step.id}
                  className={cn(
                    "flex items-start gap-0.5 rounded-md",
                    draft?.stepId === step.id && "bg-accent"
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={viewedStepId === step.id}
                    disabled={!!draft || skipped || error !== undefined}
                    className={stepClass}
                    onClick={() => toggle(step.id)}
                  >
                    <span className="text-muted-foreground tabular-nums">
                      {index + 1}.
                    </span>{" "}
                    <span className="wrap-anywhere">{label}</span>
                    {error === undefined ? null : (
                      <span className="block text-xs text-destructive">
                        {error}
                      </span>
                    )}
                    {skipped ? (
                      <span className="block text-xs text-muted-foreground">
                        {text.stepSkipped}
                      </span>
                    ) : null}
                  </button>
                  {operation ? (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={text.editStep({ step: label })}
                      disabled={skipped}
                      onClick={() => wrangler.editStep(step.id)}
                    >
                      <PencilIcon aria-hidden="true" />
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={text.removeStep({ step: label })}
                    onClick={() => wrangler.removeStep(step.id)}
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="px-2 py-1 text-xs text-muted-foreground">
            {text.noSteps}
          </p>
        )}
      </div>
    </Section>
  )
}

export function WranglerPanel() {
  const { text } = useWrangler()
  return (
    <section
      aria-label={text.panel}
      data-slot="data-wrangler-panel"
      className="max-h-1/2 flex-none overflow-y-auto border-b border-border text-sm @3xl:max-h-none @3xl:w-72 @3xl:border-e @3xl:border-b-0"
    >
      <Summary />
      <Operations />
      <Steps />
    </section>
  )
}
