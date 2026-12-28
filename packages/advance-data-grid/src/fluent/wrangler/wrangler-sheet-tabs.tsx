"use client"

import {
  Button,
  makeStyles,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Tab,
  TabList,
  tokens,
} from "@fluentui/react-components"
import { Delete16Regular, MoreHorizontal16Regular } from "@fluentui/react-icons"

import {
  useSheetTabs,
  type DataWranglerProps,
} from "@/shared/wrangler/use-wrangler-workspace"

const useStyles = makeStyles({
  bar: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    flexShrink: 0,
    overflowX: "auto",
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    paddingInline: tokens.spacingHorizontalS,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  count: {
    marginInlineStart: tokens.spacingHorizontalSNudge,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontVariantNumeric: "tabular-nums",
  },
  changed: {
    display: "inline-block",
    width: "6px",
    height: "6px",
    marginInlineStart: tokens.spacingHorizontalSNudge,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorBrandBackground,
  },
})

/** The tabs of the sheets, under every level, with what can be done with the shown one. */
export function WranglerSheetTabs({
  getMenuItems,
}: {
  getMenuItems: DataWranglerProps["sheetMenuItems"]
}) {
  const styles = useStyles()
  const { label, active, select, tabs, menu, removal } =
    useSheetTabs(getMenuItems)
  if (!tabs.length && !menu) return null
  return (
    <div className={styles.bar}>
      {tabs.length ? (
        <TabList
          size="small"
          aria-label={label}
          selectedValue={active}
          onTabSelect={(_, { value }) => select(String(value))}
        >
          {tabs.map(({ name, count, changed, props }) => (
            <Tab key={props.id} {...props}>
              {name}
              <span aria-hidden className={styles.count}>
                {count}
              </span>
              {changed ? <span aria-hidden className={styles.changed} /> : null}
            </Tab>
          ))}
        </TabList>
      ) : null}
      {menu ? (
        <Menu
          open={menu.open}
          onOpenChange={(_, { open }) => menu.setOpen(open)}
        >
          <MenuTrigger disableButtonEnhancement>
            <Button
              appearance="subtle"
              size="small"
              icon={<MoreHorizontal16Regular />}
              title={menu.label}
              aria-label={menu.label}
            />
          </MenuTrigger>
          <MenuPopover>
            <MenuList>
              {menu.items.map((item) => (
                <MenuItem
                  key={item.id}
                  disabled={item.disabled}
                  onClick={() => item.onSelect()}
                >
                  {item.label}
                </MenuItem>
              ))}
            </MenuList>
          </MenuPopover>
        </Menu>
      ) : null}
      {removal ? (
        <Button
          appearance="subtle"
          size="small"
          icon={<Delete16Regular />}
          title={removal.label}
          aria-label={removal.label}
          onClick={removal.remove}
        />
      ) : null}
    </div>
  )
}
