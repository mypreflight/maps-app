import { type RouteConfig, route } from "@react-router/dev/routes";

export default [
  route("embed", "routes/EmbedRoute.tsx"),
  route("auth/callback", "routes/AuthCallbackRoute.tsx"),
  route(":icaoCode?", "routes/MapRoute.tsx"),
] satisfies RouteConfig;
