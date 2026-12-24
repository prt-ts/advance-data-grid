import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { RowHeightsExample } from "@/examples/row-heights"

export const metadata = exampleMetadata("row-heights")

export default function RowHeightsPage() {
  return (
    <ExamplePage slug="row-heights">
      <RowHeightsExample />
    </ExamplePage>
  )
}
