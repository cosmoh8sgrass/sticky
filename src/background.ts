/**
 * Work that outlives the hook that started it.
 *
 * A hook's timers and promises keep that hook's scope, and OpenClaw refuses a model call from a
 * scope that has closed. About one case note in four was lost that way before this existed.
 */
export type Background = {
  run(work: () => unknown): void;
  later(ms: number, work: () => unknown): ReturnType<typeof setTimeout>;
};

export function createBackground(api: any): Background {
  // Absent on hosts that do not manage plugin instances, where there is no scope to leave.
  const outside = <T>(work: () => T): T => (api.lifecycle?.runInBackgroundContext ? api.lifecycle.runInBackgroundContext(work) : work());
  const run = (work: () => unknown): void => {
    // An error here has no caller left to catch it, and would otherwise take the gateway down.
    void (async () => outside(work))().catch((error) => api.logger?.warn?.(`[sticky] background work failed: ${String(error)}`));
  };
  return {
    run,
    later: (ms, work) => outside(() => setTimeout(() => run(work), ms)),
  };
}
