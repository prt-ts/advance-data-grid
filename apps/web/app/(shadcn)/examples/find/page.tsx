import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { FindExample } from "@/examples/find"

export const metadata = exampleMetadata("find")

export default function FindPage() {
  return (
    <ExamplePage slug="find">
      <FindExample />
    </ExamplePage>
  )
}
