import { getMyPreflightApiHost } from "~/shared/lib/getMyPreflightApiHost";

export async function fetchPublic<T>(path: string): Promise<T> {
  const response = await fetch(`${getMyPreflightApiHost()}/api/v1${path}`);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return (await response.json()) as T;
}
