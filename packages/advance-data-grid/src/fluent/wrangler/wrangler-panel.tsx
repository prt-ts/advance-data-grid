"use client"

import {
  Button,
  Label,
  makeStyles,
  mergeClasses,
  SearchBox,
  Select,
  tokens,
  useFluent,
} from "@fluentui/react-components"
import {
  ChevronDown16Regular,
  ChevronLeft16Regular,
  ChevronRight16Regular,
  Delete16Regular,
  Edit16Regular,
} from "@fluentui/react-icons"
import { useId, type ReactNode } from "react"

import { WranglerDistribution } from "@/fluent/wrangler/wrangler-distribution"
import { WranglerOperationForm } from "@/fluent/wrangler/wrangler-operation-form"
import type { WranglerColumn } from "@/shared/wrangler/table"
import {
  useColumnFacts,
  useOperationList,
  useSearchFocus,
  useStepList,
  useSummaryChoice,
  useTableFacts,
  type WranglerFact,
} from "@/shared/wrangler/use-wrangler-panel"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

const focusOutline = {
  outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
  outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
}
const line = tokens.colorNeutralStroke2

const useStyles = makeStyles({
  panel: {
    boxSizing: "border-box",
    flexShrink: 0,
    maxHeight: "50%",
    overflowY: "auto",
    borderBottom: `${tokens.strokeWidthThin} solid ${line}`,
    "@container (min-width: 768px)": {
      width: "288px",
      maxHeight: "none",
      borderBottomStyle: "none",
      borderInlineEndWidth: tokens.strokeWidthThin,
      borderInlineEndStyle: "solid",
      borderInlineEndColor: line,
    },
  },
  section: {
    borderBottom: `${tokens.strokeWidthThin} solid ${line}`,
    ":last-child": { borderBottomStyle: "none" },
    "&:not([open]) > summary > [data-open]": { display: "none" },
    "&[open] > summary > [data-closed]": { display: "none" },
  },
  summary: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingBlock: tokens.spacingVerticalSNudge,
    paddingInline: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground2,
    cursor: "pointer",
    listStyleType: "none",
    userSelect: "none",
    outlineStyle: "none",
    "::-webkit-details-marker": { display: "none" },
    ":focus-visible": focusOutline,
  },
  chevron: { display: "flex" },
  heading: {
    margin: 0,
    fontSize: "inherit",
    fontWeight: tokens.fontWeightSemibold,
  },
  smallHeading: { fontSize: tokens.fontSizeBase200 },
  content: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalM,
  },
  facts: {
    display: "grid",
    gridTemplateColumns: "1fr auto",
    columnGap: tokens.spacingHorizontalM,
    rowGap: tokens.spacingVerticalXS,
    margin: 0,
    fontSize: tokens.fontSizeBase200,
  },
  fact: { display: "contents" },
  factValue: {
    maxWidth: "144px",
    margin: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    textAlign: "end",
    fontVariantNumeric: "tabular-nums",
  },
  muted: { color: tokens.colorNeutralForeground3 },
  note: { margin: 0, fontSize: tokens.fontSizeBase200 },
  histogram: { height: "64px" },
  choice: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  select: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  search: { maxWidth: "none", minWidth: 0 },
  category: {
    margin: 0,
    paddingInline: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightRegular,
  },
  list: { margin: 0, padding: 0, listStyleType: "none" },
  item: {
    boxSizing: "border-box",
    minWidth: 0,
    margin: 0,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    border: "none",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "start",
    cursor: "pointer",
    outlineStyle: "none",
    ":hover": { backgroundColor: tokens.colorSubtleBackgroundHover },
    ":focus-visible": focusOutline,
    ":disabled": {
      cursor: "default",
      color: tokens.colorNeutralForegroundDisabled,
      backgroundColor: "transparent",
    },
    '&[aria-pressed="true"]': {
      backgroundColor: tokens.colorSubtleBackgroundSelected,
      fontWeight: tokens.fontWeightSemibold,
    },
  },
  fullWidth: { width: "100%" },
  steps: { padding: tokens.spacingHorizontalS },
  step: {
    display: "flex",
    alignItems: "flex-start",
    gap: tokens.spacingHorizontalXXS,
    borderRadius: tokens.borderRadiusMedium,
  },
  editedStep: { backgroundColor: tokens.colorSubtleBackgroundSelected },
  stepButton: { flexGrow: 1, flexBasis: 0 },
  number: {
    color: tokens.colorNeutralForeground3,
    fontVariantNumeric: "tabular-nums",
  },
  stepLabel: { overflowWrap: "anywhere" },
  stepNote: { display: "block", fontSize: tokens.fontSizeBase200 },
  error: { color: tokens.colorStatusDangerForeground1 },
  emptyNote: {
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
  },
})

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles()
  const Closed =
    useFluent().dir === "rtl" ? ChevronLeft16Regular : ChevronRight16Regular
  return (
    <details open className={styles.section}>
      <summary className={styles.summary}>
        <span aria-hidden data-open className={styles.chevron}>
          <ChevronDown16Regular />
        </span>
        <span aria-hidden data-closed className={styles.chevron}>
          <Closed />
        </span>
        <h2 className={styles.heading}>{title}</h2>
      </summary>
      {children}
    </details>
  )
}

function Facts({ facts }: { facts: WranglerFact[] }) {
  const styles = useStyles()
  return (
    <dl className={styles.facts}>
      {facts.map(([label, value]) => (
        <div key={label} className={styles.fact}>
          <dt className={styles.muted}>{label}</dt>
          <dd className={styles.factValue}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function TableSummary() {
  return <Facts facts={useTableFacts()} />
}

function ColumnSummary({ column }: { column: WranglerColumn }) {
  const styles = useStyles()
  const { text } = useWrangler()
  const { facts, mostCommon, hasHistogram } = useColumnFacts(column)
  return (
    <>
      <Facts facts={facts} />
      {hasHistogram ? (
        <WranglerDistribution column={column} className={styles.histogram} />
      ) : null}
      {mostCommon.length ? (
        <div>
          <h3 className={mergeClasses(styles.heading, styles.smallHeading)}>
            {text.mostCommon}
          </h3>
          <Facts facts={mostCommon} />
        </div>
      ) : null}
    </>
  )
}

function Summary() {
  const styles = useStyles()
  const { text } = useWrangler()
  const id = useId()
  const { column, value, onChange, options } = useSummaryChoice()
  return (
    <Section title={text.summary}>
      <div className={styles.content}>
        <div className={styles.choice}>
          <Label htmlFor={id}>{text.summaryOf}</Label>
          <Select
            id={id}
            size="small"
            className={styles.select}
            value={value}
            onChange={(_, data) => onChange(data.value)}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        {column ? <ColumnSummary column={column} /> : <TableSummary />}
      </div>
    </Section>
  )
}

function OperationList() {
  const styles = useStyles()
  const { text } = useWrangler()
  const { query, setQuery, categories, start } = useOperationList()
  return (
    <div className={styles.content}>
      <SearchBox
        size="small"
        aria-label={text.searchOperations}
        placeholder={text.searchOperations}
        className={styles.search}
        value={query}
        onChange={(_, { value }) => setQuery(value)}
      />
      {categories.map(({ category, operations }) => (
        <div key={category}>
          <h3 className={styles.category}>{category}</h3>
          <ul className={styles.list}>
            {operations.map((operation) => (
              <li key={operation.id}>
                <button
                  type="button"
                  title={operation.description}
                  className={mergeClasses(styles.item, styles.fullWidth)}
                  onClick={() => start(operation)}
                >
                  {operation.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {categories.length ? null : (
        <p className={mergeClasses(styles.note, styles.muted)}>
          {text.noOperations}
        </p>
      )}
    </div>
  )
}

function Operations() {
  const { wrangler, text } = useWrangler()
  const { draft } = wrangler
  return (
    <Section title={text.operations}>
      <div ref={useSearchFocus()}>
        {draft ? (
          <WranglerOperationForm
            key={`${draft.operation.id}-${draft.stepId}`}
            draft={draft}
          />
        ) : (
          <OperationList />
        )}
      </div>
    </Section>
  )
}

function Steps() {
  const styles = useStyles()
  const { text } = useWrangler()
  const { original, steps } = useStepList()
  return (
    <Section title={text.steps}>
      <div className={styles.steps}>
        <button
          type="button"
          {...original}
          className={mergeClasses(styles.item, styles.fullWidth)}
        >
          {text.originalData}
        </button>
        {steps.length ? (
          <ol aria-label={text.steps} className={styles.list}>
            {steps.map((step) => (
              <li
                key={step.id}
                className={mergeClasses(
                  styles.step,
                  step.editing && styles.editedStep
                )}
              >
                <button
                  type="button"
                  {...step.viewProps}
                  className={mergeClasses(styles.item, styles.stepButton)}
                >
                  <span className={styles.number}>{step.number}.</span>{" "}
                  <span className={styles.stepLabel}>{step.label}</span>
                  {step.error === undefined ? null : (
                    <span
                      className={mergeClasses(styles.stepNote, styles.error)}
                    >
                      {step.error}
                    </span>
                  )}
                  {step.skipped ? (
                    <span
                      className={mergeClasses(styles.stepNote, styles.muted)}
                    >
                      {text.stepSkipped}
                    </span>
                  ) : null}
                </button>
                {step.edit ? (
                  <Button
                    appearance="subtle"
                    size="small"
                    icon={<Edit16Regular />}
                    aria-label={text.editStep({ step: step.label })}
                    disabled={step.skipped}
                    onClick={step.edit}
                  />
                ) : null}
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<Delete16Regular />}
                  aria-label={text.removeStep({ step: step.label })}
                  onClick={step.remove}
                />
              </li>
            ))}
          </ol>
        ) : (
          <p
            className={mergeClasses(
              styles.note,
              styles.muted,
              styles.emptyNote
            )}
          >
            {text.noSteps}
          </p>
        )}
      </div>
    </Section>
  )
}

export function WranglerPanel() {
  const styles = useStyles()
  const { text } = useWrangler()
  return (
    <section
      aria-label={text.panel}
      data-slot="data-wrangler-panel"
      className={styles.panel}
    >
      <Summary />
      <Operations />
      <Steps />
    </section>
  )
}
