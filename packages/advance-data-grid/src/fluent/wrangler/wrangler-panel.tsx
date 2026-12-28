"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  SearchBox,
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
import type { ReactNode } from "react"

import { Shares } from "@/fluent/wrangler/wrangler-facts"
import { WranglerOperationForm } from "@/fluent/wrangler/wrangler-operation-form"
import { focusOutline } from "@/fluent/wrangler/wrangler-styles"
import {
  useOpenSection,
  useOperationList,
  useSearchFocus,
  useStepList,
  useSuggestions,
  useTableSummary,
} from "@/shared/wrangler/use-wrangler-panel"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

const line = tokens.colorNeutralStroke2

const useStyles = makeStyles({
  panel: {
    boxSizing: "border-box",
    flexShrink: 0,
    height: "40%",
    overflowY: "auto",
    borderBottom: `${tokens.strokeWidthThin} solid ${line}`,
    "@container (min-width: 768px)": {
      display: "flex",
      flexDirection: "column",
      width: "288px",
      height: "auto",
      overflowY: "visible",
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
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalS,
    ":hover": { backgroundColor: tokens.colorSubtleBackgroundHover },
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
  content: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalM,
  },
  muted: { color: tokens.colorNeutralForeground3 },
  note: { margin: 0, fontSize: tokens.fontSizeBase200 },
  scroll: {
    "@container (min-width: 768px)": {
      flexGrow: 1,
      flexBasis: 0,
      minHeight: 0,
      overflowY: "auto",
    },
  },
  grow: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  block: { display: "block" },
  truncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  summaryContent: {
    gap: tokens.spacingVerticalL,
    paddingTop: tokens.spacingVerticalXS,
  },
  shape: {
    margin: 0,
    paddingBlock: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    fontWeight: tokens.fontWeightSemibold,
    fontVariantNumeric: "tabular-nums",
    textAlign: "center",
  },
  types: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    margin: 0,
    fontSize: tokens.fontSizeBase200,
  },
  type: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  typeMark: {
    flexShrink: 0,
    width: "28px",
    color: tokens.colorNeutralForeground3,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase100,
  },
  countBadge: {
    flexShrink: 0,
    margin: 0,
    paddingInline: tokens.spacingHorizontalSNudge,
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontVariantNumeric: "tabular-nums",
  },
  scrollList: {
    maxHeight: "256px",
    overflowY: "auto",
    paddingInline: tokens.spacingHorizontalXS,
    paddingBottom: tokens.spacingVerticalS,
  },
  rowItem: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    width: "100%",
  },
  itemNote: {
    flexShrink: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontVariantNumeric: "tabular-nums",
  },
  emptyList: {
    paddingInline: tokens.spacingHorizontalM,
    paddingBottom: tokens.spacingVerticalM,
  },
  stepsSection: {
    flexShrink: 0,
    "@container (min-width: 768px)": { maxHeight: "40%", overflowY: "auto" },
    borderTop: `${tokens.strokeWidthThin} solid ${line}`,
  },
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

function Section({
  title,
  note,
  closed = false,
  needed = false,
  className,
  children,
}: {
  title: string
  note?: string
  /** Starts closed. */
  closed?: boolean
  /** Opens it, and is true while it has to stay in view. */
  needed?: boolean
  className?: string
  children: ReactNode
}) {
  const styles = useStyles()
  const Closed =
    useFluent().dir === "rtl" ? ChevronLeft16Regular : ChevronRight16Regular
  return (
    <details
      ref={useOpenSection(needed)}
      open={!closed}
      className={mergeClasses(styles.section, className)}
    >
      <summary className={styles.summary}>
        <span aria-hidden data-open className={styles.chevron}>
          <ChevronDown16Regular />
        </span>
        <span aria-hidden data-closed className={styles.chevron}>
          <Closed />
        </span>
        <h2 className={mergeClasses(styles.heading, styles.grow)}>{title}</h2>
        {note ? <span className={styles.countBadge}>{note}</span> : null}
      </summary>
      {children}
    </details>
  )
}

function Summary() {
  const styles = useStyles()
  const { text } = useWrangler()
  const { shape, quality, types, columns } = useTableSummary()
  return (
    <>
      <Section title={text.summary}>
        <div className={mergeClasses(styles.content, styles.summaryContent)}>
          <p className={styles.shape}>{shape}</p>
          <Shares shares={quality} />
          <dl className={styles.types}>
            {types.map(({ type, mark, label, count }) => (
              <div key={type} className={styles.type}>
                <span aria-hidden className={styles.typeMark}>
                  {mark}
                </span>
                <dt className={styles.grow}>{label}</dt>
                <dd className={styles.countBadge}>{count}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
      <Section title={text.columns} note={String(columns.length)} closed>
        <ul className={mergeClasses(styles.list, styles.scrollList)}>
          {columns.map((column) => (
            <li key={column.name}>
              <button
                type="button"
                aria-pressed={column.selected}
                className={mergeClasses(styles.item, styles.rowItem)}
                onClick={column.select}
              >
                <span aria-hidden className={styles.typeMark}>
                  {column.mark}
                </span>
                <span className={mergeClasses(styles.grow, styles.truncate)}>
                  {column.name}
                </span>
                {column.missing ? (
                  <span title={column.missingLabel} className={styles.itemNote}>
                    {column.missing}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}

function Suggestions() {
  const styles = useStyles()
  const { text } = useWrangler()
  const suggestions = useSuggestions()
  return (
    <Section
      title={text.suggestions}
      note={suggestions.length ? String(suggestions.length) : undefined}
    >
      {suggestions.length ? (
        <ul className={mergeClasses(styles.list, styles.scrollList)}>
          {suggestions.map(({ key, title, column, count, start }) => (
            <li key={key}>
              <button
                type="button"
                className={mergeClasses(styles.item, styles.rowItem)}
                onClick={start}
              >
                <span className={styles.grow}>
                  <span className={mergeClasses(styles.block, styles.truncate)}>
                    {title}
                  </span>
                  {column === undefined ? null : (
                    <span
                      className={mergeClasses(
                        styles.block,
                        styles.truncate,
                        styles.itemNote
                      )}
                    >
                      {column}
                    </span>
                  )}
                </span>
                <span className={styles.countBadge}>{count}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p
          className={mergeClasses(styles.note, styles.muted, styles.emptyList)}
        >
          {text.noSuggestions}
        </p>
      )}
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
    <Section title={text.operations} needed={draft !== undefined}>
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
  const { original, steps, clear } = useStepList()
  return (
    <Section
      title={text.steps}
      note={steps.length ? String(steps.length) : undefined}
      className={styles.stepsSection}
    >
      <div className={styles.steps}>
        <div className={styles.step}>
          <button
            type="button"
            {...original}
            className={mergeClasses(styles.item, styles.stepButton)}
          >
            {text.originalData}
          </button>
          {clear ? (
            <Button appearance="subtle" size="small" onClick={clear}>
              {text.clearSteps}
            </Button>
          ) : null}
        </div>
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
  const { wrangler, text, readOnly } = useWrangler()
  return (
    <section
      aria-label={readOnly ? text.summary : text.panel}
      data-slot="data-wrangler-panel"
      className={styles.panel}
    >
      <div className={styles.scroll}>
        <div hidden={wrangler.draft !== undefined}>
          <Summary />
          {readOnly ? null : <Suggestions />}
        </div>
        {readOnly ? null : <Operations />}
      </div>
      {readOnly ? null : <Steps />}
    </section>
  )
}
