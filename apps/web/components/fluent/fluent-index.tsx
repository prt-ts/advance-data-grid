"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import Link from "next/link"

import { FluentHeader } from "@/components/fluent/fluent-header"
import { exampleHref } from "@/components/fluent/example-href"
import { examplesByGroup } from "@/examples/registry"

const useStyles = makeStyles({
  page: {
    flexGrow: 1,
    minHeight: 0,
    padding: tokens.spacingHorizontalL,
    overflow: "auto",
  },
  groups: { columnWidth: "224px", columnGap: tokens.spacingHorizontalXXL },
  group: {
    marginBottom: tokens.spacingVerticalL,
    breakInside: "avoid",
  },
  heading: {
    margin: `0 0 ${tokens.spacingVerticalXS}`,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground2,
  },
  list: { margin: 0, padding: 0, listStyleType: "none" },
  inline: { color: tokens.colorBrandForegroundLink },
  link: {
    color: tokens.colorNeutralForeground1,
    textDecorationLine: "none",
    ":hover": { textDecorationLine: "underline" },
  },
})

export function FluentIndex() {
  const styles = useStyles()
  return (
    <>
      <FluentHeader title="Fluent UI version of the Grid">
        The same Grid and the same examples, drawn with Fluent UI v9. It is a
        preview: each example says what isn&apos;t there yet. Press D to switch
        theme.{" "}
        <Link href="/" className={styles.inline}>
          All shadcn examples
        </Link>
      </FluentHeader>
      <div className={styles.page}>
        <div className={styles.groups}>
          {examplesByGroup().map(({ group, examples }) => (
            <section key={group} className={styles.group}>
              <h2 className={styles.heading}>{group}</h2>
              <ul className={styles.list}>
                {examples.map(({ slug, title, description }) => (
                  <li key={slug}>
                    <Link
                      href={exampleHref(slug)}
                      title={description}
                      className={styles.link}
                    >
                      {title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  )
}
