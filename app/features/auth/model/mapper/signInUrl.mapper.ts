import { SIGN_IN_URL } from "~/consts";

/** The app signs the person in and sends the browser back to `/auth/callback` with a code and the same state. */
export function toSignInUrl(state: string, codeChallenge: string): string {
  return `${SIGN_IN_URL}?${new URLSearchParams({ state, code_challenge: codeChallenge }).toString()}`;
}
