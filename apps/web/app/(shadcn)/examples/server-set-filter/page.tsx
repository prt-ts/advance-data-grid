import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { ServerSetFilterExample } from "@/examples/server-set-filter"

export const metadata = exampleMetadata("server-set-filter")

export default function ServerSetFilterPage() {
  return (
    <ExamplePage slug="server-set-filter">
      <ServerSetFilterExample />
    </ExamplePage>
  )
}
