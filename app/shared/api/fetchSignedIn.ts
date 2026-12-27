import { refreshAccessToken } from "~/shared/api/refreshAccessToken";
import { getMyPreflightApiHost } from "~/shared/lib/getMyPreflightApiHost";
import { isAccessTokenExpired, readAccessToken } from "~/shared/lib/tokenStorage";

function send(path: string, method: string, accessToken: string, body?: object): Promise<Response> {
  return fetch(`${getMyPreflightApiHost()}/api/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${accessToken}`, ...(body && { "Content-Type": "application/json" }) },
    body: body && JSON.stringify(body),
  });
}

/** For what the API answers only to someone signed in. Rejects with `SessionEndedError` when the session is over. */
export async function fetchSignedIn(path: string, method = "GET", body?: object): Promise<Response> {
  const stored = readAccessToken();
  const accessToken = stored === null || isAccessTokenExpired() ? await refreshAccessToken(stored) : stored;
  const response = await send(path, method, accessToken, body);
  const answer =
    response.status === 401 ? await send(path, method, await refreshAccessToken(accessToken), body) : response;
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);

  return answer;
}
