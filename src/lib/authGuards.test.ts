import test from "node:test";
import assert from "node:assert/strict";
import {
  canAccessRoute,
  isAdminProtectedPath,
  isProtectedPath,
  resolveAuthMode,
} from "./authGuards";

test("resolveAuthMode identifies signup and login modes cleanly", () => {
  assert.equal(resolveAuthMode("/auth", ""), "login");
  assert.equal(resolveAuthMode("/auth", "?mode=signup"), "signup");
  assert.equal(resolveAuthMode("/auth", "?mode=register"), "signup");
  assert.equal(resolveAuthMode("/signup", ""), "signup");
  assert.equal(resolveAuthMode("/register", ""), "signup");
  assert.equal(resolveAuthMode("/auth", "?mode=login"), "login");
});

test("isProtectedPath classifies public vs protected paths", () => {
  assert.equal(isProtectedPath("/"), false);
  assert.equal(isProtectedPath("/auth"), false);
  assert.equal(isProtectedPath("/signup"), false);
  assert.equal(isProtectedPath("/admin/login"), false);
  assert.equal(isProtectedPath("/privacy"), false);
  assert.equal(isProtectedPath("/terms"), false);
  assert.equal(isProtectedPath("/s/my-offer"), false);
  assert.equal(isProtectedPath("/w/my-site"), false);
  assert.equal(isProtectedPath("/l/my-links"), false);

  assert.equal(isProtectedPath("/dashboard"), true);
  assert.equal(isProtectedPath("/tools"), true);
  assert.equal(isProtectedPath("/tools/ad-copy"), true);
  assert.equal(isProtectedPath("/profile"), true);
  assert.equal(isProtectedPath("/ai"), true);
  assert.equal(isProtectedPath("/admin"), true);
  assert.equal(isAdminProtectedPath("/admin"), true);
  assert.equal(isAdminProtectedPath("/admin/chat"), true);
  assert.equal(isAdminProtectedPath("/admin/login"), false);
});

test("canAccessRoute redirects unauthenticated users away from protected routes", () => {
  const unauth = { isAuthenticated: false, isAdmin: false };
  assert.deepEqual(canAccessRoute("/dashboard", unauth), {
    allowed: false,
    redirectTo: "/auth",
  });
  assert.deepEqual(canAccessRoute("/tools/ad-copy", unauth), {
    allowed: false,
    redirectTo: "/auth",
  });
  assert.deepEqual(canAccessRoute("/admin", unauth), {
    allowed: false,
    redirectTo: "/admin/login",
  });
  assert.deepEqual(canAccessRoute("/admin/chat", unauth), {
    allowed: false,
    redirectTo: "/admin/login",
  });
  assert.deepEqual(canAccessRoute("/auth", unauth), {
    allowed: true,
    redirectTo: null,
  });
});

test("canAccessRoute prevents non-admins from accessing /admin and keeps admins isolated", () => {
  const member = { isAuthenticated: true, isAdmin: false };
  assert.deepEqual(canAccessRoute("/dashboard", member), {
    allowed: true,
    redirectTo: null,
  });
  assert.deepEqual(canAccessRoute("/admin", member), {
    allowed: false,
    redirectTo: "/dashboard",
  });
  assert.deepEqual(canAccessRoute("/auth", member), {
    allowed: false,
    redirectTo: "/dashboard",
  });
  assert.deepEqual(canAccessRoute("/admin/login", member), {
    allowed: true,
    redirectTo: null,
  });

  const admin = { isAuthenticated: true, isAdmin: true };
  assert.deepEqual(canAccessRoute("/admin", admin), {
    allowed: true,
    redirectTo: null,
  });
  assert.deepEqual(canAccessRoute("/admin/login", admin), {
    allowed: false,
    redirectTo: "/admin",
  });
});
