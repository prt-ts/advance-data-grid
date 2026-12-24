import { RowEditingExample } from "@/examples/row-editing"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("row-editing")

export default function RowEditingPage() {
  return (
    <ExamplePage slug="row-editing">
      <RowEditingExample />
    </ExamplePage>
  )
}
