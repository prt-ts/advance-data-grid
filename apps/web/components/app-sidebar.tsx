"use client"

import {
  ChartColumnIcon,
  ChevronRightIcon,
  Columns3Icon,
  FilterIcon,
  FolderTreeIcon,
  Grid2x2Icon,
  LanguagesIcon,
  PencilIcon,
  Rows3Icon,
  ServerIcon,
  SparklesIcon,
  SquareDashedMousePointerIcon,
  TableIcon,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { useId } from "react"

import { ThemeToggle } from "@/components/theme-toggle"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import type { ExampleGroup } from "@/examples/registry"
import { useExampleNav } from "@/hooks/use-example-nav"

const groupIcons: Record<ExampleGroup, LucideIcon> = {
  Basics: TableIcon,
  "Data cleaning": SparklesIcon,
  Columns: Columns3Icon,
  Rows: Rows3Icon,
  Cells: Grid2x2Icon,
  "Sorting and filtering": FilterIcon,
  "Selection and ranges": SquareDashedMousePointerIcon,
  Editing: PencilIcon,
  "Grouping and pivot": FolderTreeIcon,
  "Server data": ServerIcon,
  "Export and charts": ChartColumnIcon,
  "Layout and language": LanguagesIcon,
}

export function AppSidebar() {
  const { setOpenMobile } = useSidebar()
  const filterId = useId()
  const {
    query,
    setQuery,
    groups,
    toggleGroup,
    openFirstMatch,
    currentSlug,
    currentGroup,
  } = useExampleNav("/examples", () => setOpenMobile(false))

  return (
    <Sidebar>
      <aside aria-label="Playground" className="flex min-h-0 flex-1 flex-col">
        <SidebarHeader>
          <Link
            href="/"
            onClick={() => setOpenMobile(false)}
            className="rounded-md px-2 py-1 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
          >
            @prt-ts/advance-data-grid
          </Link>
          <label htmlFor={filterId} className="sr-only">
            Filter examples
          </label>
          <SidebarInput
            id={filterId}
            type="search"
            placeholder="Filter examples…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && openFirstMatch()) {
                event.preventDefault()
              }
            }}
          />
        </SidebarHeader>
        <SidebarContent>
          <nav aria-label="Examples">
            {groups.map(({ group, open, examples }) => {
              const Icon = groupIcons[group]
              return (
                <Collapsible
                  key={group}
                  open={open}
                  onOpenChange={(open) => toggleGroup(group, open)}
                >
                  <SidebarGroup className="py-0.5">
                    <SidebarGroupLabel
                      render={<CollapsibleTrigger />}
                      // a closed group still shows that the current example is in it
                      data-current={
                        (!open && group === currentGroup) || undefined
                      }
                      className="w-full cursor-pointer gap-2 px-2 text-sm font-semibold text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-current:bg-sidebar-accent"
                    >
                      <Icon aria-hidden className="text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate text-start">
                        {group}
                      </span>
                      <span
                        aria-hidden
                        className="text-xs font-normal text-muted-foreground tabular-nums"
                      >
                        {examples.length}
                      </span>
                      <ChevronRightIcon
                        aria-hidden
                        className="text-muted-foreground transition-transform in-aria-expanded:rotate-90"
                      />
                    </SidebarGroupLabel>
                    <CollapsibleContent>
                      <SidebarGroupContent>
                        <SidebarMenuSub className="ms-4 me-0 gap-0.5 ps-2 pe-0">
                          {examples.map((example) => {
                            const href = `/examples/${example.slug}`
                            const active = example.slug === currentSlug
                            return (
                              <SidebarMenuSubItem key={example.slug}>
                                <SidebarMenuSubButton
                                  isActive={active}
                                  className="text-muted-foreground data-active:font-medium"
                                  render={
                                    <Link
                                      href={href}
                                      aria-current={active ? "page" : undefined}
                                      onClick={() => setOpenMobile(false)}
                                    />
                                  }
                                >
                                  <span>{example.title}</span>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            )
                          })}
                        </SidebarMenuSub>
                      </SidebarGroupContent>
                    </CollapsibleContent>
                  </SidebarGroup>
                </Collapsible>
              )
            })}
            {groups.length === 0 && (
              <p className="px-4 py-2 text-sm text-muted-foreground">
                No examples match “{query.trim()}”.
              </p>
            )}
          </nav>
        </SidebarContent>
        <SidebarFooter>
          <ThemeToggle />
        </SidebarFooter>
      </aside>
      <SidebarRail />
    </Sidebar>
  )
}
