import { DataWranglerExample } from "@/examples/data-wrangler"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("data-wrangler")

export default function DataWranglerPage() {
  return (
    <ExamplePage slug="data-wrangler">
      <DataWranglerExample />
    </ExamplePage>
  )
}
