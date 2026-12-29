# Help

Every Grid has Help for the people who use it: a basic guide, the keyboard shortcuts, and tips by category. The **?** at the bottom of the side panel opens it, and so does Ctrl+/ (Cmd+/ on a Mac) in a Grid without one.

Help describes only what that Grid can do. A Grid that can't be edited shows nothing about editing. The keys are drawn for the user's own keyboard, so a Mac shows ⌘ and ⌥.

## Read Help beside the Grid

Help opens as a popup. In a Grid with a side panel, the **Open in side panel** button at the top of the popup moves it there, on the same topic, so people can read a tip and try it in the Grid.

- **Open in popup** moves it back.
- Ctrl+/ in the Grid goes into Help while it is in the side panel.
- Closing Help, with its button, Escape or the **?**, brings back the panel that was open before. The next time, Help opens as a popup again.

A Grid without a `sidePanel` has the popup only.

## The Accessibility topic

It tells people how to use the Grid without a mouse and with a screen reader, and what it does for reduced motion and touch. Like the rest of Help, it names only what that Grid can do.

It makes no claim to meet a standard such as WCAG, since that depends on your whole page: your colors, your own cells and the text around the Grid. If you have an accessibility statement or a contact, add it as a section:

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  helpTopics={(topics) =>
    topics.map((topic) =>
      topic.id === "accessibility"
        ? {
            ...topic,
            sections: [
              ...topic.sections,
              {
                id: "contact",
                title: "Contact us",
                content: <a href="/accessibility">Accessibility statement</a>,
              },
            ],
          }
        : topic
    )
  }
/>
```

## Take Help away

```tsx
<DataGrid aria-label="Orders" data={orders} columns={columns} disableHelp />
```

This removes the button and Ctrl+/. All other shortcuts keep working.

## Add your own topics

`helpTopics` gets the built-in topics and returns the ones to show, in order.

```tsx
<DataGrid
  aria-label="Orders"
  data={orders}
  columns={columns}
  sidePanel
  helpTopics={(topics) => [
    ...topics,
    {
      id: "orders",
      title: "About orders",
      sections: [
        {
          id: "status",
          title: "Order status",
          tips: ["A shipped order can no longer be changed."],
          shortcuts: [{ keys: ["Mod+S"], label: "Save the page" }],
        },
      ],
    },
  ]}
/>
```

- `Mod` is Cmd on a Mac and Ctrl elsewhere.
- A section can also have `content`, for anything React can draw.
- To remove a topic, filter it out by its `id`: `basics`, `shortcuts`, `sort-filter`, `columns`, `rows`, `select-copy`, `editing`, `accessibility` or `views-export`.

## Translate it

The popup's own words, such as its title and search box, are in the [`text` option](appearance.md). Return translated topics from `helpTopics`.

## Open it from code

Call `grid.openHelp()` and `grid.closeHelp()`.
