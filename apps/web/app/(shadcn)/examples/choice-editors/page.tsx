import { ChoiceEditorsExample } from "@/examples/choice-editors"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("choice-editors")

export default function ChoiceEditorsPage() {
  return (
    <ExamplePage slug="choice-editors">
      <ChoiceEditorsExample />
    </ExamplePage>
  )
}
