import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { SidePanelExample } from "@/examples/side-panel"

export const metadata = exampleMetadata("side-panel")

export default function SidePanelPage() {
  return (
    <ExamplePage slug="side-panel">
      <SidePanelExample />
    </ExamplePage>
  )
}
