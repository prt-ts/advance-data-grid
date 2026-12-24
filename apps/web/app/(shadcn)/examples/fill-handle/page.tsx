import { FillHandleExample } from "@/examples/fill-handle"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("fill-handle")

export default function FillHandlePage() {
  return (
    <ExamplePage slug="fill-handle">
      <FillHandleExample />
    </ExamplePage>
  )
}
