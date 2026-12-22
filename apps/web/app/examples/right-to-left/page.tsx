import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { RightToLeftExample } from "@/examples/right-to-left"

export const metadata = exampleMetadata("right-to-left")

export default function RightToLeftPage() {
  return (
    <ExamplePage slug="right-to-left">
      <RightToLeftExample />
    </ExamplePage>
  )
}
