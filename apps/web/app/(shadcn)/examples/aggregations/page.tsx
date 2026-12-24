import { AggregationsExample } from "@/examples/aggregations"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("aggregations")

export default function AggregationsPage() {
  return (
    <ExamplePage slug="aggregations">
      <AggregationsExample />
    </ExamplePage>
  )
}
