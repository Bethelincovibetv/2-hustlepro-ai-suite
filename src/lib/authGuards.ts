export type AuthMode = "login" | "signup";

export interface RouteAccessResult {
  allowed: boolean;
  redirectTo: string | null;
}

const PUBLIC_EXACT_PATHS = new Set<string>([
  "/",
  "/auth",
  "/signup",
  "/register",
  "/admin/login",
  "/privacy",
  "/terms",
]);

const PUBLIC_PREFIXES = ["/w/", "/s/", "/sales/", "/l/"];

export function resolveAuthMode(pathname: string, search = ""): AuthMode {
  const cleanPath = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (cleanPath === "/signup" || cleanPath === "/register") {
    return "signup";
  }

  const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const mode = (params.get("mode") || params.get("tab") || "").toLowerCase();
  if (mode === "signup" || mode === "register") {
    return "signup";
  }

  return "login";
}

export function isAdminAuthPath(pathname: string): boolean {
  const cleanPath = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  return cleanPath === "/admin/login";
}

export function isAdminProtectedPath(pathname: string): boolean {
  const cleanPath = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (cleanPath === "/admin/login") return false;
  return cleanPath === "/admin" || cleanPath.startsWith("/admin/");
}

export function isPublicPath(pathname: string): boolean {
  const cleanPath = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (PUBLIC_EXACT_PATHS.has(cleanPath)) return true;
  return PUBLIC_PREFIXES.some((prefix) => cleanPath.startsWith(prefix));
}

export function isProtectedPath(pathname: string): boolean {
  return !isPublicPath(pathname);
}

export function canAccessRoute(
  pathname: string,
  auth: { isAuthenticated: boolean; isAdmin: boolean }
): RouteAccessResult {
  const cleanPath = pathname.toLowerCase().replace(/\/+$/, "") || "/";

  if (isAdminAuthPath(cleanPath)) {
    if (auth.isAuthenticated && auth.isAdmin) {
      return { allowed: false, redirectTo: "/admin" };
    }
    return { allowed: true, redirectTo: null };
  }

  if (isAdminProtectedPath(cleanPath)) {
    if (!auth.isAuthenticated) {
      return { allowed: false, redirectTo: "/admin/login" };
    }
    if (!auth.isAdmin) {
      return { allowed: false, redirectTo: "/dashboard" };
    }
    return { allowed: true, redirectTo: null };
  }

  if (cleanPath === "/auth" || cleanPath === "/signup" || cleanPath === "/register") {
    if (auth.isAuthenticated) {
      return { allowed: false, redirectTo: "/dashboard" };
    }
    return { allowed: true, redirectTo: null };
  }

  if (isProtectedPath(cleanPath) && !auth.isAuthenticated) {
    return { allowed: false, redirectTo: "/auth" };
  }

  return { allowed: true, redirectTo: null };
}
