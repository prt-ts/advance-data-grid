import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { FilteringExample } from "@/examples/filtering"

export const metadata = exampleMetadata("filtering")

export default function FilteringPage() {
  return (
    <ExamplePage slug="filtering">
      <FilteringExample />
    </ExamplePage>
  )
}
