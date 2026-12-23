import { DataWranglerExample } from "@/examples/data-wrangler"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("data-wrangler")

export default function DataWranglerPage() {
  return (
    <ExamplePage slug="data-wrangler">
      <DataWranglerExample />
    </ExamplePage>
  )
}
