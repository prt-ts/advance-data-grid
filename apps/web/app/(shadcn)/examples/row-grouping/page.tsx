import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { RowGroupingExample } from "@/examples/row-grouping"

export const metadata = exampleMetadata("row-grouping")

export default function RowGroupingPage() {
  return (
    <ExamplePage slug="row-grouping">
      <RowGroupingExample />
    </ExamplePage>
  )
}
