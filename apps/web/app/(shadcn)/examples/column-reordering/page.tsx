import { ColumnReorderingExample } from "@/examples/column-reordering"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("column-reordering")

export default function ColumnReorderingPage() {
  return (
    <ExamplePage slug="column-reordering">
      <ColumnReorderingExample />
    </ExamplePage>
  )
}
