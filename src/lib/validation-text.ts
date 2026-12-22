import { moderateText } from "@shared/moderation.ts";
import { LIMITS, slugProblem } from "@shared/validation.ts";
import { PASSWORD_LIMITS, passwordProblem } from "@shared/keys.ts";
import { getMessages } from "@/i18n";

/** The shared checks return codes; these turn them into text in the current language. */
export function slugMessage(slug: string): string | null {
  const p = slugProblem(slug);
  if (!p) return null;
  const t = getMessages().errors.slug;
  return p === "short" ? t.short(LIMITS.slugMin) : p === "long" ? t.long(LIMITS.slugMax) : t[p];
}

export function passwordMessage(password: string, context: { slug: string; name: string }): string | null {
  const p = passwordProblem(password, context);
  if (!p) return null;
  const t = getMessages().errors.password;
  return p === "short" ? t.short(PASSWORD_LIMITS.min) : p === "long" ? t.long(PASSWORD_LIMITS.max) : t[p];
}

export function moderationMessage(text: string): string | null {
  const r = moderateText(text);
  return r.ok ? null : getMessages().errors.moderation[r.reason];
}
