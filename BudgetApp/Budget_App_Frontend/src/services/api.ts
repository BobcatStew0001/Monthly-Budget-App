// Every call to the C# API goes through here, so errors are handled the same way everywhere.
export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("The app isn't responding. Close it and open it again.");
  }

  // The login ran out. The auth/ pages show their own messages instead.
  if (response.status === 401 && !path.startsWith('auth/')) {
    window.location.assign('/login');
  }

  // fetch only fails when there is no answer at all, so a rejected save would otherwise look successful.
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.message ?? 'Something went wrong. Please try again.');
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
