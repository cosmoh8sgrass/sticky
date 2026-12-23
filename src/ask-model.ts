/**
 * One question to a model outside any chat: no tools, no history.
 *
 * On the test machine about one model call in twenty got no answer for a minute, while a normal
 * one takes three seconds. So each try gets its own short limit, and another follows a hung one.
 */
export type ModelJob<T> = {
  name: string;
  /** "small" is OpenClaw's utility model, "main" the model the agents use. */
  size: "small" | "main";
  systemPrompt: string;
  input: string;
  outputSchema?: object;
  read: (text: string) => T | undefined;
  /** The limit of each try. */
  triesMs: number[];
  /**
   * For an answer someone is waiting for: the next try starts after this long, and the one before it goes on.
   * The first answer counts. A hung call costs no more than this, and on a slow computer nothing starts from zero.
   */
  nextAfterMs?: number;
  maxTokens?: number;
};

export async function askModel<T>(api: any, job: ModelJob<T>): Promise<T | undefined> {
  const llm = api.runtime?.llm;
  if (typeof llm?.complete !== "function") return undefined;
  const ask = async (timeoutMs: number): Promise<T | undefined> => {
    try {
      // No agent id is passed: naming the helper would need an extra trust setting,
      // and these jobs need nothing from the helper.
      const result = await llm.complete({
        messages: [{ role: "user", content: job.input }],
        systemPrompt: job.systemPrompt,
        outputSchema: job.outputSchema,
        useUtilityModel: job.size === "small",
        purpose: `sticky.${job.name}`,
        maxTokens: job.maxTokens ?? 800,
        execution: { mode: "isolated-agent-runtime", timeoutMs },
      });
      const answer = result?.stopReason === "error" ? undefined : job.read(String(result?.text ?? ""));
      if (answer) return answer;
      api.logger?.warn?.(`[sticky] ${job.name}: unreadable answer (${result?.stopReason ?? "no stop reason"})`);
    } catch (error) {
      api.logger?.warn?.(`[sticky] ${job.name}: ${String((error as any)?.code ?? error)}`);
    }
    return undefined;
  };
  const tries: Promise<T | undefined>[] = [];
  for (const timeoutMs of job.triesMs) {
    tries.push(ask(timeoutMs));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const patience = job.nextAfterMs ? [new Promise<undefined>((resolve) => (timer = setTimeout(resolve, job.nextAfterMs)))] : [];
    const answer = await Promise.race([firstAnswer(tries), ...patience]);
    clearTimeout(timer);
    if (answer) return answer;
  }
  return firstAnswer(tries);
}

/** The first of these to come back with something, or undefined when none does. */
async function firstAnswer<T>(tries: Promise<T | undefined>[]): Promise<T | undefined> {
  return Promise.any(tries.map(async (attempt) => (await attempt) ?? Promise.reject(new Error("no answer")))).catch(() => undefined);
}
