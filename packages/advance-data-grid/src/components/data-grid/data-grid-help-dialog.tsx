"use client"

import { AppWindowIcon, PanelRightIcon, SearchIcon, XIcon } from "lucide-react"
import { Fragment } from "react"

import type { DataGridHelpSection } from "@/headless/help-feature"
import { getHelpKeys } from "@/shared/help/help-keys"
import { useHelp } from "@/shared/help/use-help"
import type { HelpDialogProps, HelpPanelProps } from "@/shared/use-help-open"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

/** The Help popup: topics on the left, the chosen one on the right. */
export default function DataGridHelpDialog({
  grid,
  open,
  opened,
  reading,
  onDock,
}: HelpDialogProps) {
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
        <PopupContent
          key={opened}
          grid={grid}
          reading={reading}
          onDock={onDock}
        />
      </DialogContent>
    </Dialog>
  )
}

function PopupContent({
  grid,
  reading,
  onDock,
}: Pick<HelpDialogProps, "grid" | "reading" | "onDock">) {
  const help = useHelp(grid, reading)
  const { text, topics, panelId } = help
  return (
    <>
      <div className="flex flex-none items-center gap-3 border-b border-border px-4 py-3">
        <DialogTitle>{text.help}</DialogTitle>
        <HelpSearch help={help} className="ms-auto w-56 max-w-[50%]" />
        <div className="flex flex-none items-center gap-1">
          {onDock ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={text.helpToSidePanel}
              title={text.helpToSidePanel}
              onClick={() => onDock(help.reading)}
            >
              <PanelRightIcon aria-hidden className="rtl:-scale-x-100" />
            </Button>
          ) : null}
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
        <HelpText help={help} className="p-5" />
      </div>
    </>
  )
}

/** Help inside the side panel, beside the Grid: one column, with the topics in a list box. */
export function DataGridHelpPanel({
  grid,
  reading,
  onUndock,
  onClose,
}: HelpPanelProps) {
  const help = useHelp(grid, reading)
  const { text, query, topics, panelId } = help
  return (
    <div data-slot="data-grid-side-help" className="flex flex-1 flex-col">
      <div className="flex flex-none flex-col gap-2 border-b border-border p-3">
        <div className="flex items-center gap-1">
          {/* the side panel has the real heading */}
          <span aria-hidden className="me-auto text-base font-medium">
            {text.help}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={text.helpToPopup}
            title={text.helpToPopup}
            onClick={() => onUndock(help.reading)}
          >
            <AppWindowIcon aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={text.helpClose}
            onClick={onClose}
          >
            <XIcon aria-hidden />
          </Button>
        </div>
        <HelpSearch help={help} />
        {query.trim() ? null : (
          <NativeSelect
            aria-label={text.helpTopics}
            aria-controls={panelId}
            className="w-full"
            value={help.reading.topic}
            onChange={(event) =>
              topics.find(({ id }) => id === event.target.value)?.choose()
            }
          >
            {topics.map(({ id, title }) => (
              <NativeSelectOption key={id} value={id}>
                {title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
      </div>
      {/* in a low Grid the whole panel scrolls instead */}
      <HelpText help={help} className="min-h-40 basis-0 p-4" />
    </div>
  )
}

type Help = ReturnType<typeof useHelp>

function HelpSearch({
  help: { text, query, setQuery, panelId },
  className,
}: {
  help: Help
  className?: string
}) {
  return (
    <div className={cn("relative", className)}>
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
  )
}

function HelpText({
  help: { text, shown, panelId },
  className,
}: {
  help: Help
  className?: string
}) {
  return (
    <div
      id={panelId}
      // scrolls with the keyboard, and starts at the top for each topic
      key={shown.map(({ id }) => id).join()}
      tabIndex={0}
      role="region"
      aria-label={shown.length === 1 ? shown[0]!.title : text.help}
      // relative: holds the hidden key names, which would scroll the popup
      className={cn(
        "relative min-h-0 min-w-0 flex-1 overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className
      )}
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
