import { DraftSavingExample } from "@/examples/draft-saving"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("draft-saving")

export default function DraftSavingPage() {
  return (
    <ExamplePage slug="draft-saving">
      <DraftSavingExample />
    </ExamplePage>
  )
}
