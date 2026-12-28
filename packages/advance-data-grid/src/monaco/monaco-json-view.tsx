"use client"

import type { EditorProps } from "@monaco-editor/react"
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { isDarkBehind } from "@/monaco/is-dark-behind"
import type { WranglerJsonViewProps } from "@/shared/wrangler/wrangler-context"

const Editor = lazy(() => import("@monaco-editor/react"))

const options: EditorProps["options"] = {
  readOnly: true,
  domReadOnly: true,
  // Tab goes on to the next control instead of writing a tab
  tabFocusMode: true,
  automaticLayout: true,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  fontSize: 12,
}

/** Shows the plain text when the editor can't be loaded. */
class Fallback extends Component<
  { plain: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? this.props.plain : this.props.children
  }
}

/** Raw JSON in the Monaco editor, with folding and find; the `jsonView` of `<DataWrangler>`. Needs `@monaco-editor/react`. */
export function MonacoJsonView({ value, label }: WranglerJsonViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const read = () => {
      if (ref.current) setDark(isDarkBehind(ref.current))
    }
    read()
    // a theme is switched by a class or an attribute somewhere above, or by the system
    const observer = new MutationObserver(read)
    for (
      let element = ref.current?.parentElement;
      element;
      element = element.parentElement
    ) {
      observer.observe(element, {
        attributes: true,
        attributeFilter: ["class", "style", "data-theme"],
      })
    }
    const system = matchMedia("(prefers-color-scheme: dark)")
    system.addEventListener("change", read)
    return () => {
      observer.disconnect()
      system.removeEventListener("change", read)
    }
  }, [])
  // until the editor is there, and when it can't be loaded
  const plain = (
    <pre
      // scrolls, so the keyboard must reach it
      tabIndex={0}
      style={{
        boxSizing: "border-box",
        width: "100%",
        height: "100%",
        margin: 0,
        padding: 12,
        overflow: "auto",
        fontSize: 12,
      }}
    >
      {value}
    </pre>
  )
  return (
    <div ref={ref} style={{ flex: "1 1 0%", minHeight: 0 }}>
      <Fallback plain={plain}>
        <Suspense fallback={plain}>
          <Editor
            height="100%"
            language="json"
            theme={dark ? "vs-dark" : "light"}
            value={value}
            loading={plain}
            options={{ ...options, ariaLabel: label }}
          />
        </Suspense>
      </Fallback>
    </div>
  )
}
