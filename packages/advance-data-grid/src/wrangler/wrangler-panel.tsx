"use client"

import { ChevronRightIcon, PencilIcon, Trash2Icon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  useOpenSection,
  useOperationList,
  useSearchFocus,
  useStepList,
  useSuggestions,
  useTableSummary,
} from "@/shared/wrangler/use-wrangler-panel"
import { useWrangler } from "@/shared/wrangler/wrangler-context"
import { Shares } from "@/wrangler/wrangler-facts"
import { WranglerOperationForm } from "@/wrangler/wrangler-operation-form"

function Section({
  title,
  note,
  closed = false,
  needed = false,
  className,
  children,
}: {
  title: string
  note?: string
  /** Starts closed. */
  closed?: boolean
  /** Opens it, and is true while it has to stay in view. */
  needed?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <details
      ref={useOpenSection(needed)}
      open={!closed}
      className={cn("group border-b border-border last:border-b-0", className)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-1 px-2 py-2 outline-none select-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
        <ChevronRightIcon
          aria-hidden="true"
          className="size-4 flex-none text-muted-foreground transition-transform group-open:rotate-90 rtl:rotate-180"
        />
        <h2 className="flex-1 text-sm font-medium">{title}</h2>
        {note ? <CountBadge>{note}</CountBadge> : null}
      </summary>
      {children}
    </details>
  )
}

function CountBadge({ children }: { children: ReactNode }) {
  return (
    <span className="flex-none rounded-sm bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">
      {children}
    </span>
  )
}

function TypeMark({ children }: { children: string }) {
  return (
    <span
      aria-hidden
      className="w-7 flex-none font-mono text-[10px] text-muted-foreground"
    >
      {children}
    </span>
  )
}

const itemClass =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-pressed:bg-accent"

function Summary() {
  const { text } = useWrangler()
  const { shape, quality, types, columns } = useTableSummary()
  return (
    <>
      <Section title={text.summary}>
        <div className="flex flex-col gap-4 px-3 pt-1 pb-3">
          <p className="rounded-md bg-muted/50 py-2 text-center font-medium tabular-nums">
            {shape}
          </p>
          <Shares shares={quality} />
          <dl className="flex flex-col gap-1 text-xs">
            {types.map(({ type, mark, label, count }) => (
              <div key={type} className="flex items-center gap-2">
                <TypeMark>{mark}</TypeMark>
                <dt className="flex-1">{label}</dt>
                <dd>
                  <CountBadge>{count}</CountBadge>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
      <Section title={text.columns} note={String(columns.length)} closed>
        <ul className="max-h-64 overflow-y-auto px-1 pb-2">
          {columns.map((column) => (
            <li key={column.name}>
              <button
                type="button"
                aria-pressed={column.selected}
                className={itemClass}
                onClick={column.select}
              >
                <TypeMark>{column.mark}</TypeMark>
                <span className="min-w-0 flex-1 truncate">{column.name}</span>
                {column.missing ? (
                  <span
                    title={column.missingLabel}
                    className="flex-none text-xs text-muted-foreground tabular-nums"
                  >
                    {column.missing}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}

function Suggestions() {
  const { text } = useWrangler()
  const suggestions = useSuggestions()
  return (
    <Section
      title={text.suggestions}
      note={suggestions.length ? String(suggestions.length) : undefined}
    >
      {suggestions.length ? (
        <ul className="max-h-56 overflow-y-auto px-1 pb-2">
          {suggestions.map(({ key, title, column, count, start }) => (
            <li key={key}>
              <button type="button" className={itemClass} onClick={start}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{title}</span>
                  {column === undefined ? null : (
                    <span className="block truncate text-xs text-muted-foreground">
                      {column}
                    </span>
                  )}
                </span>
                <CountBadge>{count}</CountBadge>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-3 pb-3 text-xs text-muted-foreground">
          {text.noSuggestions}
        </p>
      )}
    </Section>
  )
}

function OperationList() {
  const { text } = useWrangler()
  const { query, setQuery, categories, start } = useOperationList()
  return (
    <div className="flex flex-col gap-3 px-3 pt-1 pb-3">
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
    <Section title={text.operations} needed={draft !== undefined}>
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
  const { original, steps, clear } = useStepList()
  return (
    <Section
      title={text.steps}
      note={steps.length ? String(steps.length) : undefined}
      className="flex-none border-t @3xl:max-h-2/5 @3xl:overflow-y-auto"
    >
      <div className="px-2 pb-2">
        <div className="flex items-center gap-0.5">
          <button type="button" {...original} className={stepClass}>
            {text.originalData}
          </button>
          {clear ? (
            <Button variant="ghost" size="xs" onClick={clear}>
              {text.clearSteps}
            </Button>
          ) : null}
        </div>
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
  const { wrangler, text, readOnly } = useWrangler()
  return (
    <section
      aria-label={readOnly ? text.summary : text.panel}
      data-slot="data-wrangler-panel"
      className="h-2/5 flex-none overflow-y-auto border-b border-border text-sm @3xl:flex @3xl:h-auto @3xl:w-72 @3xl:flex-col @3xl:overflow-visible @3xl:border-e @3xl:border-b-0"
    >
      <div className="@3xl:min-h-0 @3xl:flex-1 @3xl:overflow-y-auto">
        <div hidden={wrangler.draft !== undefined}>
          <Summary />
          {readOnly ? null : <Suggestions />}
        </div>
        {readOnly ? null : <Operations />}
      </div>
      {readOnly ? null : <Steps />}
    </section>
  )
}
