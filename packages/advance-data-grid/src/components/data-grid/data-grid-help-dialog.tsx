"use client"

import { SearchIcon, XIcon } from "lucide-react"
import { Fragment } from "react"

import type { DataGridHelpSection } from "@/headless/help-feature"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import { getHelpKeys } from "@/shared/help/help-keys"
import { useHelp } from "@/shared/help/use-help"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** The Help popup: topics on the left, the chosen one on the right. */
export default function DataGridHelpDialog({
  grid,
  open,
  opened,
}: {
  grid: AnyDataGrid
  open: boolean
  /** How many times it has opened: each time starts afresh. */
  opened: number
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) grid.closeHelp()
      }}
    >
      <DialogContent
        data-slot="data-grid-help"
        dir={grid.getDirection()}
        className="flex h-[min(36rem,calc(100dvh-2rem))] flex-col overflow-hidden sm:max-w-3xl"
      >
        <HelpContent key={opened} grid={grid} />
      </DialogContent>
    </Dialog>
  )
}

function HelpContent({ grid }: { grid: AnyDataGrid }) {
  const { text, query, setQuery, topics, shown, panelId } = useHelp(grid)
  return (
    <>
      <div className="flex flex-none items-center gap-3 border-b border-border px-4 py-3">
        <DialogTitle>{text.help}</DialogTitle>
        <div className="relative ms-auto w-56 max-w-[50%]">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute start-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={text.helpSearch}
            aria-controls={panelId}
            placeholder={text.helpSearch}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="ps-8"
          />
        </div>
        <DialogClose
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={text.helpClose}
            />
          }
        >
          <XIcon aria-hidden />
        </DialogClose>
      </div>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav
          aria-label={text.helpTopics}
          className="flex flex-none gap-0.5 overflow-auto border-b border-border bg-muted/50 p-2 sm:w-52 sm:flex-col sm:border-e sm:border-b-0"
        >
          {topics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              aria-current={topic.current || undefined}
              aria-controls={panelId}
              onClick={topic.choose}
              className="flex-none cursor-pointer rounded-md px-2.5 py-1.5 text-start text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-background aria-[current=true]:font-medium aria-[current=true]:text-foreground aria-[current=true]:shadow-xs"
            >
              {topic.title}
            </button>
          ))}
        </nav>
        <div
          id={panelId}
          // scrolls with the keyboard, and starts at the top for each topic
          key={shown.map(({ id }) => id).join()}
          tabIndex={0}
          role="region"
          aria-label={shown.length === 1 ? shown[0]!.title : text.help}
          // relative: holds the hidden key names, which would scroll the popup
          className="relative min-h-0 min-w-0 flex-1 overflow-y-auto p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <div role="status" className="text-muted-foreground">
            {shown.length ? null : text.helpNoMatches}
          </div>
          {shown.map((topic, index) => (
            <div key={topic.id} className={cn(index > 0 && "mt-6")}>
              <h3 className="text-base font-medium">{topic.title}</h3>
              {topic.sections.map((section) => (
                <HelpSection
                  key={section.id}
                  section={section}
                  or={text.helpKeysOr}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function HelpSection({
  section: { title, tips, shortcuts, content },
  or,
}: {
  section: DataGridHelpSection
  or: string
}) {
  return (
    <section className="mt-4">
      <h4 className="font-medium">{title}</h4>
      {tips?.length ? (
        <ul className="mt-1.5 list-disc space-y-1 ps-5 text-muted-foreground">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      ) : null}
      {shortcuts?.length ? (
        <dl className="mt-1.5 divide-y divide-border">
          {shortcuts.map(({ label, keys }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 py-1.5"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="flex flex-wrap items-center justify-end gap-1.5">
                {keys.map((combination, index) => (
                  <Fragment key={combination}>
                    {index > 0 ? (
                      <span className="text-xs text-muted-foreground">
                        {or}
                      </span>
                    ) : null}
                    <Keys keys={combination} />
                  </Fragment>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {content == null ? null : <div className="mt-1.5">{content}</div>}
    </section>
  )
}

function Keys({ keys }: { keys: string }) {
  return (
    <span dir="ltr" className="inline-flex gap-1">
      {getHelpKeys(keys).map(({ text, name }) => (
        <kbd
          key={text}
          className="inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-border bg-muted px-1.5 font-sans text-xs whitespace-nowrap text-foreground"
        >
          {name ? (
            <>
              <span aria-hidden>{text}</span>
              <span className="sr-only">{name}</span>
            </>
          ) : (
            text
          )}
        </kbd>
      ))}
    </span>
  )
}
