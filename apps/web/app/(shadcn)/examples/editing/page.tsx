import { EditingExample } from "@/examples/editing"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("editing")

export default function EditingPage() {
  return (
    <ExamplePage slug="editing">
      <EditingExample />
    </ExamplePage>
  )
}
