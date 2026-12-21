import fs from "node:fs";
import path from "node:path";
import type { Store } from "./store.ts";
import { nowIso } from "./store.ts";
import type { Route } from "./types.ts";

export type Notifier = {
  /** Sends plain text to a chat. Resolves false when there is no channel to send through. */
  send(route: Route | undefined, text: string): Promise<boolean>;
  /** Tells the owner. Always recorded in the outbox, delivered when a channel is known. */
  tellOwner(text: string): Promise<boolean>;
  /** Starts an agent turn in someone's chat session, so the helper speaks first. */
  nudge(agentId: string, sessionKey: string, route: Route, text: string): Promise<boolean>;
};

export function createNotifier(api: any, store: Store): Notifier {
  const outbox = path.join(store.dir, "outbox.jsonl");

  const record = (entry: Record<string, unknown>) => {
    fs.mkdirSync(store.dir, { recursive: true });
    fs.appendFileSync(outbox, `${JSON.stringify({ at: nowIso(), ...entry })}\n`);
  };

  const send = async (route: Route | undefined, text: string): Promise<boolean> => {
    if (!route?.channel || !route.to || route.channel === "webchat") return false;
    try {
      const adapter = await api.runtime.channel.outbound.loadAdapter(route.channel);
      if (!adapter?.sendText) return false;
      await adapter.sendText({ cfg: api.runtime.config.current(), to: route.to, text, accountId: route.accountId ?? undefined });
      return true;
    } catch (error) {
      api.logger.warn(`[sticky] could not send to ${route.channel}: ${String(error)}`);
      return false;
    }
  };

  return {
    send,

    async tellOwner(text: string): Promise<boolean> {
      const owner = store.getOwner();
      const delivered = await send(owner, text);
      record({ to: "owner", delivered, text });
      // The owner's own agent should know what was sent, so a reply like
      // "tell her to wait for me" has something to refer to.
      if (owner?.sessionKey) {
        try {
          api.runtime.system.enqueueSystemEvent(`[Sticky alert sent to you] ${text}`, { sessionKey: owner.sessionKey, agentId: "main" });
        } catch (error) {
          api.logger.warn(`[sticky] could not queue owner context: ${String(error)}`);
        }
      }
      return delivered;
    },

    async nudge(agentId: string, sessionKey: string, route: Route, text: string): Promise<boolean> {
      record({ to: sessionKey, nudge: true, text });
      try {
        await api.runtime.system.enqueueSessionEvent(text, {
          agentId,
          sessionKey,
          deliveryContext: route.channel && route.to ? { channel: route.channel, to: route.to, accountId: route.accountId } : undefined,
          idempotencyKey: `sticky:${sessionKey}:${text.slice(0, 60)}:${new Date().toISOString().slice(0, 10)}`,
        });
        return true;
      } catch (error) {
        api.logger.warn(`[sticky] could not nudge ${sessionKey}: ${String(error)}`);
        return false;
      }
    },
  };
}
