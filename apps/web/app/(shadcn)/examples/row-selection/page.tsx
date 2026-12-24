import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { RowSelectionExample } from "@/examples/row-selection"

export const metadata = exampleMetadata("row-selection")

export default function RowSelectionPage() {
  return (
    <ExamplePage slug="row-selection">
      <RowSelectionExample />
    </ExamplePage>
  )
}
