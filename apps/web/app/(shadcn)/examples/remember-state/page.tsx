import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { RememberStateExample } from "@/examples/remember-state"

export const metadata = exampleMetadata("remember-state")

export default function RememberStatePage() {
  return (
    <ExamplePage slug="remember-state">
      <RememberStateExample />
    </ExamplePage>
  )
}
