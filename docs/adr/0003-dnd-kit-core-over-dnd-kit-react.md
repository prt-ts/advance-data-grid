# Drag and drop uses @dnd-kit/core, not @dnd-kit/react

Column reordering, row dragging and the Group Panel use the stable `@dnd-kit/core` and `@dnd-kit/sortable` (6.x). The newer `@dnd-kit/react` has a cleaner API but is still before 1.0 (0.5.x). A library that other apps depend on shouldn't pass that kind of instability on to them. Move to the new line once it reaches 1.0.
