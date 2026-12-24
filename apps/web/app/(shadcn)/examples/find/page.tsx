import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { FindExample } from "@/examples/find"

export const metadata = exampleMetadata("find")

export default function FindPage() {
  return (
    <ExamplePage slug="find">
      <FindExample />
    </ExamplePage>
  )
}
