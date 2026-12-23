import { ClipboardExample } from "@/examples/clipboard"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("clipboard")

export default function ClipboardPage() {
  return (
    <ExamplePage slug="clipboard">
      <ClipboardExample />
    </ExamplePage>
  )
}
