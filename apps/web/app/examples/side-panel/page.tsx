import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { SidePanelExample } from "@/examples/side-panel"

export const metadata = exampleMetadata("side-panel")

export default function SidePanelPage() {
  return (
    <ExamplePage slug="side-panel">
      <SidePanelExample />
    </ExamplePage>
  )
}
