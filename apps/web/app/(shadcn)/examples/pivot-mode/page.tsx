import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { PivotModeExample } from "@/examples/pivot-mode"

export const metadata = exampleMetadata("pivot-mode")

export default function PivotModePage() {
  return (
    <ExamplePage slug="pivot-mode">
      <PivotModeExample />
    </ExamplePage>
  )
}
