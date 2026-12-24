import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { AdvancedFilterExample } from "@/examples/advanced-filter"

export const metadata = exampleMetadata("advanced-filter")

export default function AdvancedFilterPage() {
  return (
    <ExamplePage slug="advanced-filter">
      <AdvancedFilterExample />
    </ExamplePage>
  )
}
