import type { Decorator } from "@storybook/react-vite";
import { useMemo, useState } from "react";
import { fn } from "storybook/test";
import { type Auth, UseAuth } from "~/app-state/useAuth";
import { WeatherSource } from "~/features/airport/model/airport.model";
import type { Account } from "~/features/auth/model/auth.model";
import { clearTokens, saveTokens } from "~/shared/lib/tokenStorage";

export const rick: Account = {
  id: "fcf6f4bc-290d-43a9-843c-409cd47e143d",
  name: "Rick Doe",
  email: "rick.doe@example.com",
  defaultWeatherSource: WeatherSource.AviationWeatherGov,
  defaultAtisSource: WeatherSource.SayIntentions,
};

export const signIn = fn<Auth["signIn"]>(() => Promise.resolve());
export const changeSource = fn<Auth["changeSource"]>(() => Promise.resolve());
export const signOut = fn<Auth["signOut"]>(() => Promise.resolve());

/** Holds a session for a story that reads what only someone signed in may, until the story ends. */
export function holdSession(): () => void {
  const expiresAt = Math.floor(Date.now() / 1000) + 900;
  saveTokens(`story.${btoa(JSON.stringify({ exp: expiresAt }))}.story`, "story");

  return clearTokens;
}

/** Puts a visitor, or the account given, around a story. */
export function withAuth(account: Account | null, completeSignIn?: Auth["completeSignIn"]): Decorator {
  return (Story) => {
    const [user, setUser] = useState(account);
    const auth = useMemo<Auth>(
      () => ({
        user,
        signIn,
        signOut,
        changeSource: async (setting, source) => {
          await changeSource(setting, source);
          setUser((account) => account && { ...account, [setting]: source });
        },
        completeSignIn: completeSignIn ?? (() => new Promise(() => undefined)),
        endSession: () => setUser(null),
      }),
      [user],
    );

    return (
      <UseAuth.Provider value={auth}>
        <Story />
      </UseAuth.Provider>
    );
  };
}
