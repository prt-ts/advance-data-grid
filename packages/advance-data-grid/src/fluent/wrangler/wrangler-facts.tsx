"use client"

import { makeStyles, tokens } from "@fluentui/react-components"

import type {
  WranglerFact,
  WranglerShare,
} from "@/shared/wrangler/use-wrangler-panel"

const useStyles = makeStyles({
  facts: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    columnGap: tokens.spacingHorizontalM,
    rowGap: tokens.spacingVerticalXS,
    margin: 0,
    fontSize: tokens.fontSizeBase200,
  },
  fact: { display: "contents" },
  label: { color: tokens.colorNeutralForeground3 },
  value: {
    maxWidth: "144px",
    margin: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    textAlign: "end",
    fontVariantNumeric: "tabular-nums",
  },
  shares: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalSNudge,
    margin: 0,
    fontSize: tokens.fontSizeBase200,
  },
  share: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    columnGap: tokens.spacingHorizontalM,
    rowGap: tokens.spacingVerticalXS,
  },
  track: {
    gridColumnEnd: "span 2",
    height: "4px",
    margin: 0,
    overflow: "hidden",
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorNeutralBackground5,
  },
  bar: {
    height: "100%",
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorCompoundBrandStroke,
    // forced colors drop backgrounds
    "@media (forced-colors: active)": { backgroundColor: "CanvasText" },
  },
})

export function Facts({ facts }: { facts: WranglerFact[] }) {
  const styles = useStyles()
  return (
    <dl className={styles.facts}>
      {facts.map(([label, value]) => (
        <div key={label} className={styles.fact}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.value}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Shares of the data as bars. */
export function Shares({ shares }: { shares: WranglerShare[] }) {
  const styles = useStyles()
  return (
    <dl className={styles.shares}>
      {shares.map(({ label, value, percent }) => (
        <div key={label} className={styles.share}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.value}>{value}</dd>
          <dd aria-hidden className={styles.track}>
            <div
              className={styles.bar}
              style={{ width: `${percent}%`, minWidth: percent ? 2 : 0 }}
            />
          </dd>
        </div>
      ))}
    </dl>
  )
}
