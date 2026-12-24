"use client"

import { makeStyles, tokens } from "@fluentui/react-components"

import { fluentExamples } from "@/components/fluent/fluent-examples"
import { FluentHeader } from "@/components/fluent/fluent-header"
import type { Example } from "@/examples/registry"
import { FluentExampleUi } from "@/examples/ui/fluent"

const useStyles = makeStyles({
  content: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: tokens.spacingVerticalM,
    minHeight: 0,
    padding: tokens.spacingHorizontalL,
    overflow: "auto",
  },
})

export function FluentExamplePage({ example }: { example: Example }) {
  const styles = useStyles()
  const { slug, title, group, description } = example
  const Example = fluentExamples[slug]
  return (
    <>
      <FluentHeader group={group} title={title} slug={slug}>
        {description}
      </FluentHeader>
      <div className={styles.content}>
        {Example && (
          <FluentExampleUi>
            <Example />
          </FluentExampleUi>
        )}
      </div>
    </>
  )
}
