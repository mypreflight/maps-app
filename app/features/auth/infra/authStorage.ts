import type { Account, PendingSignIn } from "~/features/auth/model/auth.model";

const ACCOUNT_KEY = "account";
const PENDING_KEY = "pending-sign-in";

function read<T>(key: string): T | null {
  const stored = localStorage.getItem(key);
  if (stored === null) return null;
  try {
    return JSON.parse(stored) as T;
  } catch {
    return null;
  }
}

export function readAccount(): Account | null {
  return read<Account>(ACCOUNT_KEY);
}

export function saveAccount(account: Account) {
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}

export function clearAccount() {
  localStorage.removeItem(ACCOUNT_KEY);
}

/** Kept for the whole browser, not the tab: a site on a home screen may come back from the app in another one. */
export function savePendingSignIn(pending: PendingSignIn) {
  localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
}

export function takePendingSignIn(): PendingSignIn | null {
  const pending = read<PendingSignIn>(PENDING_KEY);
  localStorage.removeItem(PENDING_KEY);

  return pending;
}
