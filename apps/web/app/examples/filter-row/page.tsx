import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { FilterRowExample } from "@/examples/filter-row"

export const metadata = exampleMetadata("filter-row")

export default function FilterRowPage() {
  return (
    <ExamplePage slug="filter-row">
      <FilterRowExample />
    </ExamplePage>
  )
}
