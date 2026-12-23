import { RowEditingExample } from "@/examples/row-editing"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("row-editing")

export default function RowEditingPage() {
  return (
    <ExamplePage slug="row-editing">
      <RowEditingExample />
    </ExamplePage>
  )
}
