import { UndoRedoExample } from "@/examples/undo-redo"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("undo-redo")

export default function UndoRedoPage() {
  return (
    <ExamplePage slug="undo-redo">
      <UndoRedoExample />
    </ExamplePage>
  )
}
