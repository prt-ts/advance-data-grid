"use client"

import { ChevronRightIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useId, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import type { WranglerColumn } from "@/shared/wrangler/table"
import {
  useColumnFacts,
  useOperationList,
  useSearchFocus,
  useStepList,
  useSummaryChoice,
  useTableFacts,
  type WranglerFact,
} from "@/shared/wrangler/use-wrangler-panel"
import { useWrangler } from "@/shared/wrangler/wrangler-context"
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

function Facts({ facts }: { facts: WranglerFact[] }) {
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
  return <Facts facts={useTableFacts()} />
}

function ColumnSummary({ column }: { column: WranglerColumn }) {
  const { text } = useWrangler()
  const { facts, mostCommon, hasHistogram } = useColumnFacts(column)
  return (
    <>
      <Facts facts={facts} />
      {hasHistogram ? (
        <WranglerDistribution column={column} className="h-16" />
      ) : null}
      {mostCommon.length ? (
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-medium">{text.mostCommon}</h3>
          <Facts facts={mostCommon} />
        </div>
      ) : null}
    </>
  )
}

function Summary() {
  const { text } = useWrangler()
  const id = useId()
  const { column, value, onChange, options } = useSummaryChoice()
  return (
    <Section title={text.summary}>
      <div className="flex flex-col gap-3 p-3">
        <div className="flex items-center gap-2">
          <Label htmlFor={id}>{text.summaryOf}</Label>
          <NativeSelect
            id={id}
            size="sm"
            className="min-w-0 flex-1"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          >
            {options.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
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
  const { text } = useWrangler()
  const { query, setQuery, categories, start } = useOperationList()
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
      {categories.map(({ category, operations }) => (
        <div key={category}>
          <h3 className="px-2 text-xs text-muted-foreground">{category}</h3>
          <ul>
            {operations.map((operation) => (
              <li key={operation.id}>
                <button
                  type="button"
                  title={operation.description}
                  className="w-full cursor-pointer rounded-md px-2 py-1 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  onClick={() => start(operation)}
                >
                  {operation.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {categories.length ? null : (
        <p className="text-muted-foreground">{text.noOperations}</p>
      )}
    </div>
  )
}

function Operations() {
  const { wrangler, text } = useWrangler()
  const { draft } = wrangler
  return (
    <Section title={text.operations}>
      <div ref={useSearchFocus()}>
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
  const { text } = useWrangler()
  const { original, steps } = useStepList()
  return (
    <Section title={text.steps}>
      <div className="p-2">
        <button type="button" {...original} className={cn(stepClass, "w-full")}>
          {text.originalData}
        </button>
        {steps.length ? (
          <ol aria-label={text.steps}>
            {steps.map((step) => (
              <li
                key={step.id}
                className={cn(
                  "flex items-start gap-0.5 rounded-md",
                  step.editing && "bg-accent"
                )}
              >
                <button type="button" {...step.viewProps} className={stepClass}>
                  <span className="text-muted-foreground tabular-nums">
                    {step.number}.
                  </span>{" "}
                  <span className="wrap-anywhere">{step.label}</span>
                  {step.error === undefined ? null : (
                    <span className="block text-xs text-destructive">
                      {step.error}
                    </span>
                  )}
                  {step.skipped ? (
                    <span className="block text-xs text-muted-foreground">
                      {text.stepSkipped}
                    </span>
                  ) : null}
                </button>
                {step.edit ? (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={text.editStep({ step: step.label })}
                    disabled={step.skipped}
                    onClick={step.edit}
                  >
                    <PencilIcon aria-hidden="true" />
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={text.removeStep({ step: step.label })}
                  onClick={step.remove}
                >
                  <Trash2Icon aria-hidden="true" />
                </Button>
              </li>
            ))}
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
