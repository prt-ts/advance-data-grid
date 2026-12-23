import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { SetFilterExample } from "@/examples/set-filter"

export const metadata = exampleMetadata("set-filter")

export default function SetFilterPage() {
  return (
    <ExamplePage slug="set-filter">
      <SetFilterExample />
    </ExamplePage>
  )
}
