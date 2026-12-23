import { AuthRequest, AuthUser } from "../types/login";

// Sends the form to /api/auth/login or /api/auth/register.
// The server answers by setting a login cookie, which the browser sends with every later /api call.
async function postAuth(path: string, request: AuthRequest): Promise<AuthUser> {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    // The API puts a readable reason in { message }; fall back if it didn't.
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Something went wrong. Please try again.");
  }

  return response.json();
}

export function login(request: AuthRequest): Promise<AuthUser> {
  return postAuth("login", request);
}

export function register(request: AuthRequest): Promise<AuthUser> {
  return postAuth("register", request);
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}

// Returns the logged-in user, or null if nobody is logged in.
export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch("/api/auth/me");
  return response.ok ? response.json() : null;
}
