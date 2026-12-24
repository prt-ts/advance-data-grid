import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { ColumnMenuExample } from "@/examples/column-menu"

export const metadata = exampleMetadata("column-menu")

export default function ColumnMenuPage() {
  return (
    <ExamplePage slug="column-menu">
      <ColumnMenuExample />
    </ExamplePage>
  )
}
