import { RowPinningExample } from "@/examples/row-pinning"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("row-pinning")

export default function RowPinningPage() {
  return (
    <ExamplePage slug="row-pinning">
      <RowPinningExample />
    </ExamplePage>
  )
}
