import { Button } from "flowbite-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import { LaunchScreen } from "~/routes/common/LaunchScreen";
import { MessagePage } from "~/routes/common/MessagePage";

/** Where the app sends the browser back to. It goes on to the airport and the tab the sign-in began on. */
export function SignInCallback() {
  const { completeSignIn, signIn } = useAuth();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const [hasFailed, setHasFailed] = useState(false);
  const hasStarted = useRef(false);

  /** Once only: the code is spent by the first try. */
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    completeSignIn(search).then(
      ({ path, tab }) => navigate(path, { replace: true, state: { tab } }),
      (error: unknown) => {
        console.error("Cannot finish the sign-in", error);
        setHasFailed(true);
      },
    );
  }, [completeSignIn, navigate, search]);

  if (!hasFailed) return <LaunchScreen />;

  return (
    <MessagePage
      title="Sign-in didn’t finish"
      message="The sign-in took too long, was already used or couldn’t reach MyPreflight. Nothing has changed in your account."
    >
      <div className="mt-2 flex gap-2">
        <Button color="indigo" onClick={() => signIn({ path: "/", tab: "info" })}>
          Try again
        </Button>
        <Button as={Link} to="/" replace color="light">
          Go to the map
        </Button>
      </div>
    </MessagePage>
  );
}
