import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { KeyboardNavigationExample } from "@/examples/keyboard-navigation"

export const metadata = exampleMetadata("keyboard-navigation")

export default function KeyboardNavigationPage() {
  return (
    <ExamplePage slug="keyboard-navigation">
      <KeyboardNavigationExample />
    </ExamplePage>
  )
}
