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
  if (url.origin !== home || ["/login", "/signup", "/forgot-password"].includes(url.pathname)) return "/discover";
  return url.pathname + url.search;
}

export function checkNewPassword(password: string): string {
  if (password.length < MIN_PASSWORD) throw new UserError(`Use at least ${MIN_PASSWORD} characters for your password.`);
  return password;
}

export type SignInMode = "sign-in" | "sign-up" | "reset";
export type AccountFormErrors = Partial<Record<"name" | "email" | "password" | "confirm", string>>;

/** What needs fixing before a form is sent, in the order the boxes appear. */
export function checkAccountForm(mode: SignInMode, form: { name: string; email: string; password: string; confirm: string }): AccountFormErrors {
  const errors: AccountFormErrors = {};
  const check = (field: keyof AccountFormErrors, test: () => unknown) => {
    try {
      test();
    } catch (error) {
      errors[field] = (error as Error).message;
    }
  };
  if (mode === "sign-up") check("name", () => cleanDisplayName(form.name));
  const email = form.email.trim();
  if (!email) errors.email = "Type your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "That doesn’t look like an email address. It should be like name@example.com.";
  if (mode === "sign-in" && !form.password) errors.password = "Type your password.";
  if (mode === "sign-up") {
    check("password", () => checkNewPassword(form.password));
    if (!errors.password && form.confirm !== form.password) errors.confirm = "The two passwords don’t match.";
  }
  return errors;
}

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don’t match an account.",
  "auth/user-not-found": "That email and password don’t match an account.",
  "auth/wrong-password": "That email and password don’t match an account.",
  "auth/email-already-in-use": "There’s already an account with that email. Try logging in.",
  "auth/invalid-email": "Check your email address.",
  "auth/missing-password": "Type your password.",
  "auth/weak-password": "Choose a stronger password.",
  "auth/password-does-not-meet-requirements": "Choose a stronger password.",
  "auth/user-disabled": "This account has been turned off.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes, then try again.",
  "auth/requires-recent-login": "Log out and back in, then try again.",
  "auth/user-token-expired": "You’ve been logged out. Log in again.",
  "auth/network-request-failed": "VOW can’t reach its account service. Check your connection and try again.",
  "auth/timeout": "VOW can’t reach its account service. Check your connection and try again.",
  "auth/popup-blocked": "Your browser blocked Google’s window. Allow pop-ups for VOW, then try again.",
  "auth/account-exists-with-different-credential": "That email already has a VOW account. Log in with your password.",
  "auth/user-mismatch": "That’s a different Google account. Choose the one you use for VOW.",
  "auth/unauthorized-domain": "Google login isn’t set up for this address yet.",
  // These four mean the Firebase project needs setting up, which only its owner can do.
  "auth/operation-not-allowed": "This way of logging in isn’t turned on yet.",
  "auth/configuration-not-found": "This way of logging in isn’t turned on yet.",
  "auth/invalid-api-key": "The Firebase settings aren’t right. Copy them again.",
  "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "The Firebase settings aren’t right. Copy them again.",
};

/** Turns any problem from the account service into something a person can act on. */
export function accountMessage(error: unknown): string {
  if (error instanceof UserError) return error.message;
  const code = (error as { code?: string } | null)?.code;
  return code && Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : "Something went wrong. Try again.";
}
