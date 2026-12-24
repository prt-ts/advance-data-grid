import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { ServerPivotExample } from "@/examples/server-pivot"

export const metadata = exampleMetadata("server-pivot")

export default function ServerPivotPage() {
  return (
    <ExamplePage slug="server-pivot">
      <ServerPivotExample />
    </ExamplePage>
  )
}
