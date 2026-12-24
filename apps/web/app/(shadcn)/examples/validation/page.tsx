import { ValidationExample } from "@/examples/validation"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("validation")

export default function ValidationPage() {
  return (
    <ExamplePage slug="validation">
      <ValidationExample />
    </ExamplePage>
  )
}
