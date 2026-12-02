export async function callCareerAi<TResponse>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<TResponse> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === 'string' && data.error.length > 0
        ? data.error
        : `AI request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as TResponse;
}

export async function fetchHealthStatus(): Promise<{
  status: string;
  geminiConfigured: boolean;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return { status: 'error', geminiConfigured: false };
  }
  return res.json();
}
