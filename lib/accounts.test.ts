import assert from "node:assert/strict";
import { test } from "node:test";
import { accountMessage, checkAccountForm, checkNewPassword, cleanDisplayName, pageAfterLogin } from "./accounts.ts";
import { UserError } from "./names.ts";

test("names are tidied, and empty or long ones refused", () => {
  assert.equal(cleanDisplayName("  Ana   Maria "), "Ana Maria");
  assert.throws(() => cleanDisplayName("   "), UserError);
  assert.throws(() => cleanDisplayName("a".repeat(41)), UserError);
});

test("passwords keep their spaces and need eight characters", () => {
  assert.equal(checkNewPassword(" 1234567"), " 1234567");
  assert.throws(() => checkNewPassword("1234567"), UserError);
});

test("forms say what to fix, box by box", () => {
  const good = { name: "Ana", email: "ana@example.com", password: "longenough1", confirm: "longenough1" };
  for (const mode of ["sign-in", "sign-up", "reset"] as const) assert.deepEqual(checkAccountForm(mode, good), {});
  assert.deepEqual(Object.keys(checkAccountForm("sign-up", { name: " ", email: "ana@", password: "short", confirm: "" })), ["name", "email", "password"]);
  assert.match(checkAccountForm("sign-up", { ...good, confirm: "longenough2" }).confirm!, /don’t match/);
  assert.deepEqual(Object.keys(checkAccountForm("sign-in", { ...good, password: "" })), ["password"]);
  assert.deepEqual(checkAccountForm("reset", { ...good, password: "" }), {});
});

test("account problems never show raw technical messages", () => {
  assert.match(accountMessage({ code: "auth/invalid-credential", message: "raw" }), /don’t match/);
  assert.match(accountMessage({ code: "auth/network-request-failed" }), /can’t reach/);
  assert.equal(accountMessage({ code: "toString", message: "raw" }), "Something went wrong. Try again.");
  assert.equal(accountMessage(null), "Something went wrong. Try again.");
});

test("logging in only ever leads to a page of this site", () => {
  assert.equal(pageAfterLogin("/discover?q=paris"), "/discover?q=paris");
  for (const bad of [null, "", "boards", "https://bad.example", "//bad.example", "/\\bad.example", "/\t/bad.example", "/login?next=/login", "/signup"]) {
    assert.equal(pageAfterLogin(bad), "/discover", String(bad));
  }
});
