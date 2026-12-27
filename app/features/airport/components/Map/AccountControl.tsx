import { useAuth } from "~/app-state/useAuth";
import { AccountMenu } from "~/features/airport/components/Map/AccountMenu";
import { SignInButton } from "~/features/airport/components/Map/SignInButton";

/** The way in for a visitor, and the account of someone signed in. */
export function AccountControl() {
  const { user, signOut } = useAuth();

  return user === null ? <SignInButton /> : <AccountMenu name={user.name} email={user.email} onSignOut={signOut} />;
}
