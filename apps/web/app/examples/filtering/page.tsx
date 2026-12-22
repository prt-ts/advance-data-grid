import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { FilteringExample } from "@/examples/filtering"

export const metadata = exampleMetadata("filtering")

export default function FilteringPage() {
  return (
    <ExamplePage slug="filtering">
      <FilteringExample />
    </ExamplePage>
  )
}
