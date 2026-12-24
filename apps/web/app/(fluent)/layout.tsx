import type { Metadata } from "next"

import { FluentShell } from "@/components/fluent/fluent-shell"

export const metadata: Metadata = {
  title: {
    default: "Fluent UI preview · @prt-ts/advance-data-grid",
    template: "%s (Fluent) · @prt-ts/advance-data-grid",
  },
}

// Its own root layout, without globals.css: Tailwind's reset would hide styling bugs in the Fluent Grid.
export default function FluentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <FluentShell>{children}</FluentShell>
      </body>
    </html>
  )
}
