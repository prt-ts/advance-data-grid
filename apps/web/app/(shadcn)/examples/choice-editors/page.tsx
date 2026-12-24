import { ChoiceEditorsExample } from "@/examples/choice-editors"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("choice-editors")

export default function ChoiceEditorsPage() {
  return (
    <ExamplePage slug="choice-editors">
      <ChoiceEditorsExample />
    </ExamplePage>
  )
}
