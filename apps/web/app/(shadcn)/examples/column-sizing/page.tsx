import { ColumnSizingExample } from "@/examples/column-sizing"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("column-sizing")

export default function ColumnSizingPage() {
  return (
    <ExamplePage slug="column-sizing">
      <ColumnSizingExample />
    </ExamplePage>
  )
}
