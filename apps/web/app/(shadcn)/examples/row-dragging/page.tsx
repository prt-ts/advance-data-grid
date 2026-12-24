import { RowDraggingExample } from "@/examples/row-dragging"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("row-dragging")

export default function RowDraggingPage() {
  return (
    <ExamplePage slug="row-dragging">
      <RowDraggingExample />
    </ExamplePage>
  )
}
