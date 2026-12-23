import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { ServerRowGroupingExample } from "@/examples/server-row-grouping"

export const metadata = exampleMetadata("server-row-grouping")

export default function ServerRowGroupingPage() {
  return (
    <ExamplePage slug="server-row-grouping">
      <ServerRowGroupingExample />
    </ExamplePage>
  )
}
