import { ColumnReorderingExample } from "@/examples/column-reordering"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("column-reordering")

export default function ColumnReorderingPage() {
  return (
    <ExamplePage slug="column-reordering">
      <ColumnReorderingExample />
    </ExamplePage>
  )
}
