import type { Metadata } from "next"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { examples } from "@/examples/registry"

function findExample(slug: string) {
  const example = examples.find((entry) => entry.slug === slug)
  if (!example) throw new Error(`No example registered for "${slug}"`)
  return example
}

export function exampleMetadata(slug: string): Metadata {
  const { title, description } = findExample(slug)
  return { title, description }
}

export function ExamplePage({
  slug,
  children,
}: {
  slug: string
  children: React.ReactNode
}) {
  const { title, description, group } = findExample(slug)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-start gap-2 border-b px-4 py-2">
        <SidebarTrigger className="mt-0.5 shrink-0" />
        <div className="flex min-w-0 flex-col">
          <p className="text-xs text-muted-foreground">{group}</p>
          <h1 className="text-base font-medium">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto p-4">
        {children}
      </div>
    </div>
  )
}
