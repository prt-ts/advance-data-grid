"use client"

import { makeStyles, Text, Title3, tokens } from "@fluentui/react-components"

const useStyles = makeStyles({
  page: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    maxWidth: "640px",
    padding: tokens.spacingHorizontalXXL,
  },
})

export function FluentIndex() {
  return (
    <div className={useStyles().page}>
      <Title3 as="h1">Fluent UI version of the Grid</Title3>
      <Text>
        The same Grid, drawn with Fluent UI v9. It is a preview: more examples
        appear here as features are added. Pick one from the list, and try the
        light, dark and high-contrast themes.
      </Text>
      <Text>These pages load no Tailwind and no stylesheet.</Text>
    </div>
  )
}
