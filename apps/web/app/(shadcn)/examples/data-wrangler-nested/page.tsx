import { DataWranglerNestedExample } from "@/examples/data-wrangler-nested"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("data-wrangler-nested")

export default function DataWranglerNestedPage() {
  return (
    <ExamplePage slug="data-wrangler-nested">
      <DataWranglerNestedExample />
    </ExamplePage>
  )
}
