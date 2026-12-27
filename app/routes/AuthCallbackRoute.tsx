import { SITE_TITLE } from "~/consts";
import { SignInCallback } from "~/features/auth/components/SignInCallback";
import { LaunchScreen } from "~/routes/common/LaunchScreen";
import { useIsRunning } from "~/shared/hooks/useIsRunning";
import type { Route } from "./+types/AuthCallbackRoute";

export const meta: Route.MetaFunction = () => [{ title: SITE_TITLE }, { name: "robots", content: "noindex" }];

export default function AuthCallbackRoute() {
  const isRunning = useIsRunning();

  return isRunning ? <SignInCallback /> : <LaunchScreen />;
}
