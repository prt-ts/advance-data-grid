import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { FilterRowExample } from "@/examples/filter-row"

export const metadata = exampleMetadata("filter-row")

export default function FilterRowPage() {
  return (
    <ExamplePage slug="filter-row">
      <FilterRowExample />
    </ExamplePage>
  )
}
