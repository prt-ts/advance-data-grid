import { RowPinningExample } from "@/examples/row-pinning"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("row-pinning")

export default function RowPinningPage() {
  return (
    <ExamplePage slug="row-pinning">
      <RowPinningExample />
    </ExamplePage>
  )
}
