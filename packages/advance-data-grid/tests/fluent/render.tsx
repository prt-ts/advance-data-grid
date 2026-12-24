import { FluentProvider, webLightTheme } from "@fluentui/react-components"
import type { ReactNode } from "react"
import { beforeEach } from "vitest"
import * as real from "vitest-browser-react/pure"

// no box of its own, so tests that measure the page see what they see without it
const wrapper = ({ children }: { children?: ReactNode }) => (
  <FluentProvider theme={webLightTheme} style={{ display: "contents" }}>
    {children}
  </FluentProvider>
)

beforeEach(() => real.cleanup())

export const { cleanup } = real

export const render: typeof real.render = (ui, options) =>
  real.render(ui, { wrapper, ...options })

export const renderHook: typeof real.renderHook = (callback, options) =>
  real.renderHook(callback, { wrapper, ...options })
