import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { KeyboardNavigationExample } from "@/examples/keyboard-navigation"

export const metadata = exampleMetadata("keyboard-navigation")

export default function KeyboardNavigationPage() {
  return (
    <ExamplePage slug="keyboard-navigation">
      <KeyboardNavigationExample />
    </ExamplePage>
  )
}
