import { type RouteConfig, route } from "@react-router/dev/routes";

export default [route(":icaoCode?", "routes/MapRoute.tsx")] satisfies RouteConfig;
