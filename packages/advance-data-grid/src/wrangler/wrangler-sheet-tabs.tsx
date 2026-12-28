"use client"

import { EllipsisIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  useSheetTabs,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"

/** The tabs of the sheets, under every level, with what can be done with the shown one. */
export function WranglerSheetTabs({
  getMenuItems,
}: {
  getMenuItems: DataWranglerProps["sheetMenuItems"]
}) {
  const { label, active, select, tabs, menu, removal } =
    useSheetTabs(getMenuItems)
  if (!tabs.length && !menu) return null
  return (
    <div className="flex flex-none items-center gap-1 overflow-x-auto border-t border-border bg-muted/50 px-2 py-1">
      {tabs.length ? (
        <Tabs value={active} onValueChange={(value) => select(String(value))}>
          <TabsList aria-label={label}>
            {tabs.map(({ name, count, changed, props }) => (
              <TabsTrigger key={props.id} {...props}>
                {name}
                <span
                  aria-hidden
                  className="text-xs text-muted-foreground tabular-nums"
                >
                  {count}
                </span>
                {changed ? (
                  <span
                    aria-hidden
                    className="size-1.5 flex-none rounded-full bg-primary"
                  />
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}
      {menu ? (
        <DropdownMenu open={menu.open} onOpenChange={menu.setOpen}>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-xs"
                title={menu.label}
                aria-label={menu.label}
              />
            }
          >
            <EllipsisIcon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-auto">
            {menu.items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                disabled={item.disabled}
                onClick={item.onSelect}
              >
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {removal ? (
        <Button
          variant="ghost"
          size="icon-xs"
          title={removal.label}
          aria-label={removal.label}
          onClick={removal.remove}
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  )
}
