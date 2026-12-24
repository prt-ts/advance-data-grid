import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { ColumnMenuExample } from "@/examples/column-menu"

export const metadata = exampleMetadata("column-menu")

export default function ColumnMenuPage() {
  return (
    <ExamplePage slug="column-menu">
      <ColumnMenuExample />
    </ExamplePage>
  )
}
