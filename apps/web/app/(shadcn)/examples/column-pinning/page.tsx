import { ColumnPinningExample } from "@/examples/column-pinning"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("column-pinning")

export default function ColumnPinningPage() {
  return (
    <ExamplePage slug="column-pinning">
      <ColumnPinningExample />
    </ExamplePage>
  )
}
