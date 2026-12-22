"use client"

import { ChevronRightIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useId, useState } from "react"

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
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { examplesByGroup, type Example } from "@/examples/registry"

function matches(example: Example, query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [example.title, example.description, example.group].some((text) =>
    text.toLowerCase().includes(needle)
  )
}

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { setOpenMobile } = useSidebar()
  const filterId = useId()
  const [query, setQuery] = useState("")
  const [closedGroups, setClosedGroups] = useState<ReadonlySet<string>>(
    () => new Set()
  )

  const groups = examplesByGroup()
    .map(({ group, examples }) => ({
      group,
      examples: examples.filter((example) => matches(example, query)),
    }))
    .filter(({ examples }) => examples.length > 0)
  const filtering = query.trim() !== ""

  function go(href: string) {
    setOpenMobile(false)
    router.push(href)
  }

  function toggleGroup(group: string, open: boolean) {
    setClosedGroups((closed) => {
      const next = new Set(closed)
      if (open) next.delete(group)
      else next.add(group)
      return next
    })
  }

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
              const first = groups[0]?.examples[0]
              if (event.key === "Enter" && filtering && first) {
                event.preventDefault()
                go(`/examples/${first.slug}`)
              }
            }}
          />
        </SidebarHeader>
        <SidebarContent>
          <nav aria-label="Examples">
            {groups.map(({ group, examples }) => (
              <Collapsible
                key={group}
                open={filtering || !closedGroups.has(group)}
                onOpenChange={(open) => toggleGroup(group, open)}
              >
                <SidebarGroup className="py-0.5">
                  <SidebarGroupLabel
                    render={<CollapsibleTrigger />}
                    className="w-full cursor-pointer justify-between text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  >
                    {group}
                    <ChevronRightIcon className="transition-transform in-aria-expanded:rotate-90" />
                  </SidebarGroupLabel>
                  <CollapsibleContent>
                    <SidebarGroupContent>
                      <SidebarMenu>
                        {examples.map((example) => {
                          const href = `/examples/${example.slug}`
                          const active = pathname === href
                          return (
                            <SidebarMenuItem key={example.slug}>
                              <SidebarMenuButton
                                size="sm"
                                className="text-sm"
                                isActive={active}
                                render={
                                  <Link
                                    href={href}
                                    aria-current={active ? "page" : undefined}
                                    onClick={() => setOpenMobile(false)}
                                  />
                                }
                              >
                                <span>{example.title}</span>
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          )
                        })}
                      </SidebarMenu>
                    </SidebarGroupContent>
                  </CollapsibleContent>
                </SidebarGroup>
              </Collapsible>
            ))}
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
