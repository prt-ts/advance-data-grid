"use client"

import {
  Button,
  Dialog,
  DialogSurface,
  DialogTitle,
  makeStyles,
  mergeClasses,
  SearchBox,
  Select,
  tokens,
} from "@fluentui/react-components"
import {
  Dismiss20Regular,
  PanelLeft20Regular,
  PanelRight20Regular,
  Window20Regular,
} from "@fluentui/react-icons"
import { Fragment, useRef } from "react"

import type { DataGridHelpSection } from "@/headless/help-feature"
import { useFocusReturn } from "@/fluent/use-focus-return"
import { getHelpKeys } from "@/shared/help/help-keys"
import { useHelp } from "@/shared/help/use-help"
import type { HelpDialogProps, HelpPanelProps } from "@/shared/use-help-open"
import { visuallyHidden } from "@/shared/use-filter-row"

const narrow = "@media (max-width: 640px)"
const line = `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`
const focusRing = {
  outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
  outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
}

const useStyles = makeStyles({
  surface: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    width: "calc(100% - 32px)",
    maxWidth: "768px",
    height: "min(576px, calc(100dvh - 32px))",
    padding: 0,
    overflow: "hidden",
  },
  bar: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    gap: tokens.spacingHorizontalM,
    paddingBlock: tokens.spacingVerticalM,
    paddingInline: tokens.spacingHorizontalL,
    borderBottom: line,
  },
  search: { marginInlineStart: "auto", width: "224px", maxWidth: "50%" },
  actions: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    gap: tokens.spacingHorizontalXS,
  },
  side: { display: "flex", flexDirection: "column", flexGrow: 1 },
  sideBar: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingHorizontalM,
    borderBottom: line,
  },
  sideTitle: {
    marginInlineEnd: "auto",
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  sideSearch: { width: "100%", maxWidth: "100%", boxSizing: "border-box" },
  // in a low Grid the whole side panel scrolls instead
  sidePanel: { minHeight: "160px", padding: tokens.spacingHorizontalL },
  main: {
    display: "flex",
    flexGrow: 1,
    minHeight: 0,
    [narrow]: { flexDirection: "column" },
  },
  topics: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: tokens.spacingVerticalXXS,
    boxSizing: "border-box",
    width: "208px",
    padding: tokens.spacingHorizontalS,
    overflow: "auto",
    backgroundColor: tokens.colorNeutralBackground2,
    [narrow]: { flexDirection: "row", width: "100%" },
  },
  topic: {
    flexShrink: 0,
    margin: 0,
    paddingBlock: tokens.spacingVerticalSNudge,
    paddingInline: tokens.spacingHorizontalMNudge,
    border: "none",
    borderRadius: tokens.borderRadiusMedium,
    font: "inherit",
    textAlign: "start",
    color: tokens.colorNeutralForeground2,
    backgroundColor: "transparent",
    cursor: "pointer",
    ":hover": { backgroundColor: tokens.colorSubtleBackgroundHover },
    ":focus-visible": focusRing,
  },
  current: {
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  panel: {
    // holds the hidden key names, which would scroll the popup
    position: "relative",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 0,
    padding: tokens.spacingHorizontalXL,
    overflowY: "auto",
    outlineStyle: "none",
    ":focus-visible": focusRing,
  },
  heading: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  nextTopic: { marginTop: tokens.spacingVerticalXXL },
  section: { marginTop: tokens.spacingVerticalL },
  subheading: {
    margin: 0,
    fontSize: "inherit",
    fontWeight: tokens.fontWeightSemibold,
  },
  tips: {
    margin: 0,
    marginTop: tokens.spacingVerticalXS,
    paddingInlineStart: tokens.spacingHorizontalXL,
    color: tokens.colorNeutralForeground2,
  },
  shortcuts: { margin: 0, marginTop: tokens.spacingVerticalXS },
  shortcut: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalL,
    paddingBlock: tokens.spacingVerticalSNudge,
    ":not(:last-child)": { borderBottom: line },
  },
  muted: { color: tokens.colorNeutralForeground2 },
  keys: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: tokens.spacingHorizontalSNudge,
    margin: 0,
  },
  combination: { display: "inline-flex", gap: tokens.spacingHorizontalXS },
  key: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    minWidth: "20px",
    height: "20px",
    paddingInline: tokens.spacingHorizontalSNudge,
    border: line,
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: tokens.colorNeutralBackground3,
    fontFamily: "inherit",
    fontSize: tokens.fontSizeBase200,
    whiteSpace: "nowrap",
  },
})

/** The Help popup: topics on the left, the chosen one on the right. */
export default function DataGridHelpDialog({
  grid,
  open,
  opened,
  reading,
  onDock,
}: HelpDialogProps) {
  const styles = useStyles()
  const surface = useRef<HTMLDivElement>(null)
  useFocusReturn(open, surface)
  return (
    <Dialog
      open={open}
      onOpenChange={(_, { open: next }) => {
        if (!next) grid.closeHelp()
      }}
    >
      <DialogSurface
        ref={surface}
        data-slot="data-grid-help"
        dir={grid.getDirection()}
        className={styles.surface}
      >
        <PopupContent
          key={opened}
          grid={grid}
          reading={reading}
          onDock={onDock}
        />
      </DialogSurface>
    </Dialog>
  )
}

function PopupContent({
  grid,
  reading,
  onDock,
}: Pick<HelpDialogProps, "grid" | "reading" | "onDock">) {
  const styles = useStyles()
  const help = useHelp(grid, reading)
  const { text, topics, panelId } = help
  return (
    <>
      <div className={styles.bar}>
        <DialogTitle as="h2" action={null}>
          {text.help}
        </DialogTitle>
        <HelpSearch help={help} className={styles.search} />
        <div className={styles.actions}>
          {onDock ? (
            <Button
              appearance="subtle"
              icon={
                help.dir === "rtl" ? (
                  <PanelLeft20Regular />
                ) : (
                  <PanelRight20Regular />
                )
              }
              aria-label={text.helpToSidePanel}
              title={text.helpToSidePanel}
              onClick={() => onDock(help.reading)}
            />
          ) : null}
          <Button
            appearance="subtle"
            icon={<Dismiss20Regular />}
            aria-label={text.helpClose}
            onClick={() => grid.closeHelp()}
          />
        </div>
      </div>
      <div className={styles.main}>
        <nav aria-label={text.helpTopics} className={styles.topics}>
          {topics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              aria-current={topic.current || undefined}
              aria-controls={panelId}
              onClick={topic.choose}
              className={mergeClasses(
                styles.topic,
                topic.current && styles.current
              )}
            >
              {topic.title}
            </button>
          ))}
        </nav>
        <HelpText help={help} />
      </div>
    </>
  )
}

/** Help inside the side panel, beside the Grid: one column, with the topics in a list box. */
export function DataGridHelpPanel({
  grid,
  reading,
  onUndock,
  onClose,
}: HelpPanelProps) {
  const styles = useStyles()
  const help = useHelp(grid, reading)
  const { text, query, topics, panelId } = help
  return (
    <div data-slot="data-grid-side-help" className={styles.side}>
      <div className={styles.sideBar}>
        <div className={styles.actions}>
          {/* the side panel has the real heading */}
          <span aria-hidden className={styles.sideTitle}>
            {text.help}
          </span>
          <Button
            appearance="subtle"
            icon={<Window20Regular />}
            aria-label={text.helpToPopup}
            title={text.helpToPopup}
            onClick={() => onUndock(help.reading)}
          />
          <Button
            appearance="subtle"
            icon={<Dismiss20Regular />}
            aria-label={text.helpClose}
            onClick={onClose}
          />
        </div>
        <HelpSearch help={help} className={styles.sideSearch} />
        {query.trim() ? null : (
          <Select
            aria-label={text.helpTopics}
            aria-controls={panelId}
            value={help.reading.topic}
            onChange={(_, { value }) =>
              topics.find(({ id }) => id === value)?.choose()
            }
          >
            {topics.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </Select>
        )}
      </div>
      <HelpText help={help} className={styles.sidePanel} />
    </div>
  )
}

type Help = ReturnType<typeof useHelp>

const HelpSearch = ({
  help: { text, query, setQuery, panelId },
  className,
}: {
  help: Help
  className: string
}) => (
  <SearchBox
    aria-label={text.helpSearch}
    aria-controls={panelId}
    placeholder={text.helpSearch}
    value={query}
    onChange={(_, { value }) => setQuery(value)}
    className={className}
  />
)

function HelpText({
  help: { text, shown, panelId },
  className,
}: {
  help: Help
  className?: string
}) {
  const styles = useStyles()
  return (
    <div
      id={panelId}
      // scrolls with the keyboard, and starts at the top for each topic
      key={shown.map(({ id }) => id).join()}
      tabIndex={0}
      role="region"
      aria-label={shown.length === 1 ? shown[0]!.title : text.help}
      className={mergeClasses(styles.panel, className)}
    >
      <div role="status" className={styles.muted}>
        {shown.length ? null : text.helpNoMatches}
      </div>
      {shown.map((topic, index) => (
        <div key={topic.id} className={index ? styles.nextTopic : undefined}>
          <h3 className={styles.heading}>{topic.title}</h3>
          {topic.sections.map((section) => (
            <HelpSection
              key={section.id}
              section={section}
              or={text.helpKeysOr}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function HelpSection({
  section: { title, tips, shortcuts, content },
  or,
}: {
  section: DataGridHelpSection
  or: string
}) {
  const styles = useStyles()
  return (
    <section className={styles.section}>
      <h4 className={styles.subheading}>{title}</h4>
      {tips?.length ? (
        <ul className={styles.tips}>
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      ) : null}
      {shortcuts?.length ? (
        <dl className={styles.shortcuts}>
          {shortcuts.map(({ label, keys }) => (
            <div key={label} className={styles.shortcut}>
              <dt className={styles.muted}>{label}</dt>
              <dd className={styles.keys}>
                {keys.map((combination, index) => (
                  <Fragment key={combination}>
                    {index > 0 ? (
                      <span className={styles.muted}>{or}</span>
                    ) : null}
                    <Keys keys={combination} />
                  </Fragment>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {content}
    </section>
  )
}

function Keys({ keys }: { keys: string }) {
  const styles = useStyles()
  return (
    <span dir="ltr" className={styles.combination}>
      {getHelpKeys(keys).map(({ text, name }) => (
        <kbd key={text} className={styles.key}>
          {name ? (
            <>
              <span aria-hidden>{text}</span>
              <span style={visuallyHidden}>{name}</span>
            </>
          ) : (
            text
          )}
        </kbd>
      ))}
    </span>
  )
}
