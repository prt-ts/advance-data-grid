import { DataWranglerReviewExample } from "@/examples/data-wrangler-review"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("data-wrangler-review")

export default function DataWranglerReviewPage() {
  return (
    <ExamplePage slug="data-wrangler-review">
      <DataWranglerReviewExample />
    </ExamplePage>
  )
}
