import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { ServerEndlessScrollingExample } from "@/examples/server-endless-scrolling"

export const metadata = exampleMetadata("server-endless-scrolling")

export default function ServerEndlessScrollingPage() {
  return (
    <ExamplePage slug="server-endless-scrolling">
      <ServerEndlessScrollingExample />
    </ExamplePage>
  )
}
