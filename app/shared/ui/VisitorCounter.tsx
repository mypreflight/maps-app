const token = import.meta.env.VITE_CLOUDFLARE_ANALYTICS_TOKEN;

/** Cloudflare Web Analytics: which pages are opened, from where. It sets no cookies. Only the release has the token. */
export function VisitorCounter() {
  if (!token) return null;

  return (
    <script
      type="module"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}
