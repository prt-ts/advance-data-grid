"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
  useFluent,
} from "@fluentui/react-components"
import {
  ArrowDown16Regular,
  ArrowSwap16Regular,
  ArrowUp16Regular,
  ChevronLeft16Regular,
  ChevronRight16Regular,
  Delete16Regular,
  Dismiss16Regular,
  Edit16Regular,
} from "@fluentui/react-icons"

import { WranglerDistribution } from "@/fluent/wrangler/wrangler-distribution"
import { Facts } from "@/fluent/wrangler/wrangler-facts"
import { focusOutline } from "@/fluent/wrangler/wrangler-styles"
import { useColumnAnalysis } from "@/shared/wrangler/use-wrangler-panel"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

const actionIcons = {
  sortAscending: <ArrowUp16Regular />,
  sortDescending: <ArrowDown16Regular />,
  rename: <Edit16Regular />,
  changeType: <ArrowSwap16Regular />,
  remove: <Delete16Regular />,
}

const line = tokens.colorNeutralStroke2

const useStyles = makeStyles({
  panel: {
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    flexShrink: 0,
    height: "40%",
    borderTop: `${tokens.strokeWidthThin} solid ${line}`,
    "@container (min-width: 768px)": {
      width: "288px",
      height: "auto",
      borderTopStyle: "none",
      borderInlineStartWidth: tokens.strokeWidthThin,
      borderInlineStartStyle: "solid",
      borderInlineStartColor: line,
    },
  },
  header: {
    display: "flex",
    flexShrink: 0,
    alignItems: "center",
    paddingBlock: tokens.spacingVerticalSNudge,
    paddingInline: tokens.spacingHorizontalS,
    borderBottom: `${tokens.strokeWidthThin} solid ${line}`,
  },
  name: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
    margin: 0,
    paddingInline: tokens.spacingHorizontalXS,
    fontSize: "inherit",
    fontWeight: tokens.fontWeightSemibold,
  },
  truncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    gap: tokens.spacingVerticalL,
    minHeight: 0,
    overflowY: "auto",
    padding: tokens.spacingHorizontalM,
  },
  tools: { display: "flex", alignItems: "center" },
  type: {
    flexGrow: 1,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  mark: {
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase100,
  },
  cards: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: tokens.spacingHorizontalS,
    margin: 0,
  },
  card: {
    minWidth: 0,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalMNudge,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  cardLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  cardValue: {
    margin: 0,
    fontWeight: tokens.fontWeightSemibold,
    fontVariantNumeric: "tabular-nums",
  },
  part: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalSNudge,
  },
  heading: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  histogram: { height: "96px" },
  range: {
    display: "flex",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalS,
    paddingTop: tokens.spacingVerticalXS,
    borderTop: `${tokens.strokeWidthThin} solid ${line}`,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    fontVariantNumeric: "tabular-nums",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    margin: 0,
    padding: 0,
    listStyleType: "none",
  },
  value: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalS,
    boxSizing: "border-box",
    width: "100%",
    margin: 0,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    overflow: "hidden",
    border: "none",
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    fontSize: tokens.fontSizeBase200,
    outlineStyle: "none",
    ":focus-visible": focusOutline,
  },
  clickable: {
    cursor: "pointer",
    ":hover": { backgroundColor: tokens.colorSubtleBackgroundHover },
  },
  bar: {
    position: "absolute",
    insetBlock: 0,
    insetInlineStart: 0,
    backgroundColor: tokens.colorBrandBackground2,
  },
  above: { position: "relative" },
  count: {
    position: "relative",
    flexShrink: 0,
    color: tokens.colorNeutralForeground3,
    fontVariantNumeric: "tabular-nums",
  },
})

/** The chosen column in depth: counts, statistics, distribution and most common values. */
export function WranglerAnalysis() {
  const styles = useStyles()
  const { text } = useWrangler()
  const rtl = useFluent().dir === "rtl"
  const analysis = useColumnAnalysis()
  if (!analysis) return null
  const { column, previous, next, cards, statistics, range, topValues } =
    analysis
  const back = <ChevronLeft16Regular />
  const forward = <ChevronRight16Regular />
  return (
    <section
      aria-label={analysis.title}
      data-slot="data-wrangler-analysis"
      className={styles.panel}
    >
      <div className={styles.header}>
        <h2 className={mergeClasses(styles.name, styles.truncate)} dir="auto">
          {column.name}
        </h2>
        <Button
          appearance="subtle"
          size="small"
          icon={rtl ? forward : back}
          aria-label={text.previousColumn}
          disabled={!previous}
          onClick={previous}
        />
        <Button
          appearance="subtle"
          size="small"
          icon={rtl ? back : forward}
          aria-label={text.nextColumn}
          disabled={!next}
          onClick={next}
        />
        <Button
          appearance="subtle"
          size="small"
          icon={<Dismiss16Regular />}
          aria-label={text.closeAnalysis}
          onClick={analysis.close}
        />
      </div>
      <div className={styles.content}>
        <div className={styles.tools}>
          <span className={styles.type}>
            <span aria-hidden className={styles.mark}>
              {analysis.typeMark}
            </span>{" "}
            {analysis.typeName}
          </span>
          {analysis.actions.map(({ id, label, run }) => (
            <Button
              key={id}
              appearance="subtle"
              size="small"
              icon={actionIcons[id]}
              title={label}
              aria-label={label}
              onClick={run}
            />
          ))}
        </div>
        <dl className={styles.cards}>
          {cards.map(([label, value]) => (
            <div key={label} className={styles.card}>
              <dt className={styles.cardLabel}>{label}</dt>
              <dd className={mergeClasses(styles.cardValue, styles.truncate)}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {range ? (
          <div className={styles.part}>
            <h3 className={styles.heading}>{text.distributionTitle}</h3>
            <WranglerDistribution
              column={column}
              className={styles.histogram}
            />
            <div aria-hidden className={styles.range}>
              <span>{range[0]}</span>
              <span>{range[1]}</span>
            </div>
          </div>
        ) : null}
        {statistics.length ? (
          <div className={styles.part}>
            <h3 className={styles.heading}>{text.statistics}</h3>
            <Facts facts={statistics} />
          </div>
        ) : null}
        {topValues.length ? (
          <div className={styles.part}>
            <h3 className={styles.heading}>{text.mostCommon}</h3>
            <ul className={styles.list}>
              {topValues.map(
                ({ label, value, percent, keepLabel, keep }, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      title={keep ? keepLabel : undefined}
                      disabled={!keep}
                      className={mergeClasses(
                        styles.value,
                        keep && styles.clickable
                      )}
                      onClick={keep}
                    >
                      <span
                        aria-hidden
                        className={styles.bar}
                        style={{ width: `${percent}%` }}
                      />
                      <span
                        className={mergeClasses(styles.above, styles.truncate)}
                        dir="auto"
                      >
                        {label}
                      </span>
                      <span className={styles.count}>{value}</span>
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  )
}
