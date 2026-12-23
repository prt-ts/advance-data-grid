import { DraftSavingExample } from "@/examples/draft-saving"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("draft-saving")

export default function DraftSavingPage() {
  return (
    <ExamplePage slug="draft-saving">
      <DraftSavingExample />
    </ExamplePage>
  )
}
