"use client"

import {
  makeStyles,
  MessageBar,
  MessageBarBody,
  tokens,
} from "@fluentui/react-components"

import { fluentExamples } from "@/components/fluent/fluent-examples"
import { FluentHeader } from "@/components/fluent/fluent-header"
import { notInFluentYet } from "@/components/fluent/not-in-fluent-yet"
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
  notice: { flexShrink: 0 },
})

export function FluentExamplePage({ example }: { example: Example }) {
  const styles = useStyles()
  const { slug, title, group, description } = example
  const Example = fluentExamples[slug]
  const missing = notInFluentYet[slug]
  return (
    <>
      <FluentHeader group={group} title={title} slug={slug}>
        {description}
      </FluentHeader>
      <div className={styles.content}>
        {(missing || !Example) && (
          <MessageBar className={styles.notice} layout="multiline">
            <MessageBarBody>
              {Example
                ? `Not in the Fluent Grid yet: ${missing}. The shadcn version shows it.`
                : "The Fluent Grid can’t run this example yet. The shadcn version shows it."}
            </MessageBarBody>
          </MessageBar>
        )}
        {Example && (
          <FluentExampleUi>
            <Example />
          </FluentExampleUi>
        )}
      </div>
    </>
  )
}
