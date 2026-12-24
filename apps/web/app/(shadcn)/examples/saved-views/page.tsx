import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { SavedViewsExample } from "@/examples/saved-views"

export const metadata = exampleMetadata("saved-views")

export default function SavedViewsPage() {
  return (
    <ExamplePage slug="saved-views">
      <SavedViewsExample />
    </ExamplePage>
  )
}
