import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { AdvancedFilterExample } from "@/examples/advanced-filter"

export const metadata = exampleMetadata("advanced-filter")

export default function AdvancedFilterPage() {
  return (
    <ExamplePage slug="advanced-filter">
      <AdvancedFilterExample />
    </ExamplePage>
  )
}
