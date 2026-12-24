import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { ServerPivotExample } from "@/examples/server-pivot"

export const metadata = exampleMetadata("server-pivot")

export default function ServerPivotPage() {
  return (
    <ExamplePage slug="server-pivot">
      <ServerPivotExample />
    </ExamplePage>
  )
}
