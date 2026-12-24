import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { LoadingAndEmptyStatesExample } from "@/examples/loading-and-empty-states"

export const metadata = exampleMetadata("loading-and-empty-states")

export default function LoadingAndEmptyStatesPage() {
  return (
    <ExamplePage slug="loading-and-empty-states">
      <LoadingAndEmptyStatesExample />
    </ExamplePage>
  )
}
