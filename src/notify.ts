import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { clip, type Activity } from "./activity.ts";
import type { Store } from "./store.ts";
import { nowIso } from "./store.ts";
import type { Route } from "./types.ts";

/** Rows of buttons. `tap` comes back to taps.ts when one is pressed. */
export type Button = { text: string; tap: string };
export type Buttons = Button[][];

export const TAP_NAMESPACE = "sticky";

/** The part of an OpenClaw reply that carries buttons. Telegram draws them; other channels show the text alone. */
export function withButtons(buttons: Buttons | undefined): { channelData?: { telegram: { buttons: { text: string; callback_data: string }[][] } } } {
  if (!buttons?.length) return {};
  return { channelData: { telegram: { buttons: buttons.map((row) => row.map((button) => ({ text: button.text, callback_data: `${TAP_NAMESPACE}:${button.tap}` }))) } } };
}

export type Notifier = {
  /** Sends plain text to a chat. Resolves false when there is no channel to send through. */
  send(route: Route | undefined, text: string, buttons?: Buttons): Promise<boolean>;
  /** Tells the owner. Always recorded in the outbox, delivered when a channel is known. */
  tellOwner(text: string, aboutSession?: string, buttons?: Buttons): Promise<boolean>;
  /** Lets an agent know something in its next turn, without starting one. */
  note(sessionKey: string, text: string): void;
  /** Starts an agent turn in someone's chat session, so the helper speaks first. The same text goes out once a day, unless `repeat` is set. */
  nudge(agentId: string, sessionKey: string, route: Route, text: string, options?: { repeat?: boolean }): Promise<boolean>;
};

export function createNotifier(api: any, store: Store, activity?: Activity): Notifier {
  const outbox = path.join(store.dir, "outbox.jsonl");

  const record = (entry: Record<string, unknown>) => {
    fs.mkdirSync(store.dir, { recursive: true });
    fs.appendFileSync(outbox, `${JSON.stringify({ at: nowIso(), ...entry })}\n`);
  };

  const send = async (route: Route | undefined, text: string, buttons?: Buttons): Promise<boolean> => {
    if (!route?.channel || !route.to || route.channel === "webchat") return false;
    try {
      const adapter = await api.runtime.channel.outbound.loadAdapter(route.channel);
      if (!adapter?.sendText) return false;
      const message = { cfg: api.runtime.config.current(), to: route.to, text, accountId: route.accountId ?? undefined };
      if (buttons?.length && route.channel === "telegram" && adapter.sendPayload) await adapter.sendPayload({ ...message, payload: { text, ...withButtons(buttons) } });
      else await adapter.sendText(message);
      return true;
    } catch (error) {
      api.logger.warn(`[sticky] could not send to ${route.channel}: ${String(error)}`);
      return false;
    }
  };

  const note = (sessionKey: string, text: string): void => {
    try {
      api.runtime.system.enqueueSystemEvent(text, { sessionKey, agentId: "main" });
    } catch (error) {
      api.logger.warn(`[sticky] could not queue owner context: ${String(error)}`);
    }
  };

  return {
    send,

    async tellOwner(text: string, aboutSession?: string, buttons?: Buttons): Promise<boolean> {
      const owner = store.getOwner();
      const delivered = await send(owner, text, buttons);
      record({ to: "owner", delivered, text });
      activity?.add({ kind: "alert", session: aboutSession, title: delivered ? "delivered to the owner's chat" : "NOT delivered: no owner chat is known yet", detail: text.split("\n")[0] });
      // The owner's own agent should know what was sent, so a reply like
      // "tell her to wait for me" has something to refer to.
      if (owner?.sessionKey) note(owner.sessionKey, `[Sticky alert sent to you] ${text}`);
      return delivered;
    },

    note,

    async nudge(agentId: string, sessionKey: string, route: Route, text: string, { repeat = false } = {}): Promise<boolean> {
      record({ to: sessionKey, nudge: true, text });
      activity?.add({ kind: "nudge", agent: agentId, title: clip(text, 140) });
      try {
        // The target is captured first so the event cannot land in a chat that was reset in between.
        const expectedTarget = await api.runtime.system.captureSessionEventTarget(agentId, sessionKey);
        const digest = crypto.createHash("sha256").update(`${sessionKey}\n${text}`).digest("hex").slice(0, 20);
        const receipt = api.runtime.system.enqueueSessionEvent(text, {
          agentId,
          sessionKey,
          expectedTarget,
          deliveryContext: route.channel && route.to ? { channel: route.channel, to: route.to, accountId: route.accountId } : undefined,
          // The rounds may run twice in a day and must not ask twice. An owner who says something twice means it.
          idempotencyKey: `sticky:${digest}:${repeat ? crypto.randomUUID() : new Date().toISOString().slice(0, 10)}`,
        });
        const admission = await receipt.accepted;
        if (!admission.ok) throw new Error(admission.error ?? "not admitted");
        return true;
      } catch (error) {
        api.logger.warn(`[sticky] could not nudge ${sessionKey}: ${String(error)}`);
        return false;
      }
    },
  };
}
