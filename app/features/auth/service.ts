import type { WeatherSource } from "~/features/airport/model/airport.model";
import type { Account, SourceSetting, Tokens } from "~/features/auth/model/auth.model";
import { fetchSignedIn } from "~/shared/api/fetchSignedIn";
import { getMyPreflightApiHost } from "~/shared/lib/getMyPreflightApiHost";

async function toAccount(response: Response): Promise<Account> {
  const { id, name, email, defaultWeatherSource, defaultAtisSource } = (await response.json()) as Account;

  return { id, name, email, defaultWeatherSource, defaultAtisSource };
}

export class AuthService {
  async redeemCode(code: string, codeVerifier: string): Promise<Tokens> {
    const response = await fetch(`${getMyPreflightApiHost()}/api/v1/auth/maps/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, codeVerifier }),
    });
    if (!response.ok) throw new Error(`/auth/maps/token answered ${response.status}`);

    return (await response.json()) as Tokens;
  }

  async fetchAccount(): Promise<Account> {
    return toAccount(await fetchSignedIn("/user/me"));
  }

  async changeSource(setting: SourceSetting, source: WeatherSource): Promise<Account> {
    return toAccount(await fetchSignedIn("/user/me", "PATCH", { [setting]: source }));
  }

  async signOut(): Promise<void> {
    await fetchSignedIn("/auth/sign-out", "POST");
  }
}
