import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { CategoricalFiltersExample } from "@/examples/categorical-filters"

export const metadata = exampleMetadata("categorical-filters")

export default function CategoricalFiltersPage() {
  return (
    <ExamplePage slug="categorical-filters">
      <CategoricalFiltersExample />
    </ExamplePage>
  )
}
