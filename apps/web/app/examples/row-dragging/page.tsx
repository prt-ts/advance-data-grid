import { RowDraggingExample } from "@/examples/row-dragging"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("row-dragging")

export default function RowDraggingPage() {
  return (
    <ExamplePage slug="row-dragging">
      <RowDraggingExample />
    </ExamplePage>
  )
}
