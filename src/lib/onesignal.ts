// Safe in-app notification & push abstraction (External browser push disabled in favor of clean in-app alerts)

export function identifyOneSignalUser(_userId: string, _email?: string): void {
  // Silent no-op: user identified in-app
}

export function logoutOneSignal(): void {
  // Silent no-op
}

export function promptForPush(): void {
  // Silent no-op
}

export async function getPushPermission(): Promise<"granted" | "denied" | "default" | "unsupported"> {
  return "unsupported";
}

export async function optInToPush(_userId: string): Promise<boolean> {
  return false;
}
