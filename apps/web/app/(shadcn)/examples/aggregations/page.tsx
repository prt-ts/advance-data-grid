import { AggregationsExample } from "@/examples/aggregations"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("aggregations")

export default function AggregationsPage() {
  return (
    <ExamplePage slug="aggregations">
      <AggregationsExample />
    </ExamplePage>
  )
}
