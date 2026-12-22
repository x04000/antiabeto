import { LIMITS } from "@shared/validation.ts";
import { getMessages } from "@/i18n";
import { APP_MODE } from "../config";
import { supabaseBackend } from "./supabase";
import { ApiError, type Backend } from "./types";

export * from "./types";

/** null when the build is misconfigured: callers must show the config error, never fake a save. */
export const backend: Backend | null =
  APP_MODE === "supabase" ? translated(supabaseBackend) : APP_MODE === "demo" ? translated(demoProxy()) : null;

/**
 * The server answers in Spanish with a stable error code. Every message the UI
 * shows is looked up by that code in the reader's language; the server text is
 * only the fallback for a code this build does not know yet.
 */
export function localizeError(err: unknown): unknown {
  if (!(err instanceof ApiError)) return err;
  const m = getMessages().errors;
  if (err.code.startsWith("moderated_")) {
    const text = m.moderation[err.code.slice("moderated_".length) as keyof typeof m.moderation];
    return text ? new ApiError(err.status, err.code, text) : err;
  }
  const entry = m.codes[err.code as keyof typeof m.codes] ?? (err.code.startsWith("http_") ? m.codes.http : undefined);
  if (entry === undefined) return err;
  const limit = { name_too_long: LIMITS.treeName, message_long: LIMITS.messageMax, sender_long: LIMITS.senderName }[err.code] ?? 0;
  return new ApiError(err.status, err.code, typeof entry === "function" ? entry(limit) : entry);
}

function translated(api: Backend): Backend {
  return new Proxy(api, {
    get(target, method: string | symbol) {
      const fn = target[method as keyof Backend];
      if (typeof fn !== "function") return fn;
      return async (...args: unknown[]) => {
        try {
          const res = await (fn as (...a: unknown[]) => Promise<unknown>)(...args);
          // check-slug carries its refusal as data, not as an error.
          if (method === "checkSlug" && res && typeof res === "object" && "available" in res && !(res as { available: boolean }).available) {
            const slug = String(args[0] ?? "");
            const { slugMessage } = await import("@/lib/validation-text");
            return { available: false, reason: slugMessage(slug) ?? getMessages().errors.codes.slug_taken };
          }
          return res;
        } catch (err) {
          throw localizeError(err);
        }
      };
    },
  });
}

/** The demo backend is loaded on first use; production builds alias it to an inert stub. */
function demoProxy(): Backend {
  const load = () => import("@/lib/api/demo").then((m) => m.demoBackend);
  return new Proxy({} as Backend, {
    // "then" must stay undefined or the proxy would look like a promise to `await`.
    get: (_target, method: string | symbol) =>
      method === "then" || typeof method === "symbol" ? undefined : async (...args: unknown[]) => {
        const real = await load();
        return (real[method as keyof Backend] as (...a: unknown[]) => unknown)(...args);
      },
  });
}
