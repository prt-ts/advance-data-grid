"use client"

import { ChevronRightIcon } from "lucide-react"
import { Fragment } from "react"

import { DataGrid } from "@/components/data-grid/data-grid"
import { Button } from "@/components/ui/button"
import { inert } from "@/lib/inert"
import { cn } from "@/lib/utils"
import {
  useNestedGrid,
  type WranglerNestedModel,
} from "@/shared/wrangler/use-wrangler-nested"
import { useWrangler } from "@/shared/wrangler/wrangler-context"
import { renderContent } from "@/wrangler/wrangler-grid"

function NestedGrid({ value, label }: { value: object; label: string }) {
  const { data, columns } = useNestedGrid(value, renderContent)
  return (
    <DataGrid
      aria-label={label}
      data={data}
      columns={columns}
      className="h-full rounded-none border-0"
      animate={false}
    />
  )
}

/** The open objects and lists, over the wrangler; only for viewing. */
export function WranglerNested({ nested }: { nested: WranglerNestedModel }) {
  const { text, sheetName } = useWrangler()
  const { levels, goTo, containerRef } = nested
  return (
    <div
      ref={containerRef}
      data-slot="data-wrangler-nested"
      className="absolute inset-0 flex flex-col bg-background"
    >
      <nav
        aria-label={text.nestedPath}
        className="flex flex-none flex-wrap items-center gap-1 border-b border-border bg-muted/50 px-2 py-1"
      >
        {[sheetName, ...levels.map((level) => level.name)].map(
          (name, depth) => (
            <Fragment key={depth}>
              {depth ? (
                <ChevronRightIcon
                  aria-hidden
                  className="size-3 flex-none text-muted-foreground rtl:rotate-180"
                />
              ) : null}
              <Button
                variant="ghost"
                size="xs"
                aria-current={depth === levels.length ? "page" : undefined}
                onClick={() => goTo(depth)}
              >
                {name}
              </Button>
            </Fragment>
          )
        )}
      </nav>
      <div className="relative min-h-0 flex-1">
        {levels.map((level, index) => {
          const hidden = index < levels.length - 1
          return (
            // kept while a deeper one is open, so it comes back as it was
            <div
              key={index}
              data-level={index + 1}
              inert={hidden ? inert : undefined}
              className={cn("absolute inset-0", hidden && "invisible")}
            >
              <NestedGrid value={level.value} label={level.name} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
