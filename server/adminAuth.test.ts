import test from "node:test";
import assert from "node:assert/strict";
import { AdminAuthError, createAdminAuthManager } from "./adminAuth.ts";

test("first-run admin setup claims once, hashes password, and supports login/logout revocation", () => {
  const manager = createAdminAuthManager(() => ({}));

  assert.deepEqual(manager.getStatus(), { envConfigured: false, claimed: false });

  const created = manager.setupFirstAdmin("admin@hustlepro.test", "StrongPass123!");
  assert.equal(created.admin.email, "admin@hustlepro.test");
  assert.ok(created.token.includes("."));
  assert.deepEqual(manager.getStatus(), { envConfigured: false, claimed: true });

  // Second setup attempt must fail
  assert.throws(
    () => manager.setupFirstAdmin("attacker@evil.test", "OtherPass123!"),
    (err: unknown) => err instanceof AdminAuthError && err.status === 409
  );

  // Wrong password must fail
  assert.throws(
    () => manager.login("admin@hustlepro.test", "WrongPassword1!"),
    (err: unknown) => err instanceof AdminAuthError && err.status === 401
  );

  // Valid login succeeds and bearer verifies
  const loggedIn = manager.login("ADMIN@HUSTLEPRO.TEST", "StrongPass123!");
  const verified = manager.verifyBearer(`Bearer ${loggedIn.token}`);
  assert.equal(verified.email, "admin@hustlepro.test");

  // Logout immediately revokes token
  manager.logoutBearer(`Bearer ${loggedIn.token}`);
  assert.throws(
    () => manager.verifyBearer(`Bearer ${loggedIn.token}`),
    (err: unknown) => err instanceof AdminAuthError && err.status === 401
  );
});

test("ADMIN_PASSCODE env overrides claimed state and enforces configured passcode", () => {
  const manager = createAdminAuthManager(() => ({
    ADMIN_EMAIL: "boss@company.test",
    ADMIN_PASSCODE: "EnvSecret#2026",
  }));

  assert.deepEqual(manager.getStatus(), { envConfigured: true, claimed: false });

  assert.throws(
    () => manager.setupFirstAdmin("other@company.test", "SomePassword1!"),
    (err: unknown) => err instanceof AdminAuthError && err.status === 409
  );

  assert.throws(
    () => manager.login("wrong@company.test", "EnvSecret#2026"),
    (err: unknown) => err instanceof AdminAuthError && err.status === 401
  );

  const ok = manager.login("boss@company.test", "EnvSecret#2026");
  assert.equal(ok.admin.email, "boss@company.test");
});
