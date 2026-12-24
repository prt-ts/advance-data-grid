import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { VirtualScrollingExample } from "@/examples/virtual-scrolling"

export const metadata = exampleMetadata("virtual-scrolling")

export default function VirtualScrollingPage() {
  return (
    <ExamplePage slug="virtual-scrolling">
      <VirtualScrollingExample />
    </ExamplePage>
  )
}
