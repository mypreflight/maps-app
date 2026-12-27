import { SessionEndedError, type Tokens } from "~/features/auth/model/auth.model";
import { getMyPreflightApiHost } from "~/shared/lib/getMyPreflightApiHost";
import { clearTokens, readAccessToken, readRefreshToken, saveTokens } from "~/shared/lib/tokenStorage";

const LOCK = "refresh-session";

async function refresh(spent: string | null): Promise<string> {
  const current = readAccessToken();
  if (current !== null && current !== spent) return current;

  const refreshToken = readRefreshToken();
  if (refreshToken === null) throw new SessionEndedError();
  const response = await fetch(`${getMyPreflightApiHost()}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { Authorization: `Bearer ${refreshToken}` },
  });
  if (response.status === 401 || response.status === 403) {
    clearTokens();
    throw new SessionEndedError();
  }
  if (!response.ok) throw new Error(`/auth/refresh answered ${response.status}`);

  const tokens = (await response.json()) as Tokens;
  saveTokens(tokens.accessToken, tokens.refreshToken);
  return tokens.accessToken;
}

/** Trades the spent access token for a new one. Tabs take turns, and one that waited uses what the other got. */
export async function refreshAccessToken(spent: string | null): Promise<string> {
  return navigator.locks === undefined ? refresh(spent) : navigator.locks.request(LOCK, () => refresh(spent));
}
