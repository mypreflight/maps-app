import type { Decorator } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { type Auth, UseAuth } from "~/app-state/useAuth";
import { WeatherSource } from "~/features/airport/model/airport.model";
import type { Account } from "~/features/auth/model/auth.model";

export const rick: Account = {
  id: "fcf6f4bc-290d-43a9-843c-409cd47e143d",
  name: "Rick Doe",
  defaultWeatherSource: WeatherSource.AviationWeatherGov,
  defaultAtisSource: WeatherSource.SayIntentions,
};

export const signIn = fn<Auth["signIn"]>(() => Promise.resolve());
export const signOut = fn<Auth["signOut"]>(() => Promise.resolve());

/** Puts a visitor, or the account given, around a story. */
export function withAuth(user: Account | null, completeSignIn?: Auth["completeSignIn"]): Decorator {
  const auth: Auth = {
    user,
    signIn,
    signOut,
    completeSignIn: completeSignIn ?? (() => new Promise(() => undefined)),
  };

  return (Story) => (
    <UseAuth.Provider value={auth}>
      <Story />
    </UseAuth.Provider>
  );
}
