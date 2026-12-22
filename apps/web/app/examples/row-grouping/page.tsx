import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { RowGroupingExample } from "@/examples/row-grouping"

export const metadata = exampleMetadata("row-grouping")

export default function RowGroupingPage() {
  return (
    <ExamplePage slug="row-grouping">
      <RowGroupingExample />
    </ExamplePage>
  )
}
