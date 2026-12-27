import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { WeatherSource } from "~/features/airport/model/airport.model";
import {
  clearAccount,
  readAccount,
  saveAccount,
  savePendingSignIn,
  takePendingSignIn,
} from "~/features/auth/infra/authStorage";
import { createCodeVerifier, createStateValue, deriveCodeChallenge } from "~/features/auth/infra/pkce";
import {
  type Account,
  SessionEndedError,
  type SignInOrigin,
  type SourceSetting,
} from "~/features/auth/model/auth.model";
import { toSignInUrl } from "~/features/auth/model/mapper/signInUrl.mapper";
import { AuthService } from "~/features/auth/service";
import { clearTokens, saveTokens } from "~/shared/lib/tokenStorage";

export type Auth = {
  /** Null for a visitor, and until the browser is asked. */
  user: Account | null;
  /** Leaves for the app, which signs the person in and sends the browser back here. */
  signIn: (from: SignInOrigin) => Promise<void>;
  /** Ends the sign-in the browser came back with, and answers where it began. Rejects when it isn't one of ours. */
  completeSignIn: (search: URLSearchParams) => Promise<SignInOrigin>;
  signOut: () => Promise<void>;
  /** Saved on the account, so the app follows it too. */
  changeSource: (setting: SourceSetting, source: WeatherSource) => Promise<void>;
  /** Makes a visitor of someone whose session the API says is over. */
  endSession: () => void;
};

const nothing = () => Promise.resolve();

/** Without a provider everyone is a visitor, as in the frame on another page. */
export const UseAuth = createContext<Auth>({
  user: null,
  signIn: nothing,
  completeSignIn: () => Promise.reject(new Error("Nobody can sign in here")),
  signOut: nothing,
  changeSource: nothing,
  endSession: () => undefined,
});

const service = new AuthService();

function forget() {
  clearTokens();
  clearAccount();
}

type Props = {
  children: ReactNode;
};

export function AuthProvider({ children }: Props) {
  const [user, setUser] = useState<Account | null>(null);

  const endSession = useCallback(() => {
    forget();
    setUser(null);
  }, []);

  /** The stored account shows at once. The API then says whether its session is still good, and what has changed. */
  useEffect(() => {
    let isCurrent = true;
    const known = readAccount();
    setUser(known);
    const follow = ({ key }: StorageEvent) => {
      if (key === null || key === "account") setUser(readAccount());
    };
    window.addEventListener("storage", follow);
    if (known !== null) {
      service.fetchAccount().then(
        (account) => {
          if (!isCurrent || readAccount() === null) return;
          saveAccount(account);
          setUser(account);
        },
        (error: unknown) => {
          if (!isCurrent || !(error instanceof SessionEndedError)) return;
          endSession();
        },
      );
    }

    return () => {
      isCurrent = false;
      window.removeEventListener("storage", follow);
    };
  }, [endSession]);

  const signIn = useCallback(async (from: SignInOrigin) => {
    const [state, codeVerifier] = [createStateValue(), createCodeVerifier()];
    const codeChallenge = await deriveCodeChallenge(codeVerifier);
    savePendingSignIn({ ...from, state, codeVerifier });
    window.location.assign(toSignInUrl(state, codeChallenge));
  }, []);

  const completeSignIn = useCallback(async (search: URLSearchParams) => {
    const pending = takePendingSignIn();
    const code = search.get("code");
    if (pending === null || code === null || search.get("state") !== pending.state) {
      throw new Error("This sign-in didn't start here");
    }
    const { accessToken, refreshToken } = await service.redeemCode(code, pending.codeVerifier);
    saveTokens(accessToken, refreshToken);
    try {
      const account = await service.fetchAccount();
      saveAccount(account);
      setUser(account);
    } catch (error) {
      forget();
      throw error;
    }

    return { path: pending.path, tab: pending.tab };
  }, []);

  /** Signed out here at once, whether or not the API can be told. */
  const signOut = useCallback(async () => {
    const told = service.signOut().catch((error: unknown) => console.error("Cannot end the session", error));
    clearAccount();
    setUser(null);
    await told;
    clearTokens();
  }, []);

  const changeSource = useCallback(
    async (setting: SourceSetting, source: WeatherSource) => {
      try {
        const account = await service.changeSource(setting, source);
        saveAccount(account);
        setUser(account);
      } catch (error) {
        if (error instanceof SessionEndedError) endSession();
        throw error;
      }
    },
    [endSession],
  );

  const auth = useMemo(
    () => ({ user, signIn, completeSignIn, signOut, changeSource, endSession }),
    [user, signIn, completeSignIn, signOut, changeSource, endSession],
  );

  return <UseAuth.Provider value={auth}>{children}</UseAuth.Provider>;
}

export function useAuth(): Auth {
  return useContext(UseAuth);
}
