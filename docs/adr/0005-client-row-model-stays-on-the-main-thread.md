# The Client Row Model stays on the main thread

The Client Row Model sorts, filters and groups on the main thread with v9's stock row models. We measured TanStack's experimental worker row model (`@tanstack/react-table/experimental-worker-plugin`) with the speed benchmark (`apps/web/benchmark`, 100,000 rows × 100 columns) and did not adopt it.

|                            | Main thread                | Worker (main thread blocked) |
| -------------------------- | -------------------------- | ---------------------------- |
| Load new data              | 25 ms                      | 1,100 ms (640 ms)            |
| Sort a number column       | 100–130 ms                 | 175 ms (2 ms)                |
| Filter a text column       | 4 ms (50 ms first time)    | 60 ms (0.5 ms)               |
| Group by a 20-value column | 5 ms (30–45 ms first time) | 45 ms (6 ms)                 |

Measured on an Apple-silicon laptop. With the CPU slowed 3× to stand in for a CI runner, a main-thread sort takes about 450 ms.

The worker frees the main thread during a sort, but it copies the whole dataset into the worker every time the data changes, which blocks the main thread for longer than any sort does. Every edit, paste, fill or Edit Transaction undo changes the data, so an editable Grid would pay that copy on every change. The worker also needs thread-portable columns (`accessorKey` only, no closures), which rules out `accessorFn`, our data types' `format` functions and consumer sort and filter functions. It is a proof of concept, and its results arrive a moment later than the state change, which complicates selection and editing.

Revisit this if the worker plugin learns to send data changes incrementally or without a copy, or if the benchmark's main-thread sort limit starts failing. The benchmark keeps measuring the worker on every CI run so the comparison stays current.
