// About 2x what a 3x CPU throttle measures locally (BENCHMARK_CPU_THROTTLE=3), so CI runners pass
// comfortably and a real slowdown fails. Workers ignore the throttle.
export const limits = {
  scroll: { p95FrameWorkMs: 50, worstFrameMs: 250 },
  rowModels: {
    load: 300,
    sort: { first: 1500, median: 1000 },
    filter: { first: 1000, median: 100 },
    group: { first: 500, median: 100 },
  },
}
