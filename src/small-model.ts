/**
 * One question to OpenClaw's small "utility" model: no tools, no chat history, a JSON answer.
 *
 * About one call in a hundred was seen to hang for a minute, while a normal one takes three
 * seconds. So each try gets its own short limit, and a second try follows a hung first one.
 */
export type SmallModelJob<T> = { name: string; systemPrompt: string; input: string; outputSchema?: object; read: (text: string) => T | undefined; triesMs: number[] };

export async function askSmallModel<T>(api: any, job: SmallModelJob<T>): Promise<T | undefined> {
  const llm = api.runtime?.llm;
  if (typeof llm?.complete !== "function") return undefined;
  for (const timeoutMs of job.triesMs) {
    try {
      // No agent id is passed: naming the helper would need an extra trust setting,
      // and these jobs need nothing from the helper.
      const result = await llm.complete({
        messages: [{ role: "user", content: job.input }],
        systemPrompt: job.systemPrompt,
        outputSchema: job.outputSchema,
        useUtilityModel: true,
        purpose: `sticky.${job.name}`,
        maxTokens: 400,
        execution: { mode: "isolated-agent-runtime", timeoutMs },
      });
      const answer = result?.stopReason === "error" ? undefined : job.read(String(result?.text ?? ""));
      if (answer) return answer;
      api.logger?.warn?.(`[sticky] ${job.name}: unreadable answer (${result?.stopReason ?? "no stop reason"})`);
    } catch (error) {
      api.logger?.warn?.(`[sticky] ${job.name}: ${String((error as any)?.code ?? error)}`);
    }
  }
  return undefined;
}
