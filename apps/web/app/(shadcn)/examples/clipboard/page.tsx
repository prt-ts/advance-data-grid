import { ClipboardExample } from "@/examples/clipboard"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("clipboard")

export default function ClipboardPage() {
  return (
    <ExamplePage slug="clipboard">
      <ClipboardExample />
    </ExamplePage>
  )
}
