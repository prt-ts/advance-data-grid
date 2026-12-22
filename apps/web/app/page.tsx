import Link from "next/link"

import { examples } from "@/examples/registry"

export default function ExampleIndex() {
  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">@prt-ts/advance-data-grid</h1>
        <p className="text-sm text-muted-foreground">
          Playground. Each example shows one part of the Grid.
        </p>
      </header>
      <nav aria-label="Examples">
        <ul className="flex flex-col gap-2">
          {examples.map((example) => (
            <li key={example.slug}>
              <Link
                href={`/examples/${example.slug}`}
                className="flex flex-col gap-1 rounded-lg border p-4 hover:bg-muted"
              >
                <span className="font-medium">{example.title}</span>
                <span className="text-sm text-muted-foreground">
                  {example.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  )
}
