import { ColumnSizingExample } from "@/examples/column-sizing"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("column-sizing")

export default function ColumnSizingPage() {
  return (
    <ExamplePage slug="column-sizing">
      <ColumnSizingExample />
    </ExamplePage>
  )
}
