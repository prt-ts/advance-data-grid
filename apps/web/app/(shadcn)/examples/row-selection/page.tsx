import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { RowSelectionExample } from "@/examples/row-selection"

export const metadata = exampleMetadata("row-selection")

export default function RowSelectionPage() {
  return (
    <ExamplePage slug="row-selection">
      <RowSelectionExample />
    </ExamplePage>
  )
}
