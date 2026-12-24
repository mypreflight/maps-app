import { Button, ThemeModeScript, ThemeProvider } from "flowbite-react";
import type { ReactNode } from "react";
import { isRouteErrorResponse, Link, Links, Meta, Outlet, Scripts } from "react-router";
import { HOME_SCREEN_NAME, SITE_DESCRIPTION, SITE_TITLE } from "~/consts";
import Splash from "~/routes/common/Splash";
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
  { rel: "apple-touch-icon", href: "/icons/maps-apple-touch-icon.png", sizes: "180x180" },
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
        <meta name="theme-color" content="#f3f4f6" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#030712" media="(prefers-color-scheme: dark)" />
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
  return <Splash />;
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
      <Outlet />
    </ThemeProvider>
  );
}

export function NotFoundError() {
  const checkingForNewerBuild = useReloadIntoNewerBuild();

  if (checkingForNewerBuild) {
    return <Splash />;
  }

  return (
    <main className="container mx-auto p-8 pt-24 md:pt-48 xl:pt-64">
      <h1 className="text-9xl font-bold text-center text-indigo-500 mb-4">404</h1>
      <div className="w-24 h-1 mx-auto bg-gray-600 dark:bg-gray-400 my-6"></div>
      <h2 className="text-3xl font-semibold text-center text-indigo-500 mb-4">Page not found</h2>
      <p className="text-gray-600 mx-auto text-center dark:text-gray-400 max-w-md mb-8">
        No page in MyPreflight Maps matches this address. Check the link, or go to the map.
      </p>
      <Button as={Link} to="/" viewTransition replace color="indigo" outline className="mx-auto w-fit">
        Go to the map
      </Button>
    </main>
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
    <main className="pt-16 p-4 container mx-auto">
      <h1>Page failed to load</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
