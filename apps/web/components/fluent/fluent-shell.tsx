"use client"

import {
  createDOMRenderer,
  FluentProvider,
  makeStyles,
  OverlayDrawer,
  RendererProvider,
  renderToStyleElements,
  SSRProvider,
  tokens,
} from "@fluentui/react-components"
import { useServerInsertedHTML } from "next/navigation"
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { FluentSidebar } from "@/components/fluent/fluent-sidebar"
import { fluentThemes, useFluentTheme } from "@/components/fluent/theme"
import { useIsMobile } from "@/hooks/use-mobile"
import { isTypingTarget } from "@/lib/is-typing-target"

const FluentShellContext = createContext({
  sidebarOpen: true,
  toggleSidebar: () => {},
})

export const useFluentShell = () => useContext(FluentShellContext)

const useStyles = makeStyles({
  app: { display: "flex", height: "100dvh" },
  side: {
    flexShrink: 0,
    boxSizing: "border-box",
    width: "256px",
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  drawer: { width: "288px" },
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
    minHeight: 0,
  },
})

export function FluentShell({ children }: { children: ReactNode }) {
  const [renderer] = useState(() => createDOMRenderer())
  const flushed = useRef(false)
  // Next calls this on every streamed flush, but Griffel returns all styles each time.
  useServerInsertedHTML(() => {
    if (flushed.current) return
    flushed.current = true
    return <>{renderToStyleElements(renderer)}</>
  })
  return (
    <RendererProvider renderer={renderer}>
      <SSRProvider>
        <Shell>{children}</Shell>
      </SSRProvider>
    </RendererProvider>
  )
}

function Shell({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const [themeName, setTheme] = useFluentTheme()
  const mobile = useIsMobile()
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const sidebarOpen = mobile ? mobileOpen : desktopOpen

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key.toLowerCase() !== "d" || isTypingTarget(event.target)) {
        return
      }
      setTheme(themeName === "light" ? "dark" : "light")
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [themeName, setTheme])

  const sidebar = (
    <FluentSidebar
      theme={themeName}
      onThemeChange={setTheme}
      onNavigate={() => setMobileOpen(false)}
    />
  )
  return (
    <FluentProvider
      theme={fluentThemes[themeName].theme}
      data-theme={themeName}
    >
      <FluentShellContext
        value={{
          sidebarOpen,
          toggleSidebar: () =>
            mobile ? setMobileOpen(!mobileOpen) : setDesktopOpen(!desktopOpen),
        }}
      >
        {/* not on the provider: Fluent copies its classes to every popup's container */}
        <div className={styles.app}>
          {mobile ? (
            <OverlayDrawer
              open={mobileOpen}
              onOpenChange={(_, { open }) => setMobileOpen(open)}
              className={styles.drawer}
              aria-label="Playground"
            >
              {sidebar}
            </OverlayDrawer>
          ) : (
            desktopOpen && (
              <aside aria-label="Playground" className={styles.side}>
                {sidebar}
              </aside>
            )
          )}
          <main className={styles.main}>{children}</main>
        </div>
      </FluentShellContext>
    </FluentProvider>
  )
}
