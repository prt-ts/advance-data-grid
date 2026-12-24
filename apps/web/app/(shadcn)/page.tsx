import Link from "next/link"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { examples, examplesByGroup } from "@/examples/registry"

export default function ExampleIndex() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto">
      <header className="flex items-start gap-2 border-b px-4 py-2">
        <SidebarTrigger className="mt-0.5 shrink-0" />
        <div className="flex flex-col">
          <h1 className="text-base font-medium">@prt-ts/advance-data-grid</h1>
          <p className="text-sm text-muted-foreground">
            Playground with {examples.length} examples. Pick one in the sidebar
            or below. Press D to switch theme. A{" "}
            <Link href="/fluent" className="underline underline-offset-4">
              Fluent UI version
            </Link>{" "}
            is in preview.
          </p>
        </div>
      </header>
      <div className="columns-[14rem] gap-6 p-4">
        {examplesByGroup().map(({ group, examples }) => (
          <section key={group} className="mb-4 break-inside-avoid">
            <h2 className="mb-1 text-xs font-medium text-muted-foreground">
              {group}
            </h2>
            <ul className="flex flex-col text-sm">
              {examples.map((example) => (
                <li key={example.slug}>
                  <Link
                    href={`/examples/${example.slug}`}
                    title={example.description}
                    className="underline-offset-4 hover:underline"
                  >
                    {example.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
