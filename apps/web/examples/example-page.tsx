import Link from "next/link"
import type { Metadata } from "next"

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
  const { title, description } = findExample(slug)
  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <Link
          href="/"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          All examples
        </Link>
        <h1 className="text-lg font-medium">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      {children}
    </main>
  )
}
