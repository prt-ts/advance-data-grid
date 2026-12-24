import { ColumnPinningExample } from "@/examples/column-pinning"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("column-pinning")

export default function ColumnPinningPage() {
  return (
    <ExamplePage slug="column-pinning">
      <ColumnPinningExample />
    </ExamplePage>
  )
}
