import assert from "node:assert/strict";
import { test } from "node:test";
import { accountMessage, checkNewPassword, cleanDisplayName, pageAfterLogin } from "./accounts.ts";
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

test("account problems never show raw technical messages", () => {
  assert.match(accountMessage({ code: "invalid_credentials", message: "raw" }), /don’t match/);
  assert.match(accountMessage({ name: "AuthRetryableFetchError", status: 0 }), /can’t reach/);
  assert.equal(accountMessage({ code: "toString", message: "raw" }), "Something went wrong. Try again.");
  assert.equal(accountMessage(null), "Something went wrong. Try again.");
});

test("logging in only ever leads to a page of this site", () => {
  assert.equal(pageAfterLogin("/discover?q=paris"), "/discover?q=paris");
  for (const bad of [null, "", "boards", "https://bad.example", "//bad.example", "/\\bad.example", "/\t/bad.example", "/login?next=/login"]) {
    assert.equal(pageAfterLogin(bad), "/discover", String(bad));
  }
});
