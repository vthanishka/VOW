import { UserError } from "./names.ts";

export const MIN_PASSWORD = 8;
export const MAX_DISPLAY_NAME = 40;

export function cleanDisplayName(input: string): string {
  const name = input.trim().replace(/\s+/g, " ");
  if (!name) throw new UserError("Tell us what to call you.");
  if (name.length > MAX_DISPLAY_NAME) throw new UserError(`Use ${MAX_DISPLAY_NAME} characters or fewer for your name.`);
  return name;
}

/** Where to go after logging in. Only pages of this site, so a link can't send someone elsewhere. */
export function pageAfterLogin(next: string | null): string {
  const home = "https://vow.invalid";
  if (!next?.startsWith("/") || !URL.canParse(next, home)) return "/discover";
  const url = new URL(next, home);
  if (url.origin !== home || url.pathname === "/login") return "/discover";
  return url.pathname + url.search;
}

export function checkNewPassword(password: string): string {
  if (password.length < MIN_PASSWORD) throw new UserError(`Use at least ${MIN_PASSWORD} characters for your password.`);
  return password;
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don’t match an account.",
  email_not_confirmed: "Confirm your email first, using the link we sent you.",
  user_already_exists: "There’s already an account with that email. Try logging in.",
  email_exists: "There’s already an account with that email. Try logging in.",
  email_address_invalid: "Check your email address.",
  validation_failed: "Check your email address and password.",
  email_address_not_authorized: "VOW can’t send email to that address yet.",
  weak_password: "Choose a stronger password.",
  same_password: "That’s already your password. Choose a different one.",
  signup_disabled: "New accounts are turned off right now.",
  email_provider_disabled: "Logging in by email is turned off right now.",
  over_email_send_rate_limit: "Too many emails were sent. Wait an hour, then try again.",
  over_request_rate_limit: "Too many tries. Wait a few minutes, then try again.",
  otp_expired: "That link has expired or was already used. Ask for a new one.",
  session_not_found: "You’ve been logged out. Log in again.",
};

/** Turns any problem from the account service into something a person can act on. */
export function accountMessage(error: unknown): string {
  if (error instanceof UserError) return error.message;
  const { code, name, status } = (error ?? {}) as { code?: string; name?: string; status?: number };
  if (code && Object.hasOwn(MESSAGES, code)) return MESSAGES[code];
  if (name === "AuthRetryableFetchError" || (status ?? 0) >= 500) return "VOW can’t reach its account service. Check your connection and try again.";
  return "Something went wrong. Try again.";
}
