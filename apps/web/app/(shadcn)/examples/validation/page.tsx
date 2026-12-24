import { ValidationExample } from "@/examples/validation"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("validation")

export default function ValidationPage() {
  return (
    <ExamplePage slug="validation">
      <ValidationExample />
    </ExamplePage>
  )
}
