import { FillHandleExample } from "@/examples/fill-handle"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("fill-handle")

export default function FillHandlePage() {
  return (
    <ExamplePage slug="fill-handle">
      <FillHandleExample />
    </ExamplePage>
  )
}
