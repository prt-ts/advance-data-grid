import { UndoRedoExample } from "@/examples/undo-redo"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("undo-redo")

export default function UndoRedoPage() {
  return (
    <ExamplePage slug="undo-redo">
      <UndoRedoExample />
    </ExamplePage>
  )
}
