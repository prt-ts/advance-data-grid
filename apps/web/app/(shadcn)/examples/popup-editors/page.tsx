import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { PopupEditorsExample } from "@/examples/popup-editors"

export const metadata = exampleMetadata("popup-editors")

export default function PopupEditorsPage() {
  return (
    <ExamplePage slug="popup-editors">
      <PopupEditorsExample />
    </ExamplePage>
  )
}
