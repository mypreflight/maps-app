import { useLocation } from "react-router";

const token = import.meta.env.VITE_CLOUDFLARE_ANALYTICS_TOKEN;

/** The page the app sends the browser back to, with a sign-in code in its address. */
const CALLBACK_PATH = "/auth/callback";

/** Cloudflare Web Analytics: which pages are opened, from where. It sets no cookies. Only the release has the token. */
export function VisitorCounter() {
  const { pathname } = useLocation();
  if (!token || pathname.startsWith(CALLBACK_PATH)) return null;

  return (
    <script
      type="module"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}
