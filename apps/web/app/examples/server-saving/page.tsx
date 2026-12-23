import { ServerSavingExample } from "@/examples/server-saving"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("server-saving")

export default function ServerSavingPage() {
  return (
    <ExamplePage slug="server-saving">
      <ServerSavingExample />
    </ExamplePage>
  )
}
