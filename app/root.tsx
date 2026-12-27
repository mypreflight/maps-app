import { Button, ThemeModeScript, ThemeProvider } from "flowbite-react";
import type { ReactNode } from "react";
import { isRouteErrorResponse, Link, Links, Meta, Outlet, Scripts } from "react-router";
import { AuthProvider } from "~/app-state/useAuth";
import { HOME_SCREEN_NAME, SITE_DESCRIPTION, SITE_TITLE } from "~/consts";
import { LaunchScreen } from "~/routes/common/LaunchScreen";
import { MessagePage } from "~/routes/common/MessagePage";
import { useIsEmbed } from "~/shared/hooks/useIsEmbed";
import { useIsRunning } from "~/shared/hooks/useIsRunning";
import { appleSplashScreenLinks } from "~/shared/pwa/appleSplashScreens";
import { ThemeColorSync } from "~/shared/pwa/ThemeColorSync";
import { UpdatePrompt } from "~/shared/pwa/UpdatePrompt";
import { useReloadIntoNewerBuild } from "~/shared/pwa/useReloadIntoNewerBuild";
import { VisitorCounter } from "~/shared/ui/VisitorCounter";
import theme from "~/styles/theme";
import type { Route } from "./+types/root";
import stylesheet from "./styles/index.css?url";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Noto+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Roboto+Mono:wght@100..700&display=swap",
  },
  { rel: "stylesheet", href: stylesheet },
  {
    rel: "icon",
    type: "image/png",
    href: "/favicon-96x96.png",
    sizes: "96x96",
  },
  { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
  { rel: "shortcut icon", type: "shortcut icon", href: "/favicon.ico" },
  { rel: "apple-touch-icon", href: "/icons/maps-pin-apple-touch-icon.png", sizes: "180x180" },
  { rel: "manifest", href: "/site.webmanifest" },
  ...appleSplashScreenLinks,
];

export const meta: Route.MetaFunction = () => [
  { title: SITE_TITLE },
  { name: "description", content: SITE_DESCRIPTION },
];

type LayoutProps = {
  children: ReactNode;
};

/** A frame on another page stores nothing, counts no visit and installs nothing. */
export function Layout({ children }: LayoutProps) {
  const isEmbed = useIsEmbed();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {!isEmbed && (
          <>
            <script type="text/javascript" src="/sw-recovery.js"></script>
            <ThemeModeScript />
          </>
        )}
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#ffffff" media="(min-width: 768px) and (prefers-color-scheme: light)" />
        <meta name="theme-color" content="#111827" media="(min-width: 768px) and (prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#111827" media="(prefers-color-scheme: dark)" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content={HOME_SCREEN_NAME} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <Scripts />
        {!isEmbed && <VisitorCounter />}
      </body>
    </html>
  );
}

export function HydrateFallback() {
  return <LaunchScreen />;
}

export default function App() {
  const isRunning = useIsRunning();
  const isEmbed = useIsEmbed();

  return (
    <ThemeProvider theme={theme()}>
      {isRunning && !isEmbed && (
        <>
          <ThemeColorSync />
          <UpdatePrompt />
        </>
      )}
      {isEmbed ? (
        <Outlet />
      ) : (
        <AuthProvider>
          <Outlet />
        </AuthProvider>
      )}
    </ThemeProvider>
  );
}

export function NotFoundError() {
  const checkingForNewerBuild = useReloadIntoNewerBuild();

  if (checkingForNewerBuild) {
    return <LaunchScreen />;
  }

  return (
    <MessagePage
      title="Page not found"
      message="No page in MyPreflight Maps matches this address. Check the link, or go to the map."
    >
      <Button as={Link} to="/" viewTransition replace color="indigo" className="mt-2">
        Go to the map
      </Button>
    </MessagePage>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let details = "Reload the page to try again.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return <NotFoundError />;
    }

    details = error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <MessagePage title="Page failed to load" message={details}>
      <Button color="indigo" onClick={() => window.location.reload()} className="mt-2">
        Reload
      </Button>
      {stack && (
        <pre className="max-h-60 w-full overflow-auto text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </MessagePage>
  );
}
