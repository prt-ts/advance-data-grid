import { EditingExample } from "@/examples/editing"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("editing")

export default function EditingPage() {
  return (
    <ExamplePage slug="editing">
      <EditingExample />
    </ExamplePage>
  )
}
