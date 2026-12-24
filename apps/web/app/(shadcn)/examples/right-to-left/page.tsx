import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { RightToLeftExample } from "@/examples/right-to-left"

export const metadata = exampleMetadata("right-to-left")

export default function RightToLeftPage() {
  return (
    <ExamplePage slug="right-to-left">
      <RightToLeftExample />
    </ExamplePage>
  )
}
