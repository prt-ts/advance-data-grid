"use client"

import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronRightIcon,
  CopyPlusIcon,
} from "lucide-react"
import { Fragment } from "react"

import { Button } from "@/components/ui/button"
import type { WranglerNestedModel } from "@/shared/wrangler/use-wrangler-nested"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

/** The way to the opened object or list, and to the ones above and below it. */
export function WranglerPath({ nested }: { nested: WranglerNestedModel }) {
  const { text, rootName } = useWrangler()
  const { levels, goTo, previous, next, openAsSheet } = nested
  return (
    <div
      data-slot="data-wrangler-path"
      className="flex flex-none flex-wrap items-center gap-1 border-b border-border bg-muted/50 px-2 py-1"
    >
      <nav
        aria-label={text.nestedPath}
        className="flex min-w-0 flex-wrap items-center gap-1"
      >
        {[rootName, ...levels.map((level) => level.name)].map((name, depth) => (
          <Fragment key={depth}>
            {depth ? (
              <ChevronRightIcon
                aria-hidden
                className="size-3 flex-none text-muted-foreground rtl:rotate-180"
              />
            ) : null}
            {depth === levels.length ? (
              <span
                aria-current="page"
                // says where Previous and Next went
                aria-live="polite"
                className="truncate px-2 text-xs font-medium"
              >
                {name}
              </span>
            ) : (
              <Button variant="ghost" size="xs" onClick={() => goTo(depth)}>
                {name}
              </Button>
            )}
          </Fragment>
        ))}
      </nav>
      <div className="ms-auto flex items-center gap-1">
        {[
          { label: text.previousNested, go: previous, Icon: ArrowUpIcon },
          { label: text.nextNested, go: next, Icon: ArrowDownIcon },
        ].map(({ label, go, Icon }) => (
          <Button
            key={label}
            variant="ghost"
            size="icon-xs"
            title={label}
            aria-label={label}
            // keeps focus at the last one
            aria-disabled={!go}
            className="aria-disabled:cursor-default aria-disabled:opacity-50"
            onClick={go}
          >
            <Icon aria-hidden="true" />
          </Button>
        ))}
        {openAsSheet ? (
          <Button variant="ghost" size="xs" onClick={openAsSheet}>
            <CopyPlusIcon aria-hidden="true" />
            {text.nestedSheet}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
