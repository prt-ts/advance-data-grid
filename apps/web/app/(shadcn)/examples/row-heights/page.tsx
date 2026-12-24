import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { RowHeightsExample } from "@/examples/row-heights"

export const metadata = exampleMetadata("row-heights")

export default function RowHeightsPage() {
  return (
    <ExamplePage slug="row-heights">
      <RowHeightsExample />
    </ExamplePage>
  )
}
